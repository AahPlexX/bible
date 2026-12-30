/** The visitor journeys, one test per area of the product. */
import { expect, test, type Page } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('#/read/JHN/3')
  await expect(page.locator('#v-JHN-3-16')).toBeVisible()
})

const verse = (page: Page, number: number) =>
  page.getByRole('button', { name: `Verse ${number}`, exact: true }).first()

const actions = (page: Page) =>
  page.getByRole('region', { name: 'Actions for the selected passage' })

async function open(page: Page, path: string) {
  await page.goto(`#/${path}`)
  await expect(page.locator('main h1').first()).toBeAttached()
}

test('picks a book, chapter and verse', async ({ page }) => {
  await page.getByRole('button', { name: /Choose another passage/ }).click()
  await page.getByText('Law', { exact: true }).first().click()
  await page.getByRole('button', { name: 'Genesis' }).click()
  await page.getByRole('button', { name: 'Chapter 22', exact: true }).click()
  await page.getByRole('button', { name: 'Start at verse 14' }).click()
  await expect(page).toHaveURL(/read\/GEN\/22\/14/)
  await expect(page.locator('#v-GEN-22-14')).toBeInViewport()
})

test('continues into the next chapter and updates the header', async ({ page }) => {
  await page.locator('#v-JHN-3-36').scrollIntoViewIfNeeded()
  await expect(page.locator('#v-JHN-4-1')).toBeAttached()
  await page.locator('#v-JHN-4-30').scrollIntoViewIfNeeded()
  await expect(page.getByRole('button', { name: /^John 4\. Choose/ })).toBeVisible()
})

test('keeps a trail and returns to the previous passage', async ({ page }) => {
  await open(page, 'read/PSA/23')
  await page.getByRole('button', { name: 'Return to John 3' }).click()
  await expect(page).toHaveURL(/read\/JHN\/3$/)
})

test('highlights, notes and bookmarks a verse, and remembers them', async ({ page }) => {
  await verse(page, 16).click()
  await actions(page).getByRole('button', { name: 'Highlight' }).click()
  await page.getByLabel('Theme label').fill('Love')
  await page.getByRole('button', { name: /Highlight yellow/ }).click()

  await verse(page, 17).click()
  await actions(page).getByRole('button', { name: 'Note' }).click()
  await page.getByRole('textbox', { name: /Your note/ }).fill('Not to condemn')
  await page.getByRole('button', { name: 'Save note' }).click()

  await verse(page, 18).click()
  await actions(page).getByRole('button', { name: 'Bookmark' }).click()

  await page.waitForTimeout(300)
  await page.reload()
  await expect(page.getByRole('button', { name: 'Your note on verse 17' })).toBeVisible()
  await open(page, 'library?tab=highlights')
  await expect(page.locator('li.card').getByText('Love', { exact: true })).toBeVisible()
  await open(page, 'library?tab=notes')
  await expect(page.getByText('Not to condemn')).toBeVisible()
  await open(page, 'library?tab=bookmarks')
  await expect(page.getByRole('link', { name: 'John 3:18' })).toBeVisible()
})

test('previews cross-references and original words', async ({ page }) => {
  await page.getByRole('button', { name: 'Cross-references for verse 16' }).first().click()
  const panel = page.getByRole('dialog')
  await expect(panel.getByText('Romans 5:8')).toBeVisible()
  await panel.getByRole('button', { name: 'Next reference' }).click()
  await expect(panel.getByText('2 of 8')).toBeVisible()
  await panel.getByRole('button', { name: 'Close' }).click()

  await verse(page, 16).click()
  await actions(page).getByRole('button', { name: 'Words' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'loved', exact: true }).click()
  await expect(page.getByRole('dialog').getByText('G25', { exact: false })).toBeVisible()
  await page.getByRole('button', { name: /Used in \d+ verses/ }).click()
  await expect(page.getByRole('dialog').getByRole('link').first()).toBeVisible()
})

test('opens the person behind a name in a selected verse', async ({ page }) => {
  await open(page, 'read/GEN/5')
  await verse(page, 3).click()
  await expect(verse(page, 3)).toHaveAttribute('aria-pressed', 'true')
  const name = page.locator('#v-GEN-5-3').getByRole('button', { name: 'Seth', exact: true })
  await name.click()
  const panel = page.getByRole('dialog', { name: 'Person' })
  await expect(panel.getByRole('heading', { name: 'Seth', exact: true })).toBeVisible()
  // On phones the sheet rises from the bottom, so the name is scrolled above its top edge.
  if (test.info().project.name === 'phone')
    await expect
      .poll(async () => {
        const [nameBox, sheetBox] = await Promise.all([name.boundingBox(), panel.boundingBox()])
        return nameBox!.y + nameBox!.height <= sheetBox!.y
      })
      .toBe(true)
})

