/**
 * Each browser tab holds its own copy of the records. Tabs tell each other what
 * changed, and merging a message writes the combined result back, so even two saves
 * made at the same moment end up stored.
 */
import { get } from 'idb-keyval'
import { LIBRARY_KEY, useLibrary } from './library'
import { changedSince } from './merge'
import { parseRecords } from './records'
import { useUi } from './ui'

/** Picks up anything saved while this tab was not listening. */
async function catchUp() {
  try {
    const stored = await get<string>(LIBRARY_KEY)
    if (!stored) return
    const { state } = JSON.parse(stored) as { state: { records: object } }
    useLibrary.getState().merge(parseRecords(Object.values(state.records)))
  } catch {
    useUi
      .getState()
      .notify('Changes from your other tabs could not be loaded. Reload to try again.')
  }
}

export function watchOtherTabs() {
  const channel = new BroadcastChannel(LIBRARY_KEY)
  channel.onmessage = ({ data }) => useLibrary.getState().merge(parseRecords(data))
  // Merging what is already here changes nothing, so this cannot echo back and forth.
  const unsubscribe = useLibrary.subscribe((state, previous) => {
    const changed = changedSince(state.records, previous.records)
    if (changed.length) channel.postMessage(changed)
  })
  // A page brought back by the Back button may have missed messages.
  const onShow = (event: PageTransitionEvent) => event.persisted && void catchUp()
  window.addEventListener('pageshow', onShow)
  void catchUp()
  return () => {
    window.removeEventListener('pageshow', onShow)
    unsubscribe()
    channel.close()
  }
}
