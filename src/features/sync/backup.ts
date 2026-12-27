import { useLibrary } from '../../state/library'
import { parseRecords, type LibraryRecord, type Records } from '../../state/records'
import type { Channel } from './channel'

export function downloadRecords(records: LibraryRecord[], fileName: string) {
  const blob = new Blob([JSON.stringify({ app: 'bible', records })], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  Object.assign(document.createElement('a'), { href: url, download: fileName }).click()
  URL.revokeObjectURL(url)
}

export function readBackup(source: string): LibraryRecord[] {
  try {
    const data = JSON.parse(source) as { app?: unknown; records?: unknown }
    return data.app === 'bible' ? parseRecords(data.records) : []
  } catch {
    return []
  }
}

/** Merges a file through the same privacy rules as a live connection. */
export async function importFile(file: File, channel: Channel): Promise<number> {
  const local: Records = useLibrary.getState().records
  const records = readBackup(await file.text()).filter((record) => channel.incoming(record, local))
  useLibrary.getState().merge(records)
  return records.length
}
