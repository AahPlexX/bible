import { useMemo } from 'react'
import { del, get, set } from 'idb-keyval'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { AUTHORED_KINDS, HISTORY_LIMIT } from './constants'
import { changedSince, mergeRecords } from './merge'
import { isShareable, type Kind, type LibraryRecord, type RecordOf, type Records } from './records'
import { useUi } from './ui'

/** A record as written by features; id and timestamp are filled in on save. */
export type Draft<R extends LibraryRecord = LibraryRecord> = R extends LibraryRecord
  ? Omit<R, 'id' | 'updatedAt'> & { id?: string }
  : never

interface Library {
  records: Records
  save: (draft: Draft) => string
  /** Several saves written as one change, so a bulk operation serialises the library once. */
  saveAll: (drafts: Draft[]) => string[]
  remove: (...ids: string[]) => void
  merge: (incoming: LibraryRecord[]) => void
}

export const newId = () => crypto.randomUUID()

export const LIBRARY_KEY = 'bible-library'

/** What a deleted record keeps is its id, kind and timestamps. Its words are blanked. */
// shortcut: tombstones saved before this change keep their words; a one-time pass over the library would blank them.
const WORDLESS = {
  text: '',
  intro: '',
  note: '',
  prompt: '',
  label: '',
  title: '',
  description: '',
  name: '',
  ref: '',
  secret: 'deleted',
  blocks: [],
  lines: [],
  days: [],
  followUps: [],
  refs: [],
  value: {},
}

const wordless = (record: LibraryRecord) =>
  Object.fromEntries(Object.entries(WORDLESS).filter(([key]) => key in record))

/** Stamps when who-can-see-it last changed, so re-saving an old copy cannot undo a choice. */
function stampVisibility(record: LibraryRecord, previous?: LibraryRecord) {
  if (!isShareable(record)) return
  const before = previous && isShareable(previous) ? previous : undefined
  const unchanged = JSON.stringify(record.visibility) === JSON.stringify(before?.visibility)
  record.visibilityAt = unchanged ? before?.visibilityAt : record.updatedAt
}

export const useLibrary = create<Library>()(
  persist(
    (setState, getState) => {
      const saveAll = (drafts: Draft[]) => {
        if (!drafts.length) return []
        const records = { ...getState().records }
        const ids = drafts.map((draft) => {
          const id = draft.id ?? newId()
          const previous = Object.hasOwn(records, id) ? records[id] : undefined
          // Strictly increasing per record, even if two saves share a millisecond.
          const updatedAt = Math.max(Date.now(), (previous?.updatedAt ?? 0) + 1)
          const createdAt = previous?.createdAt ?? draft.createdAt ?? updatedAt
          const record = { ...draft, id, createdAt, updatedAt } as LibraryRecord
          if (previous?.kind === record.kind && AUTHORED_KINDS.has(record.kind))
            record.history = [...(previous.history ?? []), previous.updatedAt].slice(-HISTORY_LIMIT)
          stampVisibility(record, previous)
          records[id] = record
          return id
        })
        setState({ records })
        return ids
      }
      return {
        records: {},
        save: (draft) => saveAll([draft])[0],
        saveAll,
        remove: (...ids) => {
          const { records } = getState()
          saveAll(
            ids
              .filter((id) => Object.hasOwn(records, id))
              .map((id) => ({ ...records[id], ...wordless(records[id]), deleted: true }) as Draft),
          )
        },
        merge: (incoming) => {
          const { records } = getState()
          const next = mergeRecords(records, incoming)
          // Nothing new means nothing to write, and nothing to echo to other tabs or peers.
          if (changedSince(next, records).length) setState({ records: next })
        },
      }
    },
    {
      name: LIBRARY_KEY,
      onRehydrateStorage: () => (_state, error) => {
        if (error) useUi.getState().setStorageError('read')
      },
      storage: createJSONStorage(() => ({
        getItem: async (name) => (await get<string>(name)) ?? null,
        // One write with no read first, so a change survives the page closing right after.
        // Nothing awaits this, so a full or blocked disk has to be reported here.
        setItem: (name, value) =>
          set(name, value).then(
            () => useUi.getState().setStorageError(''),
            () => useUi.getState().setStorageError('write'),
          ),
        removeItem: (name) => del(name),
      })),
    },
  ),
)

// Leaving while the latest change is unsaved would lose it, so the browser asks first.
if (typeof window !== 'undefined')
  window.addEventListener('beforeunload', (event) => {
    if (useUi.getState().storageError === 'write') event.preventDefault()
  })

/** Removes records and offers to bring them back, in place of asking first. */
export function removeWithUndo(message: string, ...ids: string[]) {
  const { records, remove } = useLibrary.getState()
  const before = ids.flatMap((id) => records[id] ?? [])
  remove(...ids)
  useUi.getState().notify(message, () => {
    for (const record of before) useLibrary.getState().save(record)
  })
}

export function recordsOf<K extends Kind>(records: Records, kind: K): RecordOf<K>[] {
  return Object.values(records).filter(
    (record): record is RecordOf<K> => record.kind === kind && !record.deleted,
  )
}

export function useRecords<K extends Kind>(kind: K): RecordOf<K>[] {
  const records = useLibrary((state) => state.records)
  return useMemo(() => recordsOf(records, kind), [records, kind])
}
