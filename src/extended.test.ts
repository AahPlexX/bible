import { describe, expect, it } from 'vitest'
import { decodeBundle, encodeBundle } from './features/bundles/bundle'
import { buildQuestions } from './features/checkin/questions'
import { indentLine, initialLines, joinWithPrevious, splitLine } from './features/diagram/lines'
import { compareWords } from './features/echoes/diff'
import { quotedSpan } from './features/echoes/quoted'
import { splitTurns } from './features/family/turns'
import { moveBlock } from './features/lessons/blocks'
import { readMessage } from './features/live/session'
import { explain, findMeasures, parseNumber } from './features/measures/measures'
import { memoriesIn, MEMORY_AGE } from './features/memories/memories'
import { familyRows } from './features/people/family'
import { planCopies, sharedId } from './features/privacy/publish'
import { calendarFile, isDue } from './features/reminders/schedule'
import { todaysDestination } from './features/reminders/TodayRedirect'
import { wordPattern } from './features/search/match'
import { findRefrains } from './features/structure/analyse'
import { groupChannel } from './features/sync/channel'
import { distribute } from './features/words/distribute'
import { adventStart, easter, seasonOn } from './content/seasons'
import { STRUCTURES } from './content/structures'
import { PATHWAYS } from './content/pathways'
import { decodeRef } from './bible/reference'
import { selectRecords } from './features/archive/export'
import { mergeSaved } from './state/library'
import type { LibraryRecord, Records } from './state/records'

const byId = (...records: LibraryRecord[]): Records =>
  Object.fromEntries(records.map((record) => [record.id, record]))

const note = (id: string, extra: object = {}): LibraryRecord => ({
  id,
  kind: 'note',
  book: 'JHN',
  chapter: 3,
  from: 16,
  to: 17,
  updatedAt: 1,
  text: 'private thought',
  history: [],
  ...extra,
})

describe('saving from more than one browser tab', () => {
  const saved = (...records: LibraryRecord[]) =>
    JSON.stringify({ state: { records: byId(...records) }, version: 0 })

  it('keeps what a tab that is behind has never seen', () => {
    const result = mergeSaved(saved(note('a'), note('b')), saved(note('c')))
    expect(Object.keys(JSON.parse(result).state.records).sort()).toEqual(['a', 'b', 'c'])
  })

  it('does not undo a deletion or bring back an older edit', () => {
    const deleted = note('a', { updatedAt: 2, deleted: true, history: [1] })
    const result = JSON.parse(mergeSaved(saved(deleted), saved(note('a'))))
    expect(result.state.records.a.deleted).toBe(true)
  })
})

describe('measures', () => {
  it('reads spelled and numeric quantities', () => {
    expect(parseNumber('three hundred')).toBe(300)
    expect(parseNumber('one hundred and twenty-five')).toBe(125)
    expect(parseNumber('12,000')).toBe(12000)
    expect(parseNumber('a half')).toBe(0.5)
  })

  it('finds units with their quantity and skips ordinary words', () => {
    const [length] = findMeasures('The ark is to be 300 cubits long')
    expect([length.quantity, explain(length, 'metric').value]).toEqual([300, 'about 135 m'])
    expect(explain(length, 'us').value).toContain('ft')
    expect(findMeasures('he took a bath and burned the logs')).toHaveLength(0)
    expect(findMeasures('one bath of oil')).toHaveLength(1)
    expect(
      findMeasures('about the sixth hour').map((found) => explain(found, 'metric').value),
    ).toEqual(['about noon'])
  })

  it('explains money by days of work', () => {
    const [found] = findMeasures('ten thousand talents')
    expect(explain(found, 'metric').comparison).toContain('years of a labourer’s work')
  })
})