test('shows the reading tip until it is dismissed', async ({ page }) => {
  const tip = page.getByRole('note').filter({ hasText: 'Tap a verse' })
  await expect(tip).toBeVisible()
  await tip.getByRole('button', { name: 'Dismiss tip' }).click()
  await page.reload()
  await expect(page.locator('#v-JHN-3-16')).toBeVisible()
  await expect(tip).toBeHidden()
})

test('keeps a selected verse above the selection bar, with a 24px number', async ({ page }) => {
  const number = await verse(page, 16).boundingBox()
  expect(number!.width).toBeGreaterThanOrEqual(24)
  expect(number!.height).toBeGreaterThanOrEqual(24)
  await verse(page, 16).click()
  await actions(page).getByRole('button', { name: 'More' }).click()
  await expect
    .poll(async () => {
      const [verseBox, barBox] = await Promise.all([
        page.locator('#v-JHN-3-16').boundingBox(),
        actions(page).boundingBox(),
      ])
      return verseBox!.y + verseBox!.height <= barBox!.y
    })
    .toBe(true)
})

test('copies a passage with a citation', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await verse(page, 16).click()
  await actions(page).getByRole('button', { name: 'Copy' }).click()
  await page.getByRole('button', { name: 'Copy passage' }).click()
  await expect(page.getByText('Copied. Ready to paste.')).toBeVisible()
  const text = await page.evaluate(() => navigator.clipboard.readText())
  expect(text).toContain('For God so loved the world')
  expect(text).toContain('— John 3:16 (BSB)')
})

