import { admin, expect, test } from './support/fixtures.ts'

test('admin account setup to resident QR scan flow', async ({
  page,
  session,
}) => {
  await session.signIn(admin)

  await page.getByRole('link', { name: 'Units', exact: true }).click()
  await page.getByLabel('Building').fill('Tower A')
  await page.getByLabel('Floor').fill('1')
  await page.getByLabel('Unit number').fill('A-101')
  await page.getByRole('button', { name: 'Create unit' }).click()
  await expect(page.getByText('Unit created')).toBeVisible()

  await page.getByRole('link', { name: 'Users' }).click()
  await expect(page).toHaveURL(/admin\/users/)
  const resident = await session.createAccount({
    role: 'resident',
    name: 'Phase One Resident',
    unitLabel: 'Tower A / 1 / A-101',
  })
  const technician = await session.createAccount({
    role: 'technician',
    name: 'Phase One Technician',
  })

  await page.getByRole('link', { name: 'Admin assets' }).click()
  await page.getByLabel('Asset name').fill('Phase One Lift')
  await page.getByLabel('Location').fill('Tower A lobby')
  const assetResponse = page.waitForResponse(
    (response) =>
      response.url().endsWith('/api/assets') &&
      response.request().method() === 'POST',
  )
  await page.getByRole('button', { name: 'Create asset' }).click()
  const createdAsset = await (await assetResponse).json()
  expect(createdAsset.asset).toMatchObject({ name: 'Phase One Lift' })
  expect(createdAsset.asset.id).toEqual(expect.any(String))
  const assetCode = createdAsset.asset.assetCode as string
  expect(assetCode).toMatch(/^LFT-[A-Z2-9]{6}$/)
  await page.goto(`/assets/${createdAsset.asset.id}`)
  await expect(page.getByTestId('identity-plate')).toBeVisible()
  await expect(
    page.getByRole('img', { name: new RegExp(assetCode ?? '') }),
  ).toBeVisible()

  await session.signIn(resident)
  await page.goto(`/tickets/new?assetId=${createdAsset.asset.id}`)
  await page.getByLabel('Title').fill('Lift guide is worn')
  await page
    .getByLabel('Description')
    .fill('The lift guide is worn and needs replacement before further use.')
  await page.getByRole('button', { name: 'Report ticket' }).click()
  await expect(page).toHaveURL(/\/tickets\/[a-f0-9]{24}$/)
  const ticketUrl = page.url()
  await expect(
    page.getByRole('heading', { name: 'Lift guide is worn' }),
  ).toBeVisible()

  await session.signIn(admin)
  await page.goto(ticketUrl)
  await page.getByRole('button', { name: 'Assign technician' }).click()
  await page
    .getByRole('dialog', { name: 'Choose technician' })
    .getByLabel('Technician', { exact: true })
    .selectOption({ label: `${technician.name} — ${technician.email}` })
  await page.getByRole('button', { name: 'Save assignment' }).click()
  await expect(page.getByText('assigned', { exact: true })).toBeVisible()

  await session.signIn(technician)
  await page.goto(ticketUrl)
  await page.getByRole('button', { name: 'Start work' }).click()
  await page.getByRole('button', { name: 'Confirm' }).click()
  await expect(page.getByText('in progress', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Submit completion' }).click()
  await page
    .getByLabel('Completion summary')
    .fill('Replaced worn lift-door guide and tested two full cycles.')
  await page.getByRole('button', { name: 'Confirm' }).click()
  await expect(
    page.getByText('awaiting verification', { exact: true }),
  ).toBeVisible()

  await session.signIn(resident)
  await page.goto(ticketUrl)
  await expect(
    page.getByText('awaiting verification', { exact: true }),
  ).toBeVisible()
  await expect(page.getByRole('button', { name: 'Verify work' })).toHaveCount(0)

  await session.signIn(admin)
  await page.goto(ticketUrl)
  await page.getByRole('button', { name: 'Return for rework' }).click()
  await page
    .getByLabel('Reason')
    .fill('Please retest the guide after replacement.')
  await page.getByRole('button', { name: 'Confirm' }).click()
  await expect(page.getByText('in progress', { exact: true })).toBeVisible()

  await session.signIn(technician)
  await page.goto(ticketUrl)
  await page.getByRole('button', { name: 'Submit completion' }).click()
  await page
    .getByLabel('Completion summary')
    .fill('Replaced worn lift-door guide and tested two full cycles.')
  await page.getByRole('button', { name: 'Confirm' }).click()
  await expect(
    page.getByText('awaiting verification', { exact: true }),
  ).toBeVisible()

  await session.signIn(admin)
  await page.goto(ticketUrl)
  await page.getByRole('button', { name: 'Verify work' }).click()
  await page.getByRole('button', { name: 'Confirm' }).click()
  await expect(page.getByText('completed', { exact: true })).toBeVisible()

  await session.signIn(resident)
  await page.goto('/scan/invalid-token')
  await expect(page.getByText(/asset is unavailable/i)).toBeVisible()
  await expect(page.getByRole('link', { name: 'Users' })).toHaveCount(0)
  const mutation = await page.request.patch('/api/assets/invalid-id', {
    data: { name: 'Nope', category: 'lift', locationDescription: 'Nope' },
  })
  expect(mutation.status()).toBe(403)
})
