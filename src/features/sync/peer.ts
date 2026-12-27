/** Live, encrypted device-to-device exchange. No server stores anything. */
import { create } from 'zustand'
import { useLibrary } from '../../state/library'
import { parseRecords, type LibraryRecord } from '../../state/records'
import type { Channel } from './channel'

const APP_ID = 'aahplexx-bible'

interface Connections {
  /** Peer count per open room. A missing key means not connected. */
  peers: Record<string, number>
}

export const useConnections = create<Connections>()(() => ({ peers: {} }))

const leavers = new Map<string, () => void>()

function setPeers(room: string, count: number | undefined) {
  useConnections.setState(({ peers }) => {
    const next = { ...peers }
    if (count === undefined) delete next[room]
    else next[room] = count
    return { peers: next }
  })
}

export function disconnect(room: string) {
  leavers.get(room)?.()
  leavers.delete(room)
  setPeers(room, undefined)
}

export async function connect(roomId: string, secret: string, channel: Channel) {
  if (leavers.has(roomId)) return
  let cancelled = false
  leavers.set(roomId, () => (cancelled = true))
  setPeers(roomId, 0)

  const { joinRoom } = await import('trystero')
  if (cancelled) return
  const room = joinRoom({ appId: APP_ID, password: secret }, roomId)
  const records = room.makeAction<string>('records')
  const count = () => setPeers(roomId, Object.keys(room.getPeers()).length)

  const send = (list: LibraryRecord[], target?: string) => {
    const allowed = list.filter(channel.outgoing)
    if (allowed.length) void records.send(JSON.stringify(allowed), target ? { target } : undefined)
  }

  room.onPeerJoin(({ peerId }) => {
    count()
    send(Object.values(useLibrary.getState().records), peerId)
  })
  room.onPeerLeave(count)

  records.onMessage((payload) => {
    let parsed: unknown
    try {
      parsed = JSON.parse(payload)
    } catch {
      return
    }
    const { records: local, merge } = useLibrary.getState()
    merge(parseRecords(parsed).filter((record) => channel.incoming(record, local)))
  })

  // Forward later changes. Merging an identical record is a no-op, so this cannot loop.
  const unsubscribe = useLibrary.subscribe((state, previous) => {
    if (state.records === previous.records) return
    send(
      Object.values(state.records).filter(
        (record) => previous.records[record.id]?.updatedAt !== record.updatedAt,
      ),
    )
  })

  leavers.set(roomId, () => {
    unsubscribe()
    void room.leave()
  })
}
