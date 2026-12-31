import {
  admin,
  expect,
  openedDialog,
  test,
  type Locator,
} from './support/fixtures.ts'

/** Activates twice before the browser can paint the first activation. */
async function activateTwice(button: Locator): Promise<void> {
  await button.evaluate((element: HTMLButtonElement) => {
    element.click()
    element.click()
  })
}

test('a rejected Ticket confirmation announces its reason and can be retried', async ({
  page,
  session,
}) => {
  await session.signIn(admin)
  const technician = await session.createAccount({
    role: 'technician',
    name: 'Feedback Technician',
  })
  await page.goto('/admin/units')
  await page.getByLabel('Building').fill('Tower Feedback')
  await page.getByLabel('Floor').fill('3')
  await page.getByLabel('Unit number').fill('F-301')
  await page.getByRole('button', { name: 'Create unit' }).click()
  await expect(page.getByText('Unit created')).toBeVisible()

  await page.goto('/tickets/new')
  await page
    .getByLabel('Unit', { exact: true })
    .selectOption({ label: 'Tower Feedback / 3 / F-301' })
  await page.getByLabel('Title').fill('Stairwell light keeps flickering')
  await page
    .getByLabel('Description')
    .fill('The third-floor stairwell light flickers after dark.')
  await page.getByRole('button', { name: 'Report ticket' }).click()
  await expect(page).toHaveURL(/\/tickets\/[a-f0-9]{24}$/)
  const ticketUrl = page.url()
  await page.getByRole('button', { name: 'Assign technician' }).click()
  const assignment = await openedDialog(page)
  await assignment.getByLabel('Technician', { exact: true }).selectOption({
    label: `${technician.name} — ${technician.email}`,
  })
  await assignment.getByRole('button', { name: 'Save assignment' }).click()
  await expect(page.getByText('assigned', { exact: true })).toBeVisible()

  await session.signIn(technician)
  await page.goto(ticketUrl)
  let requests = 0
  let reject = () => {}
  const rejected = new Promise<void>((resolve) => {
    reject = resolve
  })
  await page.route('**/api/tickets/*/start-work', async (route) => {
    requests += 1
    if (requests > 1) return route.continue()
    await rejected
    await route.fulfill({
      status: 409,
      json: {
        error: {
          code: 'TICKET_STATE_CHANGED',
          message: 'This Ticket has already moved to another status.',
          requestId: 'browser-suite',
        },
      },
    })
  })

  await page.getByRole('button', { name: 'Start work' }).click()
  const confirmation = await openedDialog(page)
  await activateTwice(confirmation.getByRole('button', { name: 'Confirm' }))
  const pending = confirmation.getByRole('button', { name: 'Saving…' })
  await expect(pending).toBeDisabled()
  await expect(pending).toHaveAttribute('aria-busy', 'true')

  reject()
  await expect(confirmation.getByRole('alert')).toHaveText(
    'This Ticket has already moved to another status.',
  )
  expect(requests).toBe(1)

  await confirmation.getByRole('button', { name: 'Confirm' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByText('in progress', { exact: true })).toBeVisible()
  expect(requests).toBe(2)
})

test('a password change submits once and announces a rejection', async ({
  page,
  session,
}) => {
  await session.signIn(admin)
  await page.goto('/change-password')
  let requests = 0
  let release = () => {}
  const released = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route('**/api/auth/change-password', async (route) => {
    requests += 1
    await released
    await route.fulfill({
      status: 400,
      json: {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Choose a password you have not used before.',
          requestId: 'browser-suite',
        },
      },
    })
  })

  await page.getByLabel('Current password').fill('the-current-password')
  await page.getByLabel('New password').fill('a-valid-new-password')
  await activateTwice(page.getByRole('button', { name: 'Save password' }))
  const pending = page.getByRole('button', { name: 'Saving password…' })
  await expect(pending).toBeDisabled()
  await expect(pending).toHaveAttribute('aria-busy', 'true')

  release()
  await expect(page.getByRole('alert')).toHaveText(
    'Choose a password you have not used before.',
  )
  await expect(
    page.getByRole('button', { name: 'Save password' }),
  ).toBeEnabled()
  expect(requests).toBe(1)
})

test('a failed password reset is announced after its row is filtered out', async ({
  page,
  session,
}) => {
  await session.signIn(admin)
  const technician = await session.createAccount({
    role: 'technician',
    name: 'Filtered Technician',
  })
  let fail = () => {}
  const failed = new Promise<void>((resolve) => {
    fail = resolve
  })
  await page.route('**/api/users/*/reset-password', async (route) => {
    await failed
    await route.fulfill({
      status: 503,
      json: {
        error: {
          code: 'UNAVAILABLE',
          message: 'Try again shortly.',
          requestId: 'browser-suite',
        },
      },
    })
  })

  await page
    .getByRole('button', {
      name: `Issue new temporary password for ${technician.name}`,
    })
    .click()
  await page.getByLabel('Role').selectOption('admin')
  await expect(page.getByText(admin.email)).toBeVisible()
  await expect(page.getByText(technician.email)).toHaveCount(0)

  fail()
  await expect(page.getByRole('alert')).toHaveText(
    `The request for a new temporary password for ${technician.name} failed. Try again shortly.`,
  )
})
