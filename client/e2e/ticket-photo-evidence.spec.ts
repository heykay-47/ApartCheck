import { admin, expect, test, validPng } from './support/fixtures.ts'

test('resident report to verified immutable Ticket photo attempts', async ({
  page,
  session,
}) => {
  const cloudinaryRequests: string[] = []
  page.on('request', (request) => {
    const hostname = new URL(request.url()).hostname
    if (hostname === 'cloudinary.com' || hostname.endsWith('.cloudinary.com'))
      cloudinaryRequests.push(request.url())
  })
  await session.signIn(admin)

  await page.getByRole('link', { name: 'Units', exact: true }).click()
  await page.getByLabel('Building').fill('Tower Photo')
  await page.getByLabel('Floor').fill('2')
  await page.getByLabel('Unit number').fill('P-201')
  await page.getByRole('button', { name: 'Create unit' }).click()
  await expect(page.getByText('Unit created')).toBeVisible()

  const resident = await session.createAccount({
    role: 'resident',
    name: 'Photo Evidence Resident',
    unitLabel: 'Tower Photo / 2 / P-201',
  })
  const technician = await session.createAccount({
    role: 'technician',
    name: 'Photo Evidence Technician',
  })

  await session.signIn(resident)
  await page.goto('/tickets/new')
  await page.getByLabel('Title').fill('Lift guide needs completion proof')
  await page
    .getByLabel('Description')
    .fill('The lift guide was repaired and needs documented completion proof.')
  await page.getByRole('button', { name: 'Report ticket' }).click()
  await expect(page).toHaveURL(/\/tickets\/[a-f0-9]{24}$/)
  const ticketUrl = page.url()
  await expect(
    page.getByRole('heading', { name: 'Lift guide needs completion proof' }),
  ).toBeVisible()

  await session.signIn(admin)
  await page.goto(ticketUrl)
  await page.getByRole('button', { name: 'Assign technician' }).click()
  const assignment = page.getByRole('dialog')
  await assignment.getByLabel('Technician', { exact: true }).selectOption({
    label: `${technician.name} — ${technician.email}`,
  })
  await assignment
    .getByLabel('Required photos', { exact: true })
    .selectOption('2')
  await assignment.getByRole('button', { name: 'Save assignment' }).click()
  await expect(page.getByText('assigned', { exact: true })).toBeVisible()
  await expect(
    page.getByRole('heading', { name: 'Photo requirement' }),
  ).toBeVisible()
  await expect(page.getByLabel('Required photos', { exact: true })).toHaveValue(
    '2',
  )

  await session.signIn(technician)
  await page.goto(ticketUrl)
  await page.getByRole('button', { name: 'Start work' }).click()
  await page.getByRole('button', { name: 'Confirm' }).click()
  await expect(page.getByText('in progress', { exact: true })).toBeVisible()

  await page.getByLabel('Completion photos').setInputFiles({
    name: 'repair-proof.png',
    mimeType: 'image/png',
    buffer: validPng,
  })
  await expect(page.getByText('repair-proof.png uploaded.')).toBeVisible()
  await expect(page.getByText('1 active photo')).toBeVisible()
  await expect(page.getByText('1 more photo required')).toBeVisible()

  await page.getByRole('button', { name: 'Submit completion' }).click()
  const blockedSubmission = page.getByRole('dialog')
  await expect(blockedSubmission).toContainText('1 more photo required')
  await expect(
    blockedSubmission.getByRole('button', { name: 'Confirm submission' }),
  ).toBeDisabled()
  await blockedSubmission.getByRole('button', { name: 'Cancel' }).click()
  await expect(
    page.getByRole('button', { name: 'Submit completion' }),
  ).toBeFocused()

  await page.getByLabel('Completion photos').setInputFiles({
    name: 'repair-proof-second.png',
    mimeType: 'image/png',
    buffer: validPng,
  })
  await expect(
    page.getByText('repair-proof-second.png uploaded.'),
  ).toBeVisible()
  await expect(page.getByText('Photo requirement met.')).toBeVisible()
  await page.getByRole('button', { name: 'Submit completion' }).click()
  const firstSubmission = page.getByRole('dialog')
  await firstSubmission
    .getByLabel('Completion summary')
    .fill('Repaired the lift guide and tested two complete cycles.')
  await firstSubmission
    .getByRole('button', { name: 'Confirm submission' })
    .click()
  await expect(
    page.getByText('awaiting verification', { exact: true }),
  ).toBeVisible()
  await expect(
    page.getByRole('heading', {
      name: 'Submission attempt 1 — Awaiting verification',
    }),
  ).toBeVisible()

  await session.signIn(admin)
  await page.goto(ticketUrl)
  await page.getByRole('button', { name: 'Return for rework' }).click()
  await page
    .getByLabel('Reason')
    .fill('Add a second completion attempt after checking the guide again.')
  await page.getByRole('button', { name: 'Confirm' }).click()
  await expect(page.getByText('in progress', { exact: true })).toBeVisible()
  await expect(
    page.getByRole('heading', { name: 'Submission attempt 1 — Returned' }),
  ).toBeVisible()

  await session.signIn(technician)
  await page.goto(ticketUrl)
  await page.getByLabel('Completion photos').setInputFiles([
    {
      name: 'repair-proof-returned.png',
      mimeType: 'image/png',
      buffer: validPng,
    },
    {
      name: 'repair-proof-returned-second.png',
      mimeType: 'image/png',
      buffer: validPng,
    },
  ])
  await expect(page.getByText('2 active photos')).toBeVisible()
  await page.getByRole('button', { name: 'Submit completion' }).click()
  const secondSubmission = page.getByRole('dialog')
  await secondSubmission
    .getByLabel('Completion summary')
    .fill('Rechecked the lift guide and documented the corrected alignment.')
  await secondSubmission
    .getByRole('button', { name: 'Confirm submission' })
    .click()
  await expect(
    page.getByText('awaiting verification', { exact: true }),
  ).toBeVisible()

  await session.signIn(admin)
  await page.goto(ticketUrl)
  await expect(
    page.getByRole('heading', { name: 'Submission attempt 1 — Returned' }),
  ).toBeVisible()
  await expect(
    page.getByRole('heading', {
      name: 'Submission attempt 2 — Awaiting verification',
    }),
  ).toBeVisible()

  await page
    .getByRole('button', {
      name: 'View evidence photo 1 from submission attempt 1',
    })
    .click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await expect(
    page.getByRole('img', {
      name: 'Evidence photo 1 from submission attempt 1',
    }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Close photo' }).click()

  await page.getByRole('button', { name: 'Verify work' }).click()
  await page.getByRole('button', { name: 'Confirm' }).click()
  await expect(page.getByText('completed', { exact: true })).toBeVisible()
  await expect(
    page.getByRole('heading', { name: 'Submission attempt 1 — Returned' }),
  ).toBeVisible()
  await expect(
    page.getByRole('heading', {
      name: 'Submission attempt 2 — Verified',
    }),
  ).toBeVisible()
  await expect(cloudinaryRequests).toEqual([])
})