describe('study tools', () => {
  it('marks the words two passages share', () => {
    const [first, second] = compareWords(
      'out of Egypt I called My son',
      'Out of Egypt I called My Son.',
    )
    expect(first.every((word) => word.shared)).toBe(true)
    expect(second.filter((word) => word.shared)).toHaveLength(7)
  })

  it('finds the quoted words, preferring a quotation inside speech', () => {
    const cut = (text: string) => text.slice(...quotedSpan(text)!)
    expect(cut('He said, “It is written: ‘Man shall not live on bread alone.’”')).toBe(
      'Man shall not live on bread alone.',
    )
    expect(cut('through the prophet: “Out of Egypt I called My Son.”')).toBe(
      'Out of Egypt I called My Son.',
    )
    expect(cut('and make straight paths.’”')).toBeTruthy()
    expect(quotedSpan('No quotation here.')).toBeUndefined()
  })

  it('matches the forms of a word without swallowing others', () => {
    const matches = 'love loved loving loves lovely glove'.match(wordPattern('love')!)
    expect(matches).toEqual(['love', 'loved', 'loving', 'loves'])
  })

  it('finds refrains and clusters', () => {
    const verses = [{ t: 'His mercy endures for ever.' }, { t: 'Yes, his mercy endures for ever.' }]
    expect(findRefrains(verses)[0].verses).toEqual([1, 2])
    expect(distribute(['PSA.1.1', 'PSA.1.2', 'GEN.1.1']).densest[0]).toMatchObject({
      book: 'PSA',
      count: 2,
    })
  })

  it('only cites verses that exist in hand-written content', () => {
    expect(Object.keys(STRUCTURES).filter((key) => !decodeRef(key))).toEqual([])
    expect(PATHWAYS.flatMap((path) => path.steps).filter((step) => !decodeRef(step.ref))).toEqual(
      [],
    )
  })

  it('charts generations around a person', () => {
    const person = (name: string, extra: object = {}) => ({ name, chunk: 0, ...extra })
    const people = {
      a: person('Terah', { children: ['b'] }),
      b: person('Abraham', { father: 'a', partners: ['c'], children: ['d'] }),
      c: person('Sarah'),
      d: person('Isaac', { father: 'b' }),
    }
    expect(familyRows('b', people).map((row) => row.ids)).toEqual([['a'], ['b', 'c'], ['d']])
  })

  it('asks the same questions each visit, each pointing at a verse', () => {
    const verse = (h?: string) => ({
      t: 'A line of speech long enough to be quoted back to someone.',
      h,
    })
    const facts = {
      book: 'JHN',
      chapter: 1,
      text: [
        [verse('First'), verse('Second')],
        [verse('Other one'), verse('Other two')],
      ],
      speakers: { '1:1': ['Jesus'] },
      people: { '1:2': ['Andrew'], '2:1': ['Peter'], '2:2': ['James'] },
      places: [],
    }
    const questions = buildQuestions(facts)
    expect(questions.length).toBeGreaterThan(1)
    expect(buildQuestions(facts)).toEqual(questions)
    for (const question of questions) expect(question.options[question.answer]).toBeDefined()

    const themed = buildQuestions({
      ...facts,
      text: [[{ t: 'So that you may believe and have life.' }]],
    })
    const theme = themed.find((question) => question.prompt.includes('themes'))!
    expect([theme.options[theme.answer], theme.verse]).toEqual([
      expect.stringMatching(/life|belief/),
      1,
    ])
  })
})

describe('teaching and household', () => {
  it('splits, joins and indents phrases', () => {
    const lines = initialLines('For God so loved the world, that he gave his Son.')
    expect(lines).toHaveLength(2)
    const split = splitLine(lines, 0, 3)
    expect(split.map((line) => line.text).slice(0, 2)).toEqual(['For God so', 'loved the world,'])
    expect(joinWithPrevious(split, 1)).toEqual(lines)
    expect(indentLine(lines, 0, -1)[0].indent).toBe(0)
  })

  it('moves a heading together with its section', () => {
    const block = (id: string, type: 'heading' | 'point') => ({ id, type, text: id })
    const outline = [block('A', 'heading'), block('a', 'point'), block('B', 'heading')]
    expect(moveBlock(outline, 0, 1).map((item) => item.id)).toEqual(['B', 'A', 'a'])
  })

  it('shares reading turns evenly', () => {
    const verses = Array.from({ length: 6 }, () => ({ t: 'one two three four five' }))
    const turns = splitTurns(verses, ['Ann', 'Ben'], 10)
    expect(turns.map((turn) => [turn.reader, turn.verses.length])).toEqual([
      ['Ann', 2],
      ['Ben', 2],
      ['Ann', 2],
    ])
  })
})

