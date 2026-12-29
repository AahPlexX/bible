import { useState } from 'react'
import { Button } from '../../ui/Button'
import { createCode, normaliseCode, pair, pairingCode, pairingRoom, unpair } from './pairing'
import { useConnections } from './peer'

export function SyncSection() {
  const [code, setCode] = useState(pairingCode)
  const [entry, setEntry] = useState('')
  const peers = useConnections((state) => state.peers[pairingRoom()])
  const failed = useConnections((state) => state.failed[pairingRoom()])

  const start = (next: string) => {
    pair(next)
    setCode(next)
    setEntry('')
  }

  return (
    <section className="card space-y-4" aria-labelledby="sync-heading">
      <div>
        <h2 id="sync-heading" className="text-lg font-semibold">
          Your other devices
        </h2>
        <p className="text-sm text-muted">
          There are no accounts. Link devices with a private code and they exchange settings, plans,
          highlights and notes directly and encrypted, while both have the site open.
        </p>
      </div>
      {code ? (
        <div className="space-y-2">
          <p className="rounded-lg bg-sunken p-3 text-center font-mono text-lg tracking-widest select-all">
            {code.match(/.{1,4}/g)!.join('-')}
          </p>
          <p role="status" className="text-sm">
            {failed
              ? 'Could not connect. Reload the page to try again.'
              : peers
                ? `Connected to ${peers} other device${peers > 1 ? 's' : ''} or tab${peers > 1 ? 's' : ''}.`
                : 'Waiting for your other device to open the site with this code.'}
          </p>
          <Button
            onClick={() => {
              unpair()
              setCode('')
            }}
          >
            Unlink this device
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          <Button variant="solid" onClick={() => start(createCode())}>
            Create a code
          </Button>
          <form
            className="flex gap-2"
            onSubmit={(event) => {
              event.preventDefault()
              start(normaliseCode(entry))
            }}
          >
            <label className="flex-1">
              <span className="sr-only">Code from your other device</span>
              <input
                className="field font-mono"
                placeholder="Or enter a code"
                value={entry}
                autoComplete="off"
                onChange={(event) => setEntry(event.target.value)}
              />
            </label>
            <Button type="submit" disabled={normaliseCode(entry).length !== 16}>
              Link
            </Button>
          </form>
        </div>
      )}
    </section>
  )
}
