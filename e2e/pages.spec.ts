/** Every page renders without errors, passes axe and never scrolls sideways. */
import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const PAGES = [
  '',
  'read/JHN/3/16',
  'read/PSA/23',
  'search?q=still+waters',
  'topics',
  'topics/anxiety',
  'library',
  'plans',
  'memorize',
  'groups',
  'map?ref=ACT.13',
  'timeline?ref=ISA.6',
  'card?ref=JHN.3.16',
  'print?ref=PSA.23',
  'settings',
  'words?w=mercy',
  'lessons',
  'diagram?ref=JHN.3.16',
  'family?ref=LUK.15',
  'live',
  'prayer',
  'seasons',
  'start',
  'coverage',
  'present?ref=JHN.3.16',
  'bundle?d=broken',
]

async function settle(page: Page) {
  await expect(page.locator('main h1').first()).toBeAttached()
  await expect(page.getByText('Loading…')).toHaveCount(0)
}

function collectErrors(page: Page) {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()))
  return errors
}

const violations = async (page: Page) =>
  (await new AxeBuilder({ page }).analyze()).violations.map(
    (violation) => `${violation.id}: ${violation.nodes.map((node) => node.target).join(' | ')}`,
  )

const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)

for (const path of PAGES) {
  test(path, async ({ page }) => {
    const errors = collectErrors(page)
    await page.goto(`#/${path}`)
    await settle(page)
    expect(await violations(page)).toEqual([])
    expect(await overflow(page)).toBeLessThanOrEqual(0)
    expect(errors).toEqual([])
  })
}

for (const theme of ['paper', 'dim', 'contrast']) {
  test(`reader is accessible in the ${theme} theme`, async ({ page }) => {
    await page.goto('#/read/JHN/3')
    await settle(page)
    await page.evaluate((name) => (document.documentElement.dataset.theme = name), theme)
    expect(await violations(page)).toEqual([])
  })
}

test('narrow screens at large zoom reflow without sideways scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 500 })
  for (const path of ['read/JHN/3', 'search?q=love', 'plans', 'map', 'settings']) {
    await page.goto(`#/${path}`)
    await settle(page)
    expect(await overflow(page), path).toBeLessThanOrEqual(0)
  }
})
