/** Visitor journeys for the study, workspace, teaching, rhythm and sharing features. */
import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'

const errors = new WeakMap<Page, string[]>()

test.beforeEach(async ({ page }) => {
  const seen: string[] = []
  errors.set(page, seen)
  page.on('pageerror', (error) => seen.push(error.message))
  page.on('console', (message) => {
    // Public signalling relays come and go; the app uses whichever answer.
    if (message.type() === 'error' && !message.text().startsWith('WebSocket connection'))
      seen.push(message.text())
  })
})

test.afterEach(async ({ page }) => expect(errors.get(page)).toEqual([]))

async function read(page: Page, path: string) {
  await page.goto(`#/read/${path}`)
  const [book, chapter] = path.split('/')
  await expect(page.locator(`#v-${book}-${chapter}-1`)).toBeVisible()
}

async function open(page: Page, path: string) {
  await page.goto(`#/${path}`)
  await expect(page.locator('main h1').first()).toBeAttached()
}

const tools = (page: Page) => page.getByRole('button', { name: 'Chapter tools' }).click()

const actions = (page: Page) =>
  page.getByRole('region', { name: 'Actions for the selected passage' })

async function select(page: Page, id: string, verse: number, action?: string) {
  await page
    .locator(`#v-${id}`)
    .getByRole('button', { name: `Verse ${verse}`, exact: true })
    .click()
  if (!action) return
  const button = actions(page).getByRole('button', { name: action, exact: true })
  if (!(await button.isVisible()))
    await actions(page).getByRole('button', { name: 'More', exact: true }).click()
  await button.click()
}

const panel = (page: Page) => page.getByRole('dialog')

test('31 · opens a person’s profile, family and story', async ({ page }) => {
  await read(page, 'GEN/12')
  await page.locator('#v-GEN-12-1').getByRole('button', { name: 'Abram' }).click()
  await expect(panel(page).getByRole('region', { name: 'Family chart' })).toContainText('Terah')
  await expect(panel(page).getByText('Their story, in order')).toBeVisible()
  await panel(page)
    .getByRole('button', { name: /^Sarah/ })
    .click()
  await expect(panel(page).getByText(/Also called Sarai/)).toBeVisible()
})

test('32 · frames literary structure and returns to clean text', async ({ page }) => {
  await read(page, 'PSA/23')
  await tools(page)
  await panel(page).getByRole('switch', { name: 'Literary structure' }).click()
  await panel(page).getByRole('button', { name: 'Close' }).click()
  await page.getByRole('button', { name: 'The shepherd' }).click()
  await expect(page.getByText(/God is spoken about/)).toBeVisible()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Return to clean text' }).first().click()
  await expect(page.getByRole('button', { name: 'The shepherd' })).toHaveCount(0)
})

test('33 · shows and follows speakers, also while listening', async ({ page }) => {
  await page.addInitScript(() => void (speechSynthesis.speak = () => undefined))
  await read(page, 'JHN/3')
  await tools(page)
  await panel(page).getByRole('switch', { name: 'Show who is speaking' }).click()
  await panel(page).getByRole('button', { name: 'Close' }).click()
  const voices = page.getByRole('group', { name: 'Follow a speaker' }).first()
  await voices.getByRole('button', { name: 'Nicodemus' }).click()
  await expect(page.locator('#v-JHN-3-4')).toHaveClass(/bg-hl-yellow/)
  await select(page, 'JHN-3-3', 3, 'Listen')
  await expect(page.getByRole('region', { name: 'Narration' })).toContainText('Jesus')
})

test('34 · compares a quotation with its source', async ({ page }) => {
  await read(page, 'MAT/2')
  // The quoted words themselves are marked.
  await expect(page.locator('#v-MAT-2-15 span.decoration-1', { hasText: 'Egypt' })).toBeVisible()
  await page
    .locator('#v-MAT-2-15')
    .getByRole('button', { name: 'Quotation and cross-references for verse 15' })
    .click()
  await panel(page).getByRole('button', { name: 'Compare the quotation side by side' }).click()
  const earlier = panel(page).getByRole('region', { name: 'Earlier: Hosea 11:1' })
  await expect(earlier).toContainText('Egypt')
  const later = panel(page).getByRole('region', { name: 'Later: Matthew 2:15' })
  await expect(later).toContainText('Egypt')
  if (page.viewportSize()!.width >= 700) {
    const [left, right] = [await earlier.boundingBox(), await later.boundingBox()]
    expect(right!.x).toBeGreaterThan(left!.x + left!.width - 1)
  }
  await earlier.getByRole('button', { name: 'More context' }).click()
  await expect(earlier.locator('sup').first()).toBeVisible()
})

