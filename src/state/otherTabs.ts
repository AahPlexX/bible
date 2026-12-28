/** Each browser tab holds its own copy of the records. This keeps the copies in step. */
import { useLibrary } from './library'
import { changedSince } from './merge'
import { parseRecords } from './records'

export function watchOtherTabs() {
  const channel = new BroadcastChannel('bible-library')
  channel.onmessage = ({ data }) => useLibrary.getState().merge(parseRecords(data))
  // Merging what is already here changes nothing, so this cannot echo back and forth.
  const unsubscribe = useLibrary.subscribe((state, previous) => {
    const changed = changedSince(state.records, previous.records)
    if (changed.length) channel.postMessage(changed)
  })
  return () => {
    unsubscribe()
    channel.close()
  }
}
