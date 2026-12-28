/** Everything important works without a pointer, and focus stays where it was left. */
import { expect, test, type Locator, type Page } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('#/read/JHN/3')
  await expect(page.locator('#v-JHN-3-16')).toBeVisible()
})

async function activate(page: Page, target: Locator) {
  await target.focus()
  await page.keyboard.press('Enter')
}

const trigger = (page: Page, name: string | RegExp) => page.getByRole('button', { name })

for (const [label, name] of [
  ['passage picker', /Choose another passage/],
  ['chapter tools', 'Chapter tools'],
  ['display panel', 'Text and appearance'],
] as const) {
  test(`returns focus after closing the ${label}`, async ({ page }) => {
    await activate(page, trigger(page, name))
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(trigger(page, name)).toBeFocused()
  })
}

test('returns focus after closing a study panel', async ({ page }) => {
  const marker = trigger(page, 'Cross-references for verse 16').first()
  await activate(page, marker)
  await expect(page.getByRole('dialog').getByText('Romans 5:8')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(marker).toBeFocused()
})

test('picks a passage and acts on a verse with the keyboard alone', async ({ page }) => {
  await activate(page, trigger(page, /Choose another passage/))
  await activate(page, page.getByRole('dialog').getByRole('button', { name: 'Psalms' }))
  await activate(page, page.getByRole('button', { name: 'Chapter 23', exact: true }))
  await activate(page, page.getByRole('button', { name: 'Start at verse 2', exact: true }))
  await expect(page).toHaveURL(/read\/PSA\/23\/2/)

  await activate(
    page,
    page.locator('#v-PSA-23-2').getByRole('button', { name: 'Verse 2', exact: true }),
  )
  const bar = page.getByRole('region', { name: 'Actions for the selected passage' })
  await activate(page, bar.getByRole('button', { name: 'Note', exact: true }))
  await expect(page.getByRole('textbox', { name: /Your note/ })).toBeFocused()
  await page.keyboard.type('Still waters')
  await activate(page, page.getByRole('button', { name: 'Save note' }))
  await expect(trigger(page, 'Your note on verse 2')).toBeVisible()
})
