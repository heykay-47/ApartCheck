import AxeBuilder from '@axe-core/playwright'
import { expect, test as base, type Locator, type Page } from '@playwright/test'

export { expect, type Locator, type Page }

export type Account = {
  role: 'admin' | 'resident' | 'technician'
  name: string
  email: string
  password: string
  temporaryPassword?: string
}

type NewAccount =
  | { role: 'technician'; name: string }
  | { role: 'resident'; name: string; unitLabel: string }

/** Created by bootstrap.setup.ts before any spec runs. */
export const admin: Account = {
  role: 'admin',
  name: 'Browser Suite Admin',
  email: 'browser-suite-admin@example.com',
  password: 'Browser-suite-admin-password',
}

export const validPng = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64',
)

class Session {
  readonly #page: Page

  constructor(page: Page) {
    this.#page = page
  }

  /**
   * Switches to the account and returns on its dashboard. The first sign-in of
   * a created account also completes its forced password change.
   */
  async signIn(account: Account): Promise<void> {
    const page = this.#page
    if ((await page.context().cookies()).length > 0) await this.#signOut()

    await page.goto('/login')
    await page.getByLabel('Email').fill(account.email)
    await page
      .getByLabel('Password')
      .fill(account.temporaryPassword ?? account.password)
    await page.getByRole('button', { name: 'Sign in' }).click()
    if (account.temporaryPassword) {
      await expect(page).toHaveURL(/change-password/)
      await page.getByLabel('Current password').fill(account.temporaryPassword)
      await page.getByLabel('New password').fill(account.password)
      await page.getByRole('button', { name: 'Save password' }).click()
    }
    await expect(page).toHaveURL(/dashboard/)
    await expect(page.locator('.surface-header')).toContainText(
      account.role.toUpperCase(),
    )
    delete account.temporaryPassword
  }

  /** Creates an account on the Users page. Requires an Administrator session. */
  async createAccount(input: NewAccount): Promise<Account> {
    const page = this.#page
    const slug = input.name.toLowerCase().replaceAll(' ', '-')
    const email = `${slug}@example.com`

    await page.goto('/admin/users')
    await page.getByRole('button', { name: 'Create account' }).first().click()
    const dialog = await openedDialog(page)
    await dialog.getByLabel('Name').fill(input.name)
    await dialog.getByLabel('Email').fill(email)
    await dialog.getByLabel('Phone').fill('+14155550301')
    await dialog.getByLabel('Role', { exact: true }).selectOption(input.role)
    if (input.role === 'resident') {
      await dialog
        .getByLabel('Unit', { exact: true })
        .selectOption({ label: input.unitLabel })
    }
    await dialog.getByRole('button', { name: 'Create account' }).click()
    const temporaryPassword = await page
      .locator('input[aria-label="Temporary password"]')
      .inputValue()
    expect(temporaryPassword).toMatch(/^[A-Za-z0-9]{16}$/)
    await page.getByRole('button', { name: 'I have shared it' }).click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(page.getByText(email)).toBeVisible()

    return {
      role: input.role,
      name: input.name,
      email,
      password: `${slug}-password`,
      temporaryPassword,
    }
  }

  async #signOut(): Promise<void> {
    const page = this.#page
    await expect(page.locator('.app-frame')).toBeVisible()
    const mobileMenu = page.locator('.mobile-nav summary')
    if (await mobileMenu.isVisible()) await mobileMenu.click()

    const logout = page.waitForResponse(
      (response) =>
        response.url().endsWith('/api/auth/logout') &&
        response.request().method() === 'POST',
    )
    const button = page.getByRole('button', { name: 'Sign out' })
    await button.click()
    await logout
    await expect(button).toHaveCount(0)
    await expect(page.getByLabel('Email')).toBeVisible()
  }
}

export const test = base.extend<{ session: Session }>({
  session: async ({ page }, provide) => {
    await provide(new Session(page))
  },
})

async function transitionsSettled(page: Page): Promise<void> {
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter(
          (animation) =>
            animation.timeline === document.timeline &&
            animation.playState === 'running' &&
            animation.effect?.getComputedTiming().endTime !== Infinity,
        )
        .map((animation) => animation.finished.catch(() => undefined)),
    ),
  )
}

/** Returns the open dialog once its entrance transition has finished. */
export async function openedDialog(page: Page): Promise<Locator> {
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await transitionsSettled(page)
  return dialog
}

/** Audits the settled page, because axe reads blended colors mid-transition. */
export async function expectAccessible(page: Page): Promise<void> {
  await transitionsSettled(page)
  const results = await new AxeBuilder({ page }).analyze()
  expect(
    results.violations.filter((violation) =>
      ['serious', 'critical'].includes(violation.impact ?? ''),
    ),
  ).toEqual([])
}
