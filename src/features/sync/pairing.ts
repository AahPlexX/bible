import { ownDevices } from './channel'
import { connect, disconnect } from './peer'

const KEY = 'bible-pairing'
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'

export function createCode(length = 16): string {
  const bytes = crypto.getRandomValues(new Uint8Array(length))
  return Array.from(bytes, (byte) => ALPHABET[byte % ALPHABET.length]).join('')
}

export const normaliseCode = (value: string) => value.toUpperCase().replace(/[^A-Z0-9]/g, '')

export const pairingCode = () => localStorage.getItem(KEY) ?? ''

const roomFor = (code: string) => `own-${code.slice(0, 6)}`

export function pair(code: string) {
  unpair()
  localStorage.setItem(KEY, code)
  void connect(roomFor(code), code, ownDevices)
}

export function unpair() {
  const code = pairingCode()
  if (code) disconnect(roomFor(code))
  localStorage.removeItem(KEY)
}

/** Reconnects on start-up and whenever the network returns, so offline work catches up. */
export function resumePairing() {
  const join = () => {
    const code = pairingCode()
    if (!code) return
    disconnect(roomFor(code))
    void connect(roomFor(code), code, ownDevices)
  }
  if (navigator.onLine) join()
  window.addEventListener('online', join)
}

export const pairingRoom = () => (pairingCode() ? roomFor(pairingCode()) : '')
