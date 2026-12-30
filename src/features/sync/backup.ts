import { MAX_TRANSFER } from '../../state/constants'
import { useLibrary } from '../../state/library'
import { parseRecords, type LibraryRecord, type Records } from '../../state/records'
import { useUi } from '../../state/ui'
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

/**
 * Merges a file through the same privacy rules as a live connection. The visitor sees
 * the count first and can undo the merge afterwards.
 */
export async function importFile(file: File, channel: Channel): Promise<number> {
  const { notify } = useUi.getState()
  if (file.size > MAX_TRANSFER) {
    notify('That file is too large to restore.')
    return 0
  }
  const local: Records = useLibrary.getState().records
  const records = readBackup(await file.text()).filter((record) => channel.incoming(record, local))
  if (!records.length) {
    notify('That file has nothing to merge. Choose a Bible backup or an updates file.')
    return 0
  }
  if (
    !window.confirm(`Merge ${records.length} items? Nothing newer on this device is overwritten.`)
  )
    return 0
  const before = useLibrary.getState().records
  useLibrary.getState().merge(records)
  const noun = records.length === 1 ? 'item' : 'items'
  notify(`Merged ${records.length} ${noun}`, () => useLibrary.setState({ records: before }))
  return records.length
}