test('35 · lights up a word and charts it across the Bible', async ({ page }) => {
  await read(page, 'JHN/3')
  await select(page, 'JHN-3-16', 16)
  await page.locator('#v-JHN-3-16').getByText('world', { exact: true }).click()
  await panel(page).getByRole('button', { name: 'Light up “world” nearby' }).click()
  await expect(page.getByText('“world” and its forms are lit up')).toBeVisible()
  await open(page, 'words?w=mercy')
  await expect(page.getByText(/“mercy” appears in \d+ verses across \d+ books/)).toBeVisible()
  await page.getByRole('list', { name: 'Densest chapters' }).getByRole('button').first().click()
  await expect(
    page.getByRole('list', { name: 'Matching verses' }).getByRole('link').first(),
  ).toBeVisible()
})

test('36 · explains ancient measures', async ({ page }) => {
  await read(page, 'GEN/6')
  await page.locator('#v-GEN-6-15').getByRole('button', { name: '300 cubits' }).click()
  await expect(page.getByText('about 135 m')).toBeVisible()
  await page.getByText('US', { exact: true }).click()
  await expect(page.getByText(/about 443 ft/)).toBeVisible()
})

test('37 · holds several passages in tabs', async ({ page }) => {
  await read(page, 'JHN/3')
  await page.locator('#v-JHN-3-30').evaluate((node) => node.scrollIntoView({ block: 'start' }))
  await page.waitForTimeout(400)
  await tools(page)
  await panel(page).getByRole('button', { name: 'Open in a new tab' }).click()
  await page.getByRole('button', { name: /Choose another passage/ }).click()
  await panel(page).getByRole('button', { name: 'Psalms' }).click()
  await panel(page).getByRole('button', { name: 'Chapter 23', exact: true }).click()
  await panel(page).getByRole('button', { name: 'Read Psalm 23' }).click()

  const tabs = page.getByRole('navigation', { name: 'Open passages' })
  await tabs.getByRole('button', { name: 'John 3', exact: true }).click()
  await expect(page.locator('#v-JHN-3-30')).toBeInViewport()
  await tabs.getByRole('button', { name: 'Psalm 23', exact: true }).click()
  await tabs.getByRole('button', { name: 'Close Psalm 23' }).click()

  await tools(page)
  await panel(page).getByRole('button', { name: 'Recent passages' }).click()
  await panel(page).getByRole('button', { name: 'Reopen Psalm 23' }).click()
  await expect(page).toHaveURL(/read\/PSA\/23/)
})

test('38 · reads two unrelated passages at once', async ({ page }) => {
  await read(page, 'JHN/3')
  await tools(page)
  await panel(page).getByRole('button', { name: 'Open a second pane' }).click()
  const pane = page.getByRole('complementary', { name: 'Second passage' })
  await pane.getByLabel('Book in second pane').selectOption('GEN')
  await expect(pane.getByRole('heading', { name: 'Genesis 1' })).toBeVisible()
  await pane.getByRole('button', { name: 'Search in second pane' }).click()
  await pane.getByPlaceholder('Go to or search…').fill('Psalm 23')
  await pane.getByPlaceholder('Go to or search…').press('Enter')
  await expect(pane.getByRole('heading', { name: 'Psalm 23' })).toBeVisible()
  await expect(page).toHaveURL(/read\/JHN\/3/)
  await pane.getByRole('button', { name: 'Swap panes' }).click()
  await expect(page).toHaveURL(/read\/PSA\/23/)
  await expect(pane.getByRole('heading', { name: 'John 3' })).toBeVisible()
  await pane.getByRole('button', { name: 'Close second pane' }).click()
  await expect(pane).toHaveCount(0)
})

test('39 · saves and switches reading profiles', async ({ page }) => {
  await read(page, 'JHN/3')
  await page.getByRole('button', { name: 'Text and appearance' }).click()
  const theme = () => expect(page.locator('html'))
  await panel(page).getByRole('button', { name: 'Quiet morning' }).click()
  await theme().toHaveAttribute('data-theme', 'paper')
  await panel(page).getByPlaceholder('Save current as…').fill('Mine')
  await panel(page).getByRole('button', { name: 'Save', exact: true }).click()
  await panel(page).getByRole('button', { name: 'Deep desk study' }).click()
  await theme().toHaveAttribute('data-theme', 'light')
  await panel(page).getByRole('button', { name: 'Mine', exact: true }).click()
  await theme().toHaveAttribute('data-theme', 'paper')
})