describe('calendar and reminders', () => {
  it('computes movable feasts', () => {
    expect([easter(2025), easter(2026), easter(2027)].map((date) => date.toDateString())).toEqual([
      new Date(2025, 3, 20).toDateString(),
      new Date(2026, 3, 5).toDateString(),
      new Date(2027, 2, 28).toDateString(),
    ])
    expect(adventStart(2025).toDateString()).toBe(new Date(2025, 10, 30).toDateString())
    expect(seasonOn(new Date(2026, 3, 5))?.id).toBe('easter')
  })

  const cadence = { days: [1], time: '07:00', pausedUntil: '' }

  it('is due only on chosen days, after the time and outside a pause', () => {
    const monday = new Date(2026, 0, 5, 8)
    expect(isDue(cadence, monday)).toBe(true)
    expect(isDue(cadence, new Date(2026, 0, 5, 6))).toBe(false)
    expect(isDue(cadence, new Date(2026, 0, 6, 8))).toBe(false)
    expect(isDue({ ...cadence, pausedUntil: '2026-01-05' }, monday)).toBe(false)
  })

  it('writes a repeating calendar entry that resumes after a pause', () => {
    const file = calendarFile(
      { ...cadence, pausedUntil: '2026-01-07' },
      'https://example.test/#/today',
      new Date(2026, 0, 1),
    )
    expect(file).toContain('RRULE:FREQ=WEEKLY;BYDAY=MO')
    expect(file).toContain('DTSTART:20260112T070000')
  })

  it('opens the next plan portion, then a bookmark, then the last place', () => {
    const plan: LibraryRecord = {
      id: 'plan:john',
      kind: 'plan',
      planId: 'john',
      startDate: '2026-01-01',
      daysPerWeek: 7,
      updatedAt: 1,
    }
    const done: LibraryRecord = { id: 'd', kind: 'planDone', planId: 'john', day: 0, updatedAt: 1 }
    expect(todaysDestination(byId(plan, done), 'x')).toBe('/read/JHN/2')
    expect(todaysDestination({}, 'x')).toBe('/read/JHN/1')
  })
})

describe('privacy and sharing', () => {
  it('copies only items the visitor shared, and withdraws them again', () => {
    expect(planCopies(byId(note('n')), 'Ada').save).toEqual([])

    const shared = note('n', { visibility: { to: 'group', groupId: 'group:1' } })
    const [copy] = planCopies(byId(shared), 'Ada').save
    expect(copy).toMatchObject({ id: sharedId('group:1', 'n'), ref: 'JHN.3.16-17' })

    const existing = { ...copy, updatedAt: 2 } as LibraryRecord
    expect(planCopies(byId(shared, existing), 'Ada')).toEqual({ save: [], remove: [] })
    expect(planCopies(byId(note('n'), existing), 'Ada').remove).toEqual([existing.id])
  })

  it('never sends the private original, and can hold checkmarks back', () => {
    const channel = groupChannel('group:1', (record) => record.kind === 'groupProgress')
    expect(channel.outgoing(note('n', { visibility: { to: 'group', groupId: 'group:1' } }))).toBe(
      false,
    )
    expect(
      channel.outgoing({
        id: 'p',
        kind: 'groupProgress',
        groupId: 'group:1',
        author: 'a',
        day: 0,
        updatedAt: 1,
      }),
    ).toBe(false)
  })

  it('round-trips a study bundle through a link and rejects junk', async () => {
    const bundle = { name: 'Hope', intro: 'Start here', items: [{ ref: 'ROM.8.28' }], perDay: 1 }
    expect(await decodeBundle(await encodeBundle(bundle))).toEqual(bundle)
    expect(await decodeBundle('not-a-bundle')).toBeUndefined()
    expect(await decodeBundle('')).toBeUndefined()
  })

  it('ignores malformed live updates', () => {
    expect(readMessage('nonsense')).toBeUndefined()
    expect(readMessage(JSON.stringify({ position: 'JHN.3.16', spotlight: 'bad' }))).toMatchObject({
      position: { book: 'JHN', chapter: 3, verse: 16 },
      spotlight: null,
    })
  })

  it('exports only the chosen categories', () => {
    const prayer: LibraryRecord = {
      id: 'p',
      kind: 'prayer',
      category: 'prayer',
      text: 'x',
      refs: [],
      followUps: [],
      updatedAt: 1,
    }
    expect(selectRecords(byId(note('n'), prayer), ['prayers'])).toEqual([prayer])
  })

  it('resurfaces only what is old enough', () => {
    const records = byId(note('old', { createdAt: 0 }), note('new', { createdAt: MEMORY_AGE }))
    expect(memoriesIn(records, 'JHN', 3, MEMORY_AGE).map((item) => item.id)).toEqual(['old'])
  })
})
