import { recordsOf } from '../../state/library'
import type { RecordOf, Records } from '../../state/records'

/** Something is a memory once it is this old. */
export const MEMORY_AGE = 60 * 86_400_000

export type Memory = RecordOf<'note'> | RecordOf<'highlight'>

export const writtenAt = (memory: Memory) => memory.createdAt ?? memory.updatedAt

export function memoriesIn(records: Records, book: string, chapter: number, now: number): Memory[] {
  return [...recordsOf(records, 'note'), ...recordsOf(records, 'highlight')]
    .filter(
      (item) =>
        item.book === book && item.chapter === chapter && now - writtenAt(item) >= MEMORY_AGE,
    )
    .sort((a, b) => writtenAt(a) - writtenAt(b))
}

export const monthAndYear = (time: number) =>
  new Date(time).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