test('40 · dictates a note', async ({ page }) => {
  await page.addInitScript(() => {
    // Headless browsers cannot hear, so stand in for the recogniser.
    Object.assign(window, {
      SpeechRecognition: class {
        onresult: ((event: unknown) => void) | null = null
        onend = null
        start() {
          const result = Object.assign([{ transcript: 'spoken reflection' }], { isFinal: true })
          setTimeout(() => this.onresult?.({ resultIndex: 0, results: [result] }), 50)
        }
        stop() {}
      },
    })
  })
  await read(page, 'JHN/3')
  await select(page, 'JHN-3-16', 16, 'Dictate')
  await expect(panel(page).getByRole('textbox', { name: /Your note/ })).toHaveValue(
    'spoken reflection',
  )
  await panel(page).getByRole('button', { name: 'Pause dictation' }).click()
  await expect(panel(page).getByRole('button', { name: 'Resume dictation' })).toBeVisible()
  await panel(page).getByRole('button', { name: 'Save note' }).click()
  await expect(page.getByRole('button', { name: 'Your note on verse 16' })).toBeVisible()
})

test('41 · plays a background soundscape with a stop timer', async ({ page }) => {
  await read(page, 'JHN/3')
  await tools(page)
  await panel(page).getByRole('button', { name: 'Background sound' }).click()
  await panel(page).getByText('Soft rain').click()
  await panel(page).getByText('5 min', { exact: true }).click()
  await expect(panel(page).getByRole('radio', { name: '5 min', exact: true })).toBeChecked()
  await panel(page).getByRole('button', { name: 'Stop background sound' }).click()
  await expect(panel(page).getByRole('button', { name: 'Stop background sound' })).toHaveCount(0)
})

test('42 and 54 · guides the pace and offers a pause', async ({ page }) => {
  await read(page, 'JHN/3')
  await tools(page)
  await panel(page).getByRole('button', { name: 'Reading guide' }).click()
  await page.getByRole('button', { name: 'Start auto-scroll' }).click()
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(20)
  await page.getByRole('button', { name: 'Pause scrolling' }).click()
  await expect(page.getByRole('button', { name: 'Start auto-scroll' })).toBeVisible()
  await page.getByRole('button', { name: 'Turn off reading guide' }).click()

  await tools(page)
  await panel(page).getByRole('button', { name: 'Pause before reading' }).click()
  const pause = page.getByRole('dialog', { name: 'A pause before reading' })
  await pause.getByRole('button', { name: 'One breath' }).click()
  await pause.getByRole('button', { name: 'Go to the text' }).click()
  await expect(pause).toHaveCount(0)
})

test('43 · builds a lesson and previews the handout', async ({ page }) => {
  await open(page, 'lessons')
  await page.getByPlaceholder('Title of a new lesson or study').fill('Abiding')
  await page.getByRole('button', { name: 'Create' }).click()
  await page.getByPlaceholder(/Add a passage/).fill('John 15:1-5')
  await page.getByRole('button', { name: 'Add passage' }).click()
  await page.getByRole('button', { name: 'Add heading' }).click()
  const outline = page.getByRole('list', { name: 'Outline' })
  await outline.getByRole('textbox', { name: 'Heading' }).fill('The vine')
  await outline.getByRole('button', { name: 'Move Heading up' }).click()
  await page.getByRole('button', { name: 'Add question' }).click()
  await outline
    .getByRole('textbox', { name: 'Discussion question' })
    .fill('What does remaining look like?')
  await page.getByText('Handout preview').click()
  const preview = page.getByRole('region', { name: 'Print preview' })
  await expect(preview).toContainText('The vine')
  await expect(preview).toContainText('I am the true vine')
  await expect(preview).toContainText('What does remaining look like?')
})

