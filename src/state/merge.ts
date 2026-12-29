import { AUTHORED_KINDS } from './constants'
import { isShareable, type LibraryRecord, type Records } from './records'

/** The records that are new, newer, or whose visibility was chosen since `previous`. */
export function changedSince(records: Records, previous: Records): LibraryRecord[] {
  return Object.values(records).filter((record) => {
    const before = previous[record.id]
    return before?.updatedAt !== record.updatedAt || chosenAt(before) !== chosenAt(record)
  })
}

/** When a shareable record's visibility was last chosen. Other kinds have no visibility. */
const chosenAt = (record?: LibraryRecord) =>
  record && isShareable(record) ? record.visibilityAt : undefined

/**
 * Keeps the newest version of each record. Deletions are records too, so they travel.
 * If two devices changed the same record independently, the older version is kept as a copy.
 */
export function mergeRecords(local: Records, incoming: LibraryRecord[]): Records {
  const merged = { ...local }
  for (const record of incoming) {
    const mine = Object.hasOwn(merged, record.id) ? merged[record.id] : undefined
    if (!mine) {
      merged[record.id] = record
      continue
    }
    if (mine.updatedAt === record.updatedAt) {
      merged[record.id] = withVisibility(mine, record)
      continue
    }
    const [newer, older] = record.updatedAt > mine.updatedAt ? [record, mine] : [mine, record]
    merged[record.id] = withVisibility(newer, older)
    const copy = conflictCopy(newer, older)
    if (copy && !Object.hasOwn(merged, copy.id)) merged[copy.id] = copy
  }
  return merged
}

/** Visibility follows whichever side chose it last, so a stale edit cannot undo a choice. */
function withVisibility(content: LibraryRecord, other: LibraryRecord): LibraryRecord {
  if (!isShareable(content) || !isShareable(other)) return content
  if ((other.visibilityAt ?? 0) <= (content.visibilityAt ?? 0)) return content
  return { ...content, visibility: other.visibility, visibilityAt: other.visibilityAt }
}

/** The older of two independent edits, kept as a record of its own so neither is lost. */
function conflictCopy(newer: LibraryRecord, older: LibraryRecord): LibraryRecord | undefined {
  if (newer.kind !== older.kind || !AUTHORED_KINDS.has(older.kind)) return undefined
  if (newer.deleted || older.deleted || newer.history?.includes(older.updatedAt)) return undefined
  const id = `${older.id}~${older.updatedAt}`
  if (newer.kind === 'note' && older.kind === 'note') {
    if (newer.text === older.text) return undefined
    return {
      ...older,
      id,
      text: `${older.text}\n\n(Earlier version from another device)`,
      visibility: undefined,
      visibilityAt: undefined,
    }
  }
  // A copy is private until its owner chooses to share it.
  return { ...older, id, visibility: undefined, visibilityAt: undefined } as LibraryRecord
}
