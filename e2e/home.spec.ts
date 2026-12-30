/** The site opens on a home page, not on a chapter. */
import { expect, test } from '@playwright/test'

test('greets a first-time visitor with a home page', async ({ page }) => {
  await page.goto('./')
  await expect(page.getByRole('heading', { level: 1, name: 'Bible' })).toBeVisible()
  await expect(page.getByRole('link', { name: /New to the Bible/ })).toBeVisible()
  await expect(page.locator('[data-chapter]')).toHaveCount(0)
})

test('offers the way back to where the visitor was reading', async ({ page }) => {
  await page.goto('#/read/ROM/8')
  await expect(page.locator('#v-ROM-8-1')).toBeVisible()
  await page.goto('./')
  await page.getByRole('link', { name: /Continue reading Romans 8/ }).click()
  await expect(page).toHaveURL(/read\/ROM\/8/)
  // The Read item in the navigation resumes too.
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Home' }).click()
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Read' }).click()
  await expect(page).toHaveURL(/read\/ROM\/8/)
})

test('goes to a typed reference, searches other words and opens a book', async ({ page }) => {
  await page.goto('./')
  const field = page.getByRole('searchbox', { name: 'Go to a reference or search' })
  await field.fill('ps 23')
  await field.press('Enter')
  await expect(page).toHaveURL(/read\/PSA\/23/)

  await page.goto('./')
  await field.fill('still waters')
  await page.getByRole('button', { name: 'Go', exact: true }).click()
  await expect(page).toHaveURL(/search\?q=still/)

  await page.goto('./')
  await page.getByRole('button', { name: 'Genesis' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Chapter 22', exact: true }).click()
  await page.getByRole('button', { name: 'Read Genesis 22' }).click()
  await expect(page).toHaveURL(/read\/GEN\/22/)
})

test('tells a returning visitor what is new, once', async ({ page }) => {
  await page.goto('./')
  const notice = page.getByRole('dialog', { name: /What’s new in version/ })
  await expect(page.getByRole('heading', { level: 1, name: 'Bible' })).toBeVisible()
  await expect(notice).toHaveCount(0)

  // As left behind by the version before.
  await page.evaluate(() => localStorage.setItem('bible-version', '1.0.0'))
  await page.reload()
  await expect(notice.getByRole('listitem').first()).toBeVisible()
  await notice.getByRole('button', { name: 'Got it' }).click()
  await page.reload()
  await expect(page.getByRole('heading', { level: 1, name: 'Bible' })).toBeVisible()
  await expect(notice).toHaveCount(0)
})

test('shows the version in use and offers no update when there is none', async ({ page }) => {
  await page.goto('./')
  await expect(page.getByText(/^Version \d+\.\d+\.\d+$/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Update' })).toHaveCount(0)
})
