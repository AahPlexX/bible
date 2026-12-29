/**
 * A live co-reading room. The host's place and spotlight are passed straight to the
 * others and never stored.
 */
import { create } from 'zustand'
import { decodeRef, encodeRef, type Ref } from '../../bible/reference'
import { useUi } from '../../state/ui'

const APP_ID = 'aahplexx-bible-live'

export interface Spotlight extends Ref {
  /** The words being discussed, when the host marked a phrase. */
  words?: string
}

interface Message {
  position: string
  spotlight: string
  words: string
}

interface Live {
  code: string
  hosting: boolean
  peers: number
  /** Guests: whether this screen moves with the host. */
  following: boolean
  position: Ref | null
  spotlight: Spotlight | null
  join: (code: string, hosting: boolean) => void
  leave: () => void
  /** Host only. */
  share: (position: Ref | null, spotlight: Spotlight | null) => void
  setFollowing: (following: boolean) => void
}

let close: (() => void) | undefined
let send: ((message: string, target?: string) => void) | undefined
let latest: Message = { position: '', spotlight: '', words: '' }

/** Ignores anything that is not a well-formed host update. */
export function readMessage(payload: string) {
  // A host update is a few hundred characters at most.
  if (payload.length > 10_000) return undefined
  try {
    const { position, spotlight, words } = JSON.parse(payload) as Partial<Message>
    const pointed = decodeRef(String(spotlight ?? ''))
    return {
      position: decodeRef(String(position ?? '')) ?? null,
      spotlight: pointed ? { ...pointed, words: String(words ?? '').slice(0, 500) } : null,
    }
  } catch {
    return undefined
  }
}

async function open(code: string, hosting: boolean, isCurrent: () => boolean) {
  const { joinRoom } = await import('trystero')
  if (!isCurrent()) return
  const room = joinRoom({ appId: APP_ID, password: code }, `live-${code.slice(0, 6)}`)
  const action = room.makeAction<string>('place')
  let host: string | undefined
  const count = () => useLive.setState({ peers: Object.keys(room.getPeers()).length })

  send = (message, target) => void action.send(message, target ? { target } : undefined)
  room.onPeerJoin(({ peerId }) => {
    count()
    if (hosting) send?.(JSON.stringify(latest), peerId)
  })
  room.onPeerLeave(({ peerId }) => {
    if (peerId === host) host = undefined
    count()
  })
  action.onMessage((payload, { peerId }) => {
    // Stay with the first host heard, so another peer cannot take over the screen.
    if (hosting || (host && peerId !== host)) return
    const update = readMessage(payload)
    if (!update) return
    host = peerId
    useLive.setState(update)
  })
  close = () => void room.leave()
}

export const useLive = create<Live>()((set, get) => ({
  code: '',
  hosting: false,
  peers: 0,
  following: true,
  position: null,
  spotlight: null,
  join: (code, hosting) => {
    get().leave()
    latest = { position: '', spotlight: '', words: '' }
    set({ code, hosting })
    open(code, hosting, () => get().code === code).catch(() => {
      if (get().code !== code) return
      get().leave()
      useUi
        .getState()
        .notify('The live reading could not start. Check your connection and try again.')
    })
  },
  leave: () => {
    close?.()
    close = send = undefined
    set({ code: '', hosting: false, peers: 0, following: true, position: null, spotlight: null })
  },
  share: (position, spotlight) => {
    latest = {
      position: position ? encodeRef(position) : '',
      spotlight: spotlight ? encodeRef(spotlight) : '',
      words: spotlight?.words ?? '',
    }
    set({ position, spotlight })
    send?.(JSON.stringify(latest))
  },
  setFollowing: (following) => set({ following }),
}))
