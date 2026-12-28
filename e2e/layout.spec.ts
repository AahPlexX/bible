/** Screen shapes at the edges: phones held sideways and very narrow ones. */
import { expect, test, type Page } from '@playwright/test'

async function read(page: Page, path: string) {
  await page.goto(`#/read/${path}`)
  await expect(page.locator(`#v-${path.split('/').join('-')}-1`)).toBeAttached()
}

test('keeps the text in view while adjusting it on a phone held sideways', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 })
  await read(page, 'JHN/3')
  await page.getByRole('button', { name: 'Text and appearance' }).click()
  const panel = (await page.getByRole('dialog').boundingBox())!
  const text = (await page.locator('article').boundingBox())!
  expect(panel.x).toBeGreaterThan(400)
  expect(text.x + text.width).toBeLessThanOrEqual(panel.x + 1)
})

test('keeps floating actions clear of the side navigation', async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 360 })
  await read(page, 'JHN/3')
  await page.getByRole('button', { name: 'Verse 1', exact: true }).first().click()
  const rail = (await page.getByRole('navigation', { name: 'Main' }).boundingBox())!
  const actions = (await page.getByRole('region', { name: /selected passage/ }).boundingBox())!
  expect(rail.height).toBeGreaterThan(rail.width)
  expect(actions.x).toBeGreaterThanOrEqual(rail.x + rail.width)
})

test('never cuts off the passage name on the narrowest screens', async ({ page }) => {
  await page.setViewportSize({ width: 280, height: 653 })
  // Visiting two chapters first adds the quick-return button, the tightest case.
  for (const path of ['PSA/119', '1TH/5', '2TH/3', 'DEU/34']) {
    await read(page, path)
    const name = page
      .getByRole('button', { name: /Choose another passage/ })
      .locator('span:visible')
    expect(
      await name.evaluate((node) => node.scrollWidth <= node.clientWidth),
      `${path}: ${await name.innerText()}`,
    ).toBe(true)
  }
})