test('changes appearance and compares translations', async ({ page }) => {
  await page.getByRole('button', { name: 'Text and appearance' }).click()
  await page.getByText('Dim', { exact: true }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dim')
  await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click()

  await page.getByRole('button', { name: /Bible translation/ }).click()
  await page.getByLabel('King James Version').check()
  await expect(page.getByText(/only begotten Son/).first()).toBeVisible()
  await expect(page.getByText(/His one and only Son/).first()).toBeVisible()
})

test('offers distraction-free reading', async ({ page }) => {
  await page.getByRole('button', { name: 'Chapter tools' }).click()
  await page.getByRole('button', { name: 'Distraction-free reading' }).click()
  await expect(page.getByRole('navigation', { name: 'Main' })).toBeHidden()
  // The reading toolbar goes too, and returns briefly when asked for.
  const passagePicker = page.getByRole('button', { name: /Choose another passage/ })
  await expect(passagePicker).not.toBeInViewport({ timeout: 6000 })
  await page.mouse.move(200, 20)
  await expect(passagePicker).toBeInViewport()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible()
})

test('searches with a scope and jumps to a result', async ({ page }) => {
  await open(page, 'search')
  await page.getByRole('searchbox').fill('quiet wat')
  await page.getByLabel('Search within').selectOption('PSA')
  await page.getByRole('link', { name: /Psalm 23:2/ }).click()
  await expect(page).toHaveURL(/read\/PSA\/23\/2/)
  await open(page, 'search?q=1+cor+13')
  await page.getByRole('link', { name: 'Go to 1 Corinthians 13' }).click()
  await expect(page).toHaveURL(/read\/1CO\/13/)
})

test('opens a topic passage in context', async ({ page }) => {
  await open(page, 'topics/anxiety')
  await page.getByRole('button', { name: 'Read in context: Philippians 4:6–7' }).click()
  await expect(page.getByRole('dialog').getByText(/Rejoice in the Lord/)).toBeVisible()
})

test('follows a plan', async ({ page }) => {
  await open(page, 'plans')
  await page.getByRole('button', { name: 'Start The Gospel of John' }).click()
  const plan = page.getByRole('article', { name: 'The Gospel of John' })
  await plan.getByRole('button', { name: 'Mark complete' }).click()
  await expect(plan.getByText('1 of 21 done')).toBeVisible()
  await expect(plan.getByText('Reading 2')).toBeVisible()
})

test('memorizes a verse with progressive hiding', async ({ page }) => {
  await verse(page, 16).click()
  await actions(page).getByRole('button', { name: 'More' }).click()
  await actions(page).getByRole('button', { name: 'Memorize' }).click()
  await open(page, 'memorize')
  await page.getByRole('button', { name: 'Practise' }).click()
  await page.getByRole('button', { name: 'Hide more' }).click()
  await expect(page.getByRole('button', { name: /Reveal hidden word/ }).first()).toBeVisible()
  await page.getByRole('button', { name: 'Good' }).click()
  await expect(page.getByText(/^Review /)).toBeVisible()
})

test('saves a reflection as a private note', async ({ page }) => {
  await page.getByRole('button', { name: 'Reflect on this chapter' }).first().click()
  await page.getByPlaceholder('Only you can see this.').fill('A new birth')
  await page.getByRole('button', { name: 'Save to notes' }).click()
  await open(page, 'library?tab=notes')
  await expect(page.getByText('A new birth')).toBeVisible()
})

test('runs a group and invites a second reader', async ({ page, context, browser }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await open(page, 'groups')
  await page.getByLabel('Your name in groups').fill('Ada')
  await page.getByLabel('Group name').fill('Tuesday table')
  await page.getByRole('button', { name: 'Create group' }).click()
  await page.getByPlaceholder('Share a thought on this reading').fill('Glad to begin')
  await page.getByRole('button', { name: 'Post' }).click()
  await expect(page.getByText('Glad to begin')).toBeVisible()
  await page.getByRole('button', { name: 'Copy invite link' }).click()
  const link = await page.evaluate(() => navigator.clipboard.readText())

  const friend = await (await browser.newContext()).newPage()
  await friend.goto(link)
  await friend.getByLabel('Your name in groups').fill('Grace')
  await friend.getByRole('button', { name: 'Join group' }).click()
  await expect(friend.getByRole('heading', { name: 'Tuesday table' })).toBeVisible()
  await friend.context().close()
})

test('shows places, routes and the timeline', async ({ page }) => {
  await open(page, 'map?ref=JHN.4')
  await page.getByRole('list', { name: 'Places' }).getByRole('button', { name: 'Sychar' }).click()
  await expect(page.getByText(/km from Jerusalem/)).toBeVisible()
  await page.getByLabel('Travel route').selectOption('rome')
  await expect(page.getByText(/km in straight lines/)).toBeVisible()
  await open(page, 'timeline?ref=JHN.3')
  await expect(page.getByText(/belongs to about AD 27/)).toBeVisible()
})

test('makes a quote card and a print preview', async ({ page }) => {
  await open(page, 'card?ref=JHN.3.16')
  await page.getByText('Tall', { exact: true }).click()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Save image' }).click()
  expect((await download).suggestedFilename()).toBe('JHN.3.16.png')
  await open(page, 'print?ref=PSA.23')
  const preview = page.getByRole('region', { name: 'Print preview' })
  await expect(preview).toContainText('shepherd')
  await expect(preview.getByText('Page 1 of 1')).toBeVisible()
  await page.getByLabel('To chapter').fill('30')
  await expect(preview.getByText(/Page 2 of \d+/)).toBeVisible()
})

test('keeps working offline after saving a translation', async ({ page, context }) => {
  await page.evaluate(() => navigator.serviceWorker.ready)
  await open(page, 'settings')
  await page.getByRole('button', { name: 'Save World English Bible' }).click()
  await expect(page.getByRole('button', { name: 'Remove World English Bible' })).toBeVisible({
    timeout: 30_000,
  })
  await open(page, 'read/JHN/3')
  await page.getByRole('button', { name: /Bible translation/ }).click()
  await page.getByText('WEB', { exact: true }).click()
  await context.setOffline(true)
  await page.reload()
  await open(page, 'read/ROM/8')
  await expect(page.locator('#v-ROM-8-28')).toBeVisible()
})

test('narrates from a chosen verse', async ({ page }) => {
  // Headless browsers have no voices, so record what would be spoken.
  await page.addInitScript(() => {
    const spoken: string[] = []
    Object.assign(window, { spoken })
    speechSynthesis.speak = (utterance) => void spoken.push(utterance.text)
  })
  await page.reload()
  await verse(page, 16).click()
  await actions(page).getByRole('button', { name: 'Listen' }).click()
  const bar = page.getByRole('region', { name: 'Narration' })
  await expect(bar.getByText('John 3:16')).toBeVisible()
  await bar.getByRole('button', { name: 'Next verse' }).click()
  await expect(bar.getByText('John 3:17')).toBeVisible()
  const spoken = await page.evaluate(() => (window as unknown as { spoken: string[] }).spoken)
  expect(spoken[0]).toContain('For God so loved')
})

test('bookmarks a whole chapter and swipes to the next', async ({ page }) => {
  await page.getByRole('button', { name: 'Chapter tools' }).click()
  await page.getByText('Keep and share', { exact: true }).click()
  await page.getByRole('button', { name: 'Bookmark this chapter' }).click()
  await expect(page.getByText('Bookmarked John 3')).toBeVisible()

  const article = page.locator('article').first()
  const touch = (clientX: number) => ({ identifier: 0, clientX, clientY: 300 })
  await article.dispatchEvent('touchstart', { touches: [touch(300)], changedTouches: [touch(300)] })
  await article.dispatchEvent('touchend', { touches: [], changedTouches: [touch(100)] })
  await expect(page).toHaveURL(/read\/JHN\/4$/)
})
