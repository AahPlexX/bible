import { ownDevices } from './channel'
import { connect, disconnect } from './peer'

const KEY = 'bible-pairing'
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'

const toCode = (bytes: Uint8Array) =>
  Array.from(bytes, (byte) => ALPHABET[byte % ALPHABET.length]).join('')

export function createCode(length = 16): string {
  return toCode(crypto.getRandomValues(new Uint8Array(length)))
}

/** A repeatable code that does not reveal the secret it was made from. */
export async function deriveCode(secret: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret))
  return toCode(new Uint8Array(digest).slice(0, 16))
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
  return () => window.removeEventListener('online', join)
}

export const pairingRoom = () => (pairingCode() ? roomFor(pairingCode()) : '')
