import { useMemo } from 'react'
import { del, get, update } from 'idb-keyval'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { mergeRecords } from './merge'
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

export function mergeSaved(stored: string | undefined, next: string): string {
  if (!stored) return next
  const before = JSON.parse(stored) as { state: { records: Records } }
  const after = JSON.parse(next) as { state: { records: Records } }
  after.state.records = mergeRecords(before.state.records, Object.values(after.state.records))
  return JSON.stringify(after)
}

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
      name: 'bible-library',
      storage: createJSONStorage(() => ({
        getItem: async (name) => (await get<string>(name)) ?? null,
        // Read, merge and write in one transaction, so a browser tab that is behind
        // cannot overwrite what another one saved. Deletions are records too.
        setItem: (name, value) => update<string>(name, (stored) => mergeSaved(stored, value)),
        removeItem: (name) => del(name),
      })),
    },
  ),
)

export function recordsOf<K extends Kind>(records: Records, kind: K): RecordOf<K>[] {
  return Object.values(records).filter(
    (record): record is RecordOf<K> => record.kind === kind && !record.deleted,
  )
}

export function useRecords<K extends Kind>(kind: K): RecordOf<K>[] {
  const records = useLibrary((state) => state.records)
  return useMemo(() => recordsOf(records, kind), [records, kind])
}
