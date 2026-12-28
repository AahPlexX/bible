import { useLibrary } from '../../state/library'
import { parseRecords, type LibraryRecord, type Records } from '../../state/records'
import type { Channel } from './channel'

export function downloadFile(content: BlobPart, fileName: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }))
  Object.assign(document.createElement('a'), { href: url, download: fileName }).click()
  URL.revokeObjectURL(url)
}

export function downloadRecords(records: LibraryRecord[], fileName: string) {
  downloadFile(JSON.stringify({ app: 'bible', records }), fileName, 'application/json')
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
