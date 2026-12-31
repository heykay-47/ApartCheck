import { admin, expect, test } from './support/fixtures.ts'

test('a fresh stack bootstraps its first Administrator', async ({ page }) => {
  await page.goto('/setup')
  await expect(
    page.getByRole('heading', { name: /set up your society/i }),
  ).toBeVisible()
  await page.getByLabel('Society name').fill('Browser Suite Society')
  await page.getByLabel('Address').fill('Browser Suite Address')
  await page.getByLabel('Administrator name').fill(admin.name)
  await page.getByLabel('Email').fill(admin.email)
  await page.getByLabel('Phone').fill('+14155550101')
  await page.getByLabel('Password').fill(admin.password)
  await page.getByRole('button', { name: 'Create society' }).click()
  await expect(page).toHaveURL(/dashboard/)
  await expect(
    page.getByRole('link', { name: 'Units', exact: true }),
  ).toBeVisible()
})
