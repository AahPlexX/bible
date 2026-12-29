import { beforeEach, describe, expect, it, vi } from 'vitest'
import { set } from 'idb-keyval'
import { copyBundleLink } from './features/bundles/bundle'
import { dateOfReading } from './features/plans/schedule'
import { planCopies, sharedId } from './features/privacy/publish'
import { groupChannel } from './features/sync/channel'
import { type Draft, useLibrary } from './state/library'
import { HISTORY_LIMIT } from './state/constants'
import { mergeRecords } from './state/merge'
import { recordSchema, type LibraryRecord, type Records } from './state/records'
import { getSettings } from './state/settings'

vi.mock('idb-keyval', () => ({
  get: vi.fn(async () => undefined),
  set: vi.fn(async () => undefined),
  del: vi.fn(async () => undefined),
}))

const byId = (...records: LibraryRecord[]): Records =>
  Object.fromEntries(records.map((record) => [record.id, record]))

const note = (overrides: Partial<LibraryRecord> = {}): LibraryRecord =>
  ({
    id: 'n',
    kind: 'note',
    book: 'JHN',
    chapter: 3,
    from: 16,
    to: 17,
    updatedAt: 1,
    text: 'private thought',
    history: [],
    ...overrides,
  }) as LibraryRecord

const prayer = (updatedAt: number, followUps: string[], history: number[] = []): LibraryRecord => ({
  id: 'p',
  kind: 'prayer',
  category: 'prayer',
  text: 'Lord, keep us',
  refs: [],
  followUps: followUps.map((text) => ({ at: updatedAt, text, milestone: false })),
  updatedAt,
  history,
})

describe('merging edits made on two devices', () => {
  it('keeps both follow-ups when two devices add one offline', () => {
    const merged = mergeRecords({ p: prayer(2, ['laptop'], [1]) }, [prayer(3, ['phone'], [1])])
    const texts = Object.values(merged).flatMap((record) =>
      record.kind === 'prayer' ? record.followUps.map((item) => item.text) : [],
    )
    expect(texts.sort()).toEqual(['laptop', 'phone'])
  })

  it('does not copy an edit that followed on from this version', () => {
    const merged = mergeRecords({ p: prayer(1, []) }, [prayer(2, ['x'], [1])])
    expect(Object.keys(merged)).toEqual(['p'])
  })

  it('keeps a visibility choice over an older edit made without it', () => {
    const laptop = note({ updatedAt: 6, visibilityAt: 6 })
    const phone = note({
      updatedAt: 7,
      text: 'private thought, typo fixed',
      visibility: { to: 'group', groupId: 'group:1' },
      visibilityAt: 5,
    })
    const merged = mergeRecords({ n: laptop }, [phone])
    expect(merged.n).toMatchObject({ visibility: undefined, text: 'private thought, typo fixed' })
    expect(merged['n~6']).toMatchObject({ visibility: undefined })
  })

  it('stores a record whose id is the name of an object prototype property', () => {
    const merged = mergeRecords({}, [note({ id: 'constructor' })])
    expect(Object.keys(merged)).toEqual(['constructor'])
  })
})

describe('reading schedules', () => {
  it('returns no date for a start that is not a calendar date, and does not loop', () => {
    expect(dateOfReading('soon', 7, 3)).toBe('')
    expect(dateOfReading('2026-13-01', 5, 0)).toBe('')
    expect(dateOfReading('', 7, 0)).toBe('')
  })

  it('counts every reading day from a valid start', () => {
    expect(dateOfReading('2026-01-05', 7, 2)).toBe('2026-01-07')
  })
})

describe('record limits', () => {
  const plan = (startDate: string) => ({
    id: 'plan:john',
    kind: 'plan',
    planId: 'john',
    startDate,
    daysPerWeek: 7,
    updatedAt: 1,
  })

  it('accepts only real calendar dates as plan and group start dates', () => {
    for (const startDate of ['soon', '', '2026-13-01', '2026-02-30', '2026-1-5'])
      expect(recordSchema.safeParse(plan(startDate)).success, startDate).toBe(false)
    expect(recordSchema.safeParse(plan('2026-02-28')).success).toBe(true)
  })

  it('replaces settings that reach the calendar file with safe values', () => {
    const parsed = recordSchema.parse({
      id: 'settings',
      kind: 'settings',
      updatedAt: 1,
      value: {
        reminderTime: '07:00\r\nSUMMARY:injected',
        reminderDays: [9],
        reminderPausedUntil: 'zzz',
        fontSize: 22,
      },
    })
    expect(parsed).toMatchObject({
      value: { reminderTime: '07:00', reminderDays: [], reminderPausedUntil: '', fontSize: 22 },
    })
  })

  it('checks settings already stored the same way, so older data cannot reach a calendar', () => {
    const stored = {
      id: 'settings',
      kind: 'settings',
      updatedAt: 1,
      value: { reminderTime: '07:00\r\nSUMMARY:injected', displayName: 'x'.repeat(201) },
    } as LibraryRecord
    useLibrary.setState({ records: { settings: stored } })
    expect(getSettings()).toMatchObject({ reminderTime: '07:00', displayName: '' })
  })

  it('brings a timestamp that runs far ahead back to a day from now', () => {
    const parsed = recordSchema.parse(note({ updatedAt: Number.MAX_SAFE_INTEGER }))
    expect(parsed.updatedAt).toBeLessThanOrEqual(Date.now() + 86_400_000)
  })

  it('caps history and refuses the reserved __proto__ id', () => {
    const full = Array.from({ length: HISTORY_LIMIT }, (_, index) => index)
    expect(recordSchema.safeParse(note({ history: full })).success).toBe(true)
    expect(recordSchema.safeParse(note({ history: [...full, 0] })).success).toBe(false)
    expect(recordSchema.safeParse(note({ id: '__proto__' })).success).toBe(false)
  })
})

