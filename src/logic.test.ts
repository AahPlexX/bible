import { describe, expect, it } from 'vitest'
import { BOOKS } from './bible/books'
import { adjacentChapter, decodeRef, encodeRef, formatRef, parseReference } from './bible/reference'
import { OVERVIEWS } from './content/overviews'
import { PLANS, spread } from './content/plans'
import { BOOK_YEARS } from './content/timeline'
import { TOPICS } from './content/topics'
import { decodeInvite, encodeInvite } from './features/groups/invite'
import { hiddenWords } from './features/memorize/recall'
import { review } from './features/memorize/schedule'
import { dateOfReading, rescheduledStart } from './features/plans/schedule'
import { chunkText, groupVerses, paginate } from './features/print/paginate'
import { findTerms, segmentText } from './features/reader/segments'
import { parseQuery, score } from './features/search/match'
import { readBackup } from './features/sync/backup'
import { groupChannel } from './features/sync/channel'
import { mergeRecords } from './state/merge'
import type { RecordOf, Records } from './state/records'

describe('references', () => {
  it.each([
    ['jn 3:16', 'JHN.3.16'],
    ['John 3 16-18', 'JHN.3.16-18'],
    ['1 cor 13', '1CO.13'],
    ['I John 4:8', '1JN.4.8'],
    ['psalm 23', 'PSA.23'],
    ['jude 4', 'JUD.1.4'],
    ['Song of Songs 2', 'SNG.2'],
  ])('reads %s', (input, expected) => {
    expect(encodeRef(parseReference(input)!)).toBe(expected)
  })

  it('rejects words and out-of-range chapters', () => {
    expect(parseReference('love')).toBeUndefined()
    expect(parseReference('john 30')).toBeUndefined()
    expect(decodeRef('XXX.1')).toBeUndefined()
  })

  it('formats and steps across book boundaries', () => {
    expect(formatRef({ book: 'JUD', chapter: 1, verse: 4 })).toBe('Jude 4')
    expect(adjacentChapter({ book: 'MAL', chapter: 4 }, 1)).toEqual({ book: 'MAT', chapter: 1 })
    expect(adjacentChapter({ book: 'GEN', chapter: 1 }, -1)).toBeUndefined()
  })
})

describe('content', () => {
  const allRefs = [
    ...TOPICS.flatMap((topic) => topic.subtopics.flatMap((subtopic) => subtopic.refs)),
    ...PLANS.flatMap((plan) => plan.days.flat()),
  ]

  it('only cites passages that exist', () => {
    expect(allRefs.filter((ref) => !decodeRef(ref))).toEqual([])
  })

  it('covers every book', () => {
    for (const book of BOOKS) {
      expect(OVERVIEWS[book.id], book.id).toBeDefined()
      expect(BOOK_YEARS[book.id], book.id).toBeDefined()
    }
  })

  it('spreads readings without losing any', () => {
    expect(spread(['a', 'b', 'c', 'd', 'e'], 2).flat()).toEqual(['a', 'b', 'c', 'd', 'e'])
    expect(PLANS.every((plan) => plan.days.every((day) => day.length > 0))).toBe(true)
  })
})

describe('text', () => {
  it('splits overlapping marks', () => {
    const parts = segmentText('abcdef', [
      { start: 0, end: 4, data: 1 },
      { start: 2, end: 6, data: 2 },
    ])
    expect(parts.map((part) => [part.text, part.marks])).toEqual([
      ['ab', [1]],
      ['cd', [1, 2]],
      ['ef', [2]],
    ])
  })

  it('finds whole words only', () => {
    expect(findTerms('Zion and Zionward', ['Zion'])).toHaveLength(1)
  })

  it('ranks exact phrases above scattered words and matches while typing', () => {
    const query = parseQuery('quiet wat')!
    expect(score('beside quiet waters.', query)).toBe(2)
    expect(score('water that is quiet', query)).toBe(1)
    expect(score('still waters', query)).toBe(0)
  })
})

