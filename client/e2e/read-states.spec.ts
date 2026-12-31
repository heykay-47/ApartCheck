import { admin, expect, test, type Page } from './support/fixtures.ts'

const unavailable = {
  status: 503,
  json: {
    error: {
      code: 'UNAVAILABLE',
      message: 'Try again shortly.',
      requestId: 'browser-suite',
    },
  },
}

/** Fails the first list request and lets every later one reach the server. */
async function failFirst(page: Page, path: string) {
  const urls: string[] = []
  await page.route(
    (url) => url.pathname === path,
    async (route) => {
      if (route.request().method() !== 'GET') return route.continue()
      urls.push(route.request().url())
      await (urls.length === 1 ? route.fulfill(unavailable) : route.continue())
    },
  )
  return urls
}

test('a failed Ticket ledger is retried into empty and then a seeded Ticket', async ({
  page,
  session,
}) => {
  await session.signIn(admin)
  const requests = await failFirst(page, '/api/tickets')
  const title = 'Pump room door will not latch'
  const empty = page.getByText(/No Tickets match these filters/)

  await page.goto(`/tickets?search=${encodeURIComponent(title)}`)
  await expect(page.getByRole('alert')).toHaveCount(1)
  await expect(page.getByRole('alert')).toContainText(
    'Tickets are unavailable.',
  )
  await expect(empty).toHaveCount(0)
  await expect(page.getByText('0 tickets on record')).toHaveCount(0)
  expect(requests).toHaveLength(1)

  await page.getByRole('button', { name: 'Retry' }).click()
  await expect(empty).toBeVisible()
  await expect(page.getByText('0 tickets on record')).toBeVisible()
  await expect(page.getByRole('alert')).toHaveCount(0)
  await expect(page.getByLabel('Search tickets')).toHaveValue(title)
  expect(requests).toHaveLength(2)
  expect(requests[1]).toBe(requests[0])

  await page.goto('/admin/units')
  await page.getByLabel('Building').fill('Tower Reads')
  await page.getByLabel('Floor').fill('1')
  await page.getByLabel('Unit number').fill('R-101')
  await page.getByRole('button', { name: 'Create unit' }).click()
  await expect(page.getByText('Unit created')).toBeVisible()
  await page.goto('/tickets/new')
  await page
    .getByLabel('Unit', { exact: true })
    .selectOption({ label: 'Tower Reads / 1 / R-101' })
  await page.getByLabel('Title').fill(title)
  await page.getByLabel('Description').fill('It swings open after closing.')
  await page.getByRole('button', { name: 'Report ticket' }).click()
  await expect(page).toHaveURL(/\/tickets\/[a-f0-9]{24}$/)

  await page.goto(`/tickets?search=${encodeURIComponent(title)}`)
  await expect(
    page.getByRole('link', { name: `Open Ticket: ${title}` }),
  ).toBeVisible()
  await expect(page.getByText('1 ticket on record')).toBeVisible()
})

test('a failed Unit lookup in the account form is announced and retried', async ({
  page,
  session,
}) => {
  await session.signIn(admin)
  await page.goto('/admin/units')
  await page.getByLabel('Building').fill('Tower Lookup')
  await page.getByLabel('Floor').fill('2')
  await page.getByLabel('Unit number').fill('L-201')
  await page.getByRole('button', { name: 'Create unit' }).click()
  await expect(page.getByText('Unit created')).toBeVisible()

  const requests = await failFirst(page, '/api/units')
  await page.goto('/admin/users')
  await page.getByRole('button', { name: 'Create account' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Name').fill('Lookup Resident')
  await dialog.getByLabel('Role', { exact: true }).selectOption('resident')
  await expect(dialog.getByRole('alert')).toHaveCount(1)
  await expect(dialog.getByRole('alert')).toContainText(
    'Units are unavailable.',
  )
  await expect(dialog.getByText(/No active Units yet/)).toHaveCount(0)

  await dialog.getByRole('button', { name: 'Retry' }).click()
  await dialog
    .getByLabel('Unit', { exact: true })
    .selectOption({ label: 'Tower Lookup / 2 / L-201' })
  await expect(dialog.getByRole('alert')).toHaveCount(0)
  await expect(dialog.getByLabel('Name')).toHaveValue('Lookup Resident')
  expect(requests).toHaveLength(2)
})

test('a password reset that fails while the filtered list loads is announced once', async ({
  page,
  session,
}) => {
  await session.signIn(admin)
  const technician = await session.createAccount({
    role: 'technician',
    name: 'Waiting Technician',
  })
  let fail = () => {}
  const failed = new Promise<void>((resolve) => {
    fail = resolve
  })
  let releaseList = () => {}
  const listReleased = new Promise<void>((resolve) => {
    releaseList = resolve
  })
  await page.route('**/api/users/*/reset-password', async (route) => {
    await failed
    await route.fulfill(unavailable)
  })
  await page.route(
    (url) =>
      url.pathname === '/api/users' && url.searchParams.get('role') === 'admin',
    async (route) => {
      await listReleased
      await route.continue()
    },
  )

  await page
    .getByRole('button', {
      name: `Issue new temporary password for ${technician.name}`,
    })
    .click()
  await page.getByLabel('Role').selectOption('admin')
  await expect(page.getByText('Loading users...')).toBeVisible()

  fail()
  await expect(page.getByRole('alert')).toHaveText(
    `The request for a new temporary password for ${technician.name} failed. Try again shortly.`,
  )
  await expect(page.getByText('Loading users...')).toBeVisible()

  releaseList()
  await expect(page.getByText(admin.email)).toBeVisible()
  await expect(page.getByRole('alert')).toHaveCount(1)

  await page.getByLabel('Role').selectOption('')
  const row = page.locator('.user-row', { hasText: technician.email })
  await expect(row.getByRole('alert')).toHaveText('Try again shortly.')
  await expect(page.getByRole('alert')).toHaveCount(1)
})