describe('group members', () => {
  const comment = (author: string): LibraryRecord => ({
    id: 'c1',
    kind: 'comment',
    groupId: 'group:1',
    day: 0,
    author,
    text: 'hi',
    updatedAt: 1,
  })

  it('lets a member change only the records they wrote', () => {
    const channel = groupChannel('group:1')
    const local = { c1: comment('Ada') }
    expect(channel.incoming({ ...comment('Mallory'), deleted: true, updatedAt: 9 }, local)).toBe(
      false,
    )
    expect(channel.incoming({ ...comment('Ada'), deleted: true, updatedAt: 9 }, local)).toBe(true)
  })
})

describe('sharing with groups', () => {
  const group = { to: 'group' as const, groupId: 'group:1' }
  const copyOf = (text: string, author = 'Ada'): LibraryRecord => ({
    id: sharedId('group:1', 'n'),
    kind: 'shared',
    groupId: 'group:1',
    author,
    ref: 'JHN.3.16-17',
    text,
    updatedAt: 2,
  })

  it('publishes nothing to a group this device has left, and withdraws its copy', () => {
    const copy = copyOf('private thought')
    expect(planCopies(byId(note({ visibility: group })), 'Ada', () => false)).toEqual({
      save: [],
      remove: [],
    })
    expect(planCopies(byId(note({ visibility: group }), copy), 'Ada', () => false).remove).toEqual([
      copy.id,
    ])
  })

  it('keeps the author who first shared an item when its text changes', () => {
    const item = note({ visibility: group, text: 'changed' })
    const { save } = planCopies(byId(item, copyOf('first')), 'Bo')
    expect(save).toMatchObject([{ author: 'Ada', text: 'changed' }])
  })

  it('does not share a collection too long for the receiving limit', () => {
    const collection: LibraryRecord = {
      id: 'col',
      kind: 'collection',
      name: 'Psalms',
      visibility: group,
      updatedAt: 1,
    }
    const bookmarks = Array.from({ length: 2000 }, (_, order): LibraryRecord => ({
      id: `b${order}`,
      kind: 'bookmark',
      ref: 'PSA.119.105',
      collectionId: 'col',
      order,
      updatedAt: 1,
    }))
    expect(planCopies(byId(collection, ...bookmarks), 'Ada').save).toEqual([])
  })
})

describe('study links', () => {
  it('refuses a pack the recipient would reject, with a message rather than an error', async () => {
    const tooMany = Array.from({ length: 301 }, () => ({ ref: 'JHN.3.16' }))
    await expect(copyBundleLink({ name: 'Many', intro: '', items: tooMany })).resolves.toMatch(
      /cannot be shared/,
    )
    const longNote = [{ ref: 'JHN.3.16', note: 'x'.repeat(5001) }]
    await expect(copyBundleLink({ name: 'Long', intro: '', items: longNote })).resolves.toMatch(
      /cannot be shared/,
    )
  })
})

describe('library writes', () => {
  beforeEach(() => vi.mocked(set).mockClear())

  it('writes a bulk change once', () => {
    const drafts = [1, 2, 3].map((order): Draft => ({
      id: `bm${order}`,
      kind: 'bookmark',
      ref: 'JHN.3.16',
      order,
    }))
    useLibrary.getState().saveAll(drafts)
    expect(set).toHaveBeenCalledTimes(1)
    expect(useLibrary.getState().records.bm2).toMatchObject({ kind: 'bookmark', order: 2 })
  })

  it('removes the words of a deleted note but keeps a valid tombstone', () => {
    const { save, remove } = useLibrary.getState()
    save({
      id: 'n-words',
      kind: 'note',
      book: 'JHN',
      chapter: 3,
      from: 16,
      to: 16,
      text: 'secret',
      history: [],
    })
    remove('n-words')
    const tombstone = useLibrary.getState().records['n-words']
    expect(tombstone).toMatchObject({ deleted: true, text: '' })
    expect(recordSchema.safeParse(tombstone).success).toBe(true)
  })

  it('keeps when visibility was chosen if the note is saved again with the same choice', () => {
    const { save } = useLibrary.getState()
    const draft = {
      id: 'n-vis',
      kind: 'note' as const,
      book: 'JHN',
      chapter: 3,
      from: 16,
      to: 16,
      text: 'a',
      history: [],
    }
    const stamp = () =>
      (useLibrary.getState().records['n-vis'] as { visibilityAt?: number }).visibilityAt
    save({ ...draft, visibility: { to: 'link' } })
    const chosen = stamp()
    save({ ...draft, text: 'b', visibility: { to: 'link' } })
    expect(stamp()).toBe(chosen)
  })
})
