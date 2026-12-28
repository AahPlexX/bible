import type { LibraryRecord, RecordOf, Records } from './records'

/** The records that are new or newer than they were. */
export function changedSince(records: Records, previous: Records): LibraryRecord[] {
  return Object.values(records).filter(
    (record) => previous[record.id]?.updatedAt !== record.updatedAt,
  )
}

/**
 * Keeps the newest version of each record. Deletions are records too, so they travel.
 * If two devices edited the same note independently, the older text is kept as a copy.
 */
export function mergeRecords(local: Records, incoming: LibraryRecord[]): Records {
  const merged = { ...local }
  for (const record of incoming) {
    const mine = merged[record.id]
    if (!mine) {
      merged[record.id] = record
      continue
    }
    if (mine.updatedAt === record.updatedAt) continue
    const [newer, older] = record.updatedAt > mine.updatedAt ? [record, mine] : [mine, record]
    merged[record.id] = newer
    const copy = conflictCopy(newer, older)
    if (copy && !merged[copy.id]) merged[copy.id] = copy
  }
  return merged
}

function conflictCopy(newer: LibraryRecord, older: LibraryRecord): RecordOf<'note'> | undefined {
  if (newer.kind !== 'note' || older.kind !== 'note') return undefined
  if (newer.deleted || older.deleted || newer.text === older.text) return undefined
  if (newer.history.includes(older.updatedAt)) return undefined
  return {
    ...older,
    id: `${older.id}~${older.updatedAt}`,
    text: `${older.text}\n\n(Earlier version from another device)`,
  }
}
