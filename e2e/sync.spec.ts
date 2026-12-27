/** Two separate browsers exchange records directly. Needs the public relays, so it is opt-in. */
import { expect, test } from '@playwright/test'

test.skip(!process.env.SYNC_TEST, 'Set SYNC_TEST=1 to run against live relays')

test('a note written on one device appears on the other', async ({ browser }) => {
  test.setTimeout(120_000)
  const first = await (await browser.newContext()).newPage()
  const second = await (await browser.newContext()).newPage()

  await first.goto('#/settings')
  await first.getByRole('button', { name: 'Create a code' }).click()
  const code = await first.locator('p.font-mono').innerText()

  await second.goto('#/settings')
  await second.getByPlaceholder('Or enter a code').fill(code)
  await second.getByRole('button', { name: 'Link', exact: true }).click()
  await expect(second.getByText(/Connected to 1 device/)).toBeVisible({ timeout: 60_000 })

  await first.goto('#/read/JHN/3')
  await first.getByRole('button', { name: 'Verse 16', exact: true }).first().click()
  await first.getByRole('button', { name: 'Note', exact: true }).click()
  await first.getByRole('textbox', { name: /Your note/ }).fill('Sent across')
  await first.getByRole('button', { name: 'Save note' }).click()

  await second.goto('#/library?tab=notes')
  await expect(second.getByText('Sent across')).toBeVisible({ timeout: 30_000 })
})
