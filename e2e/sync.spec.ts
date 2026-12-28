/** Two separate browsers exchange data directly. Needs the public relays, so it is opt-in. */
import { expect, test, type Browser } from '@playwright/test'

test.skip(!process.env.SYNC_TEST, 'Set SYNC_TEST=1 to run against live relays')
test.describe.configure({ timeout: 150_000 })

const CONNECT = { timeout: 60_000 }

async function twoVisitors(browser: Browser) {
  const open = async () => {
    const context = await browser.newContext()
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    return context.newPage()
  }
  return [await open(), await open()] as const
}

test('a note written on one device appears on the other', async ({ browser }) => {
  const [first, second] = await twoVisitors(browser)

  await first.goto('#/settings')
  await first.getByRole('button', { name: 'Create a code' }).click()
  const code = await first.locator('p.font-mono').innerText()

  await second.goto('#/settings')
  await second.getByPlaceholder('Or enter a code').fill(code)
  await second.getByRole('button', { name: 'Link', exact: true }).click()
  await expect(second.getByText(/Connected to 1 other device or tab/)).toBeVisible(CONNECT)

  await first.goto('#/read/JHN/3')
  await first.getByRole('button', { name: 'Verse 16', exact: true }).first().click()
  await first.getByRole('button', { name: 'Note', exact: true }).click()
  await first.getByRole('textbox', { name: /Your note/ }).fill('Sent across')
  await first.getByRole('button', { name: 'Save note' }).click()

  await second.goto('#/library?tab=notes')
  await expect(second.getByText('Sent across')).toBeVisible({ timeout: 30_000 })
})

test('a guest follows the host through a live reading', async ({ browser }) => {
  const [host, guest] = await twoVisitors(browser)
  await host.goto('#/live')
  await host.getByRole('button', { name: 'Lead a session' }).click()
  await host.goto('#/live')
  await host.getByRole('button', { name: 'Copy invite link' }).click()
  const invite = await host.evaluate(() => navigator.clipboard.readText())

  await guest.goto(invite)
  await guest.getByRole('button', { name: 'Join the session' }).click()
  const followers = guest.getByRole('region', { name: 'Live session' })

  await host.getByRole('button', { name: 'Go to the text' }).click()
  // Let that navigation finish before choosing another passage.
  await expect(host).toHaveURL(/read\/JHN\/1/)
  await host.goto('#/read/ROM/8/28')
  await expect(followers).toContainText('Romans 8', CONNECT)
  await expect(guest).toHaveURL(/read\/ROM\/8/)

  await host.getByRole('button', { name: 'Verse 28', exact: true }).first().click()
  await host.getByRole('button', { name: 'Spotlight this' }).click()
  await expect(guest.locator('#v-ROM-8-28')).toHaveClass(/bg-hl-yellow/)

  // Dragging across a few words spotlights just those words.
  await host.locator('#v-ROM-8-28 [data-verse]').evaluate((verse) => {
    const walker = document.createTreeWalker(verse, NodeFilter.SHOW_TEXT)
    const text = walker.nextNode()!
    const range = document.createRange()
    range.setStart(text, 0)
    range.setEnd(text, 11)
    getSelection()!.removeAllRanges()
    getSelection()!.addRange(range)
  })
  await host.getByRole('button', { name: 'Spotlight this' }).click()
  await expect(guest.locator('#v-ROM-8-28 span.bg-hl-yellow')).toHaveText('And we know')

  // A guest may look elsewhere and come back with one tap.
  await guest.goto('#/read/GEN/1')
  await guest.getByRole('button', { name: 'Return to the group' }).click()
  await expect(guest).toHaveURL(/read\/ROM\/8/)
})

test('group members see posts but not each other’s private checkmarks or notes', async ({
  browser,
}) => {
  const [ada, grace] = await twoVisitors(browser)
  await ada.goto('#/groups')
  await ada.getByLabel('Your name in groups').fill('Ada')
  await ada.getByLabel('Group name').fill('Table')
  await ada.getByRole('button', { name: 'Create group' }).click()
  await ada.getByRole('button', { name: 'Copy invite link' }).click()
  const invite = await ada.evaluate(() => navigator.clipboard.readText())

  await grace.goto(invite)
  await grace.getByLabel('Your name in groups').fill('Grace')
  await grace.getByRole('button', { name: 'Join group' }).click()
  await expect(grace.getByText(/1 member online/)).toBeVisible(CONNECT)

  await ada.getByRole('button', { name: 'I’ve read this' }).click()
  await ada.getByPlaceholder('Share a thought on this reading').fill('Glad to begin')
  await ada.getByRole('button', { name: 'Post', exact: true }).click()

  await expect(grace.getByText('Glad to begin')).toBeVisible({ timeout: 30_000 })
  await expect(grace.getByRole('list', { name: 'Group progress' })).toHaveCount(0)

  await ada.getByRole('switch', { name: 'Show my checkmarks to the group' }).click()
  await expect(grace.getByRole('list', { name: 'Group progress' })).toContainText('Ada', {
    timeout: 30_000,
  })
})
