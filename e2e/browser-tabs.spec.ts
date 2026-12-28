/** The site is often open in more than one browser tab. None may undo another's work. */
import { expect, test, type Page } from '@playwright/test'

async function read(page: Page, path: string) {
  await page.goto(`#/read/${path}`)
  await expect(page.locator(`#v-${path.split('/').join('-')}-1`)).toBeVisible()
}

async function writeNote(page: Page, verse: string, text: string) {
  await page
    .locator(`#v-${verse}`)
    .getByRole('button', { name: /^Verse \d+$/ })
    .click()
  await page.getByRole('button', { name: 'Note', exact: true }).click()
  await page.getByRole('textbox', { name: /Your note/ }).fill(text)
  await page.getByRole('button', { name: 'Save note' }).click()
  await expect(page.getByText('Note saved')).toBeVisible()
}

test('keeps what each tab writes', async ({ context }) => {
  const first = await context.newPage()
  const second = await context.newPage()
  await read(first, 'JHN/3')
  await read(second, 'PSA/23')

  await writeNote(first, 'JHN-3-16', 'Written in the first tab')
  // The second tab saves too, without having reloaded since the first one wrote.
  await writeNote(second, 'PSA-23-1', 'Written in the second tab')

  await first.reload()
  await first.goto('#/library?tab=notes')
  await expect(first.getByText('Written in the first tab')).toBeVisible()
  await expect(first.getByText('Written in the second tab')).toBeVisible()
})

test('shows a change made in another tab without reloading', async ({ context }) => {
  const first = await context.newPage()
  const second = await context.newPage()
  await read(first, 'JHN/3')
  await second.goto('#/library?tab=notes')

  await writeNote(first, 'JHN-3-16', 'Appears next door')
  await expect(second.getByText('Appears next door')).toBeVisible()
})

test('gives each browser tab its own set of passage tabs', async ({ context }) => {
  const first = await context.newPage()
  const second = await context.newPage()
  const openPassageTab = async (page: Page) => {
    await page.getByRole('button', { name: 'Chapter tools' }).click()
    await page.getByRole('button', { name: 'Open in a new tab' }).click()
  }
  await read(first, 'JHN/3')
  await openPassageTab(first)
  await read(second, 'PSA/23')

  await first.reload()
  const tabs = first.getByRole('navigation', { name: 'Open passages' })
  await expect(tabs.getByRole('button', { name: 'John 3', exact: true })).toHaveCount(2)
})