describe('schedules', () => {
  it('skips rest days', () => {
    // 2026-01-02 is a Friday.
    expect(dateOfReading('2026-01-02', 5, 1)).toBe('2026-01-05')
  })

  it('moves the next reading to today', () => {
    const start = rescheduledStart(3, 4, '2026-03-11')
    expect(dateOfReading(start, 3, 4)).toBe('2026-03-11')
  })

  const card: RecordOf<'memory'> = {
    id: 'm',
    updatedAt: 0,
    kind: 'memory',
    ref: 'JHN.3.16',
    translation: 'bsb',
    intervalDays: 0,
    ease: 2.5,
    due: 0,
    stage: 2,
  }

  it('returns hard verses sooner than easy ones', () => {
    expect(review(card, 'hard', 0).due).toBeLessThan(review(card, 'easy', 0).due)
    expect(review(card, 'again', 0)).toMatchObject({ due: 0, stage: 0 })
  })

  it('keeps words hidden as stages advance', () => {
    const half = hiddenWords(20, 2)
    const most = hiddenWords(20, 3)
    expect([...half].every((word) => most.has(word))).toBe(true)
    expect(hiddenWords(20, 4).size).toBe(20)
  })
})

describe('merging and sharing', () => {
  const note = (updatedAt: number, text: string, history: number[] = []): RecordOf<'note'> => ({
    id: 'n',
    kind: 'note',
    book: 'JHN',
    chapter: 3,
    from: 16,
    to: 16,
    updatedAt,
    text,
    history,
  })

  it('takes a later edit that followed on from ours', () => {
    const merged = mergeRecords({ n: note(1, 'first') }, [note(2, 'second', [1])])
    expect(Object.keys(merged)).toEqual(['n'])
  })

  it('keeps both notes when two devices edited separately', () => {
    const merged = mergeRecords({ n: note(3, 'mine') }, [note(2, 'theirs')])
    expect(Object.values(merged)).toHaveLength(2)
    // Receiving the same data again changes nothing.
    expect(mergeRecords(merged, [note(2, 'theirs')])).toEqual(merged)
  })

  it('lets a deletion win over an older copy', () => {
    const merged = mergeRecords({ n: note(1, 'x') }, [{ ...note(2, 'x', [1]), deleted: true }])
    expect(merged.n.deleted).toBe(true)
  })

  const comment: RecordOf<'comment'> = {
    id: 'n',
    kind: 'comment',
    groupId: 'group:1',
    day: 0,
    author: 'a',
    text: 'hi',
    updatedAt: 99,
  }

  it('never shares private notes or lets a peer overwrite one', () => {
    const channel = groupChannel('group:1')
    const local: Records = { n: note(1, 'private') }
    expect(channel.outgoing(note(1, 'private'))).toBe(false)
    expect(channel.incoming(comment, local)).toBe(false)
    expect(channel.incoming(comment, {})).toBe(true)
  })

  it('drops malformed imported data', () => {
    expect(readBackup('not json')).toEqual([])
    const file = { app: 'bible', records: [{ kind: 'evil' }, note(1, 'ok')] }
    expect(readBackup(JSON.stringify(file))).toHaveLength(1)
  })

  it('round-trips an invite and rejects a forged one', () => {
    const group: RecordOf<'group'> = {
      id: 'group:abc',
      kind: 'group',
      updatedAt: 1,
      name: 'Émile’s table',
      secret: 'S',
      planId: 'john',
      startDate: '2026-01-01',
    }
    expect(decodeInvite(encodeInvite(group))).toMatchObject({ name: group.name, id: group.id })
    expect(decodeInvite(encodeInvite({ ...group, id: 'settings' }))).toBeUndefined()
    expect(decodeInvite('%%%')).toBeUndefined()
  })
})

describe('printing', () => {
  it('moves a heading to the next page with what follows it', () => {
    expect(paginate([60, 30, 30], 100)).toEqual([[0, 1], [2]])
    expect(paginate([60, 30, 30], 100, [false, true, false])).toEqual([[0], [1, 2]])
    expect(paginate([500, 20], 100, [true])).toEqual([[0], [1]])
  })

  it('cuts long content without losing any of it', () => {
    const text = `${'word '.repeat(400).trim()}\n\nlast line`
    const pieces = chunkText(text, 100)
    expect(pieces.every((piece) => piece.length <= 100)).toBe(true)
    expect(pieces.join(' ').split(/\s+/)).toEqual(text.split(/\s+/))

    const verses: { number: number; p?: 1 }[] = Array.from({ length: 39 }, (_, number) => ({
      number,
    }))
    expect(groupVerses(verses).every((group) => group.length <= 6)).toBe(true)
    expect(groupVerses(verses).flat()).toEqual(verses)
  })
})
