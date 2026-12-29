import { useMemo } from 'react'
import { del, get, set } from 'idb-keyval'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { mergeRecords } from './merge'
import { useUi } from './ui'
import type { Kind, LibraryRecord, RecordOf, Records } from './records'

/** A record as written by features; id and timestamp are filled in on save. */
export type Draft<R extends LibraryRecord = LibraryRecord> = R extends LibraryRecord
  ? Omit<R, 'id' | 'updatedAt'> & { id?: string }
  : never

interface Library {
  records: Records
  save: (draft: Draft) => string
  remove: (...ids: string[]) => void
  merge: (incoming: LibraryRecord[]) => void
}

export const newId = () => crypto.randomUUID()

export const LIBRARY_KEY = 'bible-library'

export const useLibrary = create<Library>()(
  persist(
    (setState, getState) => ({
      records: {},
      save: (draft) => {
        const id = draft.id ?? newId()
        const previous = getState().records[id]
        // Strictly increasing per record, even if two saves share a millisecond.
        const updatedAt = Math.max(Date.now(), (previous?.updatedAt ?? 0) + 1)
        const createdAt = previous?.createdAt ?? draft.createdAt ?? updatedAt
        const record = { ...draft, id, createdAt, updatedAt } as LibraryRecord
        if (record.kind === 'note' && previous?.kind === 'note')
          record.history = [...previous.history, previous.updatedAt].slice(-30)
        setState({ records: { ...getState().records, [id]: record } })
        return id
      },
      remove: (...ids) => {
        for (const id of ids) {
          const record = getState().records[id]
          if (record) getState().save({ ...record, deleted: true })
        }
      },
      merge: (incoming) => setState({ records: mergeRecords(getState().records, incoming) }),
    }),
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