test('44 · presents verses without private notes', async ({ page }) => {
  await read(page, 'JHN/3')
  await select(page, 'JHN-3-16', 16, 'Note')
  await panel(page)
    .getByRole('textbox', { name: /Your note/ })
    .fill('for my eyes only')
  await panel(page).getByRole('button', { name: 'Save note' }).click()

  await page.goto('#/present?ref=JHN.3.16-17')
  await expect(page.getByText(/For God so loved/)).toBeVisible()
  await expect(page.getByText('for my eyes only')).toHaveCount(0)
  await expect(page.getByRole('navigation', { name: 'Main' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Next slide' }).click()
  await expect(page.getByText('2 of 2')).toBeVisible()
  await page.keyboard.press('ArrowLeft')
  await expect(page.getByText('1 of 2')).toBeVisible()
  await page.getByRole('button', { name: 'Queued passages' }).click()
  await page.getByPlaceholder('Queue a passage').fill('Psalm 23:1')
  await page.getByRole('button', { name: 'Add', exact: true }).click()
  await expect(page.getByText('of 3')).toBeVisible()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Leave presentation' }).click()
  await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible()
})

test('45 · diagrams a passage and keeps it', async ({ page }) => {
  await open(page, 'diagram?ref=JHN.3.16')
  const phrases = page.getByRole('list', { name: 'Phrases' }).getByRole('button')
  await phrases.nth(1).click()
  await page.getByRole('button', { name: 'Indent', exact: true }).click()
  await page.getByLabel('Relationship to what comes before').selectOption('So that')
  await page.getByRole('button', { name: 'Save diagram' }).click()
  await page.waitForTimeout(300)
  await page.reload()
  await expect(phrases.nth(1)).toContainText('So that')
  await expect(phrases.nth(1)).toContainText('indent level 1')
  await read(page, 'JHN/3')
  await page.getByRole('link', { name: 'Your diagram of verse 16' }).click()
  await expect(phrases.nth(1)).toContainText('So that')
})

test('46 · checks understanding against the text', async ({ page }) => {
  await read(page, 'JHN/3')
  await page.getByRole('button', { name: 'Check your understanding' }).first().click()
  const review = page.getByRole('region', { name: 'Check your understanding' })
  const first = review.getByRole('group').first()
  await first.getByRole('button').first().click()
  await expect(first.getByRole('button', { name: /See verse \d+/ })).toBeVisible()
})

test('47 · walks a newcomer pathway and lets them leave it', async ({ page }) => {
  await open(page, 'start')
  await page
    .getByRole('region', { name: 'Meet Jesus' })
    .getByRole('link', { name: 'Begin' })
    .click()
  const signpost = page.getByRole('complementary', { name: 'Pathway' })
  await expect(signpost).toContainText('step 1 of 8')
  await expect(signpost).toContainText('About Mark')
  await signpost.getByRole('button', { name: 'Done, next step' }).click()
  await expect(signpost).toContainText('step 2 of 8')
  await signpost.getByRole('button', { name: 'Explore on my own' }).click()
  await expect(signpost).toHaveCount(0)
  await open(page, 'start')
  await expect(page.getByText('8 steps, 1 read')).toBeVisible()
})

test('48 · reads together as a household', async ({ page }) => {
  await open(page, 'family?ref=LUK.15')
  await expect(page.getByRole('region', { name: 'For younger listeners' })).toContainText(
    'lost sheep',
  )
  await expect(page.getByRole('list', { name: 'Reading turns' })).toContainText('Reader 2')
  await page.getByRole('button', { name: 'Show a question' }).click()
  await expect(
    page.getByRole('region', { name: 'Talk about it' }).getByRole('status'),
  ).toBeVisible()
})

test('49 · keeps a prayer with its verse and a later milestone', async ({ page }) => {
  await open(page, 'prayer')
  await page.getByPlaceholder('Write what is on your heart').fill('For Sam’s recovery')
  await page.getByPlaceholder('e.g. Psalm 34:18').fill('Psalm 34:18')
  await page.getByRole('button', { name: 'Attach', exact: true }).click()
  await page.getByRole('button', { name: 'Keep this entry' }).click()
  const entry = page.getByRole('article')
  await expect(entry).toContainText('brokenhearted')
  await entry.getByText('Add a follow-up').click()
  await entry.getByPlaceholder('How did it unfold?').fill('He is home')
  await entry.getByRole('checkbox').check()
  await entry.getByRole('button', { name: 'Add', exact: true }).click()
  await expect(entry).toContainText('Milestone')
  await open(page, 'library?tab=notes')
  await expect(page.getByText('For Sam’s recovery')).toHaveCount(0)
})

test('50 · schedules, pauses and follows a reminder', async ({ page }) => {
  await open(page, 'plans')
  await page.getByRole('button', { name: 'Start The Gospel of John' }).click()
  await open(page, 'settings')
  const reminders = page.getByRole('region', { name: 'Gentle reminders' })
  await reminders.getByRole('button', { name: 'Mon' }).click()
  const download = page.waitForEvent('download')
  await reminders.getByRole('button', { name: 'Add to my calendar' }).click()
  const file = await readFile((await (await download).path())!, 'utf8')
  expect(file).toContain('#/today')
  await reminders.getByRole('button', { name: '7 days' }).click()
  await expect(reminders).toContainText('Paused until')
  await page.goto('#/today')
  await expect(page).toHaveURL(/read\/JHN\/1/)
})

test('51 · offers seasonal passages and a personal date', async ({ page }) => {
  await open(page, 'seasons')
  await expect(page.getByRole('region', { name: 'All seasons' })).toContainText('Advent')
  const today = await page.evaluate(() => {
    const now = new Date()
    const pad = (value: number) => String(value).padStart(2, '0')
    return `2000-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
  })
  await page.getByLabel('What is it?').fill('Remembering Dad')
  await page.getByLabel('Date', { exact: true }).fill(today)
  await page.getByLabel('Passage').fill('John 11:25')
  await page.getByRole('button', { name: 'Add date' }).click()
  await read(page, 'JHN/3')
  await expect(page.getByText('Today: Remembering Dad. Your passage is John 11:25.')).toBeVisible()
})

test('52 · maps where the visitor has been', async ({ page }) => {
  await read(page, 'JHN/3')
  await page.waitForTimeout(8500)
  await open(page, 'coverage')
  await expect(page.getByText('You have spent time in 1 of the 66 books')).toBeVisible()
  await page.getByRole('button', { name: 'Take me somewhere new' }).click()
  await expect(page).toHaveURL(/read\//)
})

test('53 and 58 · restores an old note, resurfaces it and exports', async ({ page }) => {
  const createdAt = Date.now() - 400 * 86_400_000
  const backup = {
    app: 'bible',
    records: [
      {
        id: 'old',
        kind: 'note',
        book: 'JHN',
        chapter: 3,
        from: 16,
        to: 16,
        text: 'What I saw last year',
        history: [],
        createdAt,
        updatedAt: createdAt,
      },
    ],
  }
  await open(page, 'settings')
  // Restoring asks first; the visitor says yes.
  page.once('dialog', (dialog) => dialog.accept())
  await page.getByLabel('Restore a backup').setInputFiles({
    name: 'backup.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(backup)),
  })
  await expect(page.getByText('Merged 1 item')).toBeVisible()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Readable copy' }).click()
  expect(await readFile((await (await download).path())!, 'utf8')).toContain('What I saw last year')

  await read(page, 'JHN/3')
  await page.getByRole('button', { name: 'Show me' }).click()
  await expect(panel(page)).toContainText('What I saw last year')
  await panel(page).getByPlaceholder('What do you see today?').fill('Something new')
  await panel(page).getByRole('button', { name: 'Save today’s note' }).click()
  await panel(page).getByRole('button', { name: 'Hide past reflections' }).click()
  await page.waitForTimeout(300)
  await page.reload()
  await expect(page.locator('#v-JHN-3-16')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Show me' })).toHaveCount(0)
})

test('55 · shares a collection as a link someone else can copy', async ({
  page,
  context,
  browser,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await open(page, 'library?tab=bookmarks')
  await page.getByPlaceholder(/New collection/).fill('Hope')
  await page.getByRole('button', { name: 'Create' }).click()
  await read(page, 'ROM/8')
  await select(page, 'ROM-8-28', 28, 'Bookmark')
  await open(page, 'library?tab=bookmarks')
  await page.getByLabel('Collection for Romans 8:28').selectOption({ label: 'Hope' })
  await page.getByText('Share this collection').click()
  await page.getByRole('button', { name: 'Copy share link' }).click()
  await expect(page.getByText(/Link copied/)).toBeVisible()
  const link = await page.evaluate(() => navigator.clipboard.readText())

  const friend = await (await browser.newContext()).newPage()
  await friend.goto(link)
  await expect(friend.getByRole('heading', { name: 'Hope' })).toBeVisible()
  await friend.getByRole('switch', { name: 'Also start it as a reading plan' }).click()
  await friend.getByRole('button', { name: 'Add my own copy' }).click()
  await expect(friend.getByRole('article', { name: 'Hope' })).toContainText('Romans 8:28')
  await friend.context().close()
})

test('57 and 59 · asks a group, keeps an answer and controls sharing', async ({ page }) => {
  await open(page, 'groups')
  await page.getByLabel('Your name in groups').fill('Ada')
  await page.getByLabel('Group name').fill('Tuesday table')
  await page.getByRole('button', { name: 'Create group' }).click()
  await expect(
    page.getByRole('switch', { name: 'Show my checkmarks to the group' }),
  ).not.toBeChecked()

  await read(page, 'JHN/3')
  await select(page, 'JHN-3-16', 16, 'Ask group')
  await panel(page)
    .getByRole('textbox', { name: /Ask about/ })
    .fill('Why “world”?')
  await panel(page).getByRole('button', { name: 'Ask the group' }).click()
  await panel(page).getByPlaceholder('Offer an answer').fill('It reaches everyone')
  await panel(page).getByRole('button', { name: 'Answer', exact: true }).click()
  await panel(page).getByRole('button', { name: 'Save to my notes' }).click()
  await panel(page).getByRole('button', { name: 'Close' }).click()

  await open(page, 'library?tab=notes')
  await expect(page.getByText(/It reaches everyone/)).toBeVisible()
  await page.getByRole('button', { name: 'Edit' }).click()
  // Sharing with a group asks first; the visitor says yes.
  page.once('dialog', (dialog) => dialog.accept())
  await panel(page).getByLabel('Who can see this').selectOption({ label: 'Group: Tuesday table' })
  await panel(page).getByRole('button', { name: 'Close' }).click()

  await open(page, 'groups')
  await page.getByRole('link', { name: /Tuesday table/ }).click()
  const shared = page.getByRole('region', { name: 'Shared by members' })
  await expect(shared).toContainText('It reaches everyone')

  await open(page, 'settings')
  await page.getByRole('button', { name: /^Make private: Note on John 3:16/ }).click()
  await open(page, 'groups')
  await page.getByRole('link', { name: /Tuesday table/ }).click()
  await expect(page.getByRole('region', { name: 'Verse questions' })).toBeVisible()
  await expect(shared).toHaveCount(0)
})

test('reaches every section from the menu', async ({ page }) => {
  await read(page, 'JHN/3')
  await page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: 'More' }).click()
  await panel(page).getByRole('link', { name: 'Where I’ve been' }).click()
  await expect(page).toHaveURL(/coverage/)
  await expect(panel(page)).toHaveCount(0)
})

test('keeps floating controls clear of the narration bar', async ({ page }) => {
  await page.addInitScript(() => void (speechSynthesis.speak = () => undefined))
  await read(page, 'JHN/3')
  await tools(page)
  await panel(page).getByRole('button', { name: 'Listen to this chapter' }).click()
  await tools(page)
  await panel(page).getByRole('button', { name: 'Reading guide' }).click()
  const guide = page.getByRole('region', { name: 'Reading guide' })
  const player = page.getByRole('region', { name: 'Narration' })
  await expect
    .poll(async () => {
      const [upper, lower] = [await guide.boundingBox(), await player.boundingBox()]
      return upper!.y + upper!.height - lower!.y
    })
    .toBeLessThanOrEqual(0)
  await player.getByRole('button', { name: 'Stop narration' }).click()
})

test('prints a long handout on exactly the pages previewed, losing nothing', async ({ page }) => {
  await open(page, 'lessons')
  await page.getByPlaceholder('Title of a new lesson or study').fill('Life in the Spirit')
  await page.getByRole('button', { name: 'Create' }).click()
  await page.getByPlaceholder(/Add a passage/).fill('Romans 8:1-39')
  await page.getByRole('button', { name: 'Add passage' }).click()
  await page.getByRole('button', { name: 'Add talking point' }).click()
  await page
    .getByRole('list', { name: 'Outline' })
    .getByRole('textbox', { name: 'Talking point' })
    .fill(`${'Nothing can separate us. '.repeat(300)}The very end.`)
  await page.getByText('Handout preview').click()

  const preview = page.getByRole('region', { name: 'Print preview' })
  await expect(preview).toContainText('The very end.')
  await expect(preview).toContainText('separate us from the love of God')
  // No page holds more than fits inside its margins.
  const overflowing = () =>
    preview
      .locator('.print-page')
      .evaluateAll(
        (pages) => pages.filter((sheet) => sheet.scrollHeight > sheet.clientHeight + 1).length,
      )
  await expect.poll(overflowing).toBe(0)

  const shown = Number((await preview.getByText(/^Page 1 of/).innerText()).split(' of ')[1])
  const pdf = await page.pdf({ preferCSSPageSize: true })
  expect(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)).toHaveLength(shown)
})
