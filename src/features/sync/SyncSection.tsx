import { useState } from 'react'
import { useLibrary } from '../../state/library'
import { useUi } from '../../state/ui'
import { Button } from '../../ui/Button'
import { downloadRecords, importFile } from './backup'
import { ownDevices } from './channel'
import { createCode, normaliseCode, pair, pairingCode, pairingRoom, unpair } from './pairing'
import { useConnections } from './peer'

export function SyncSection() {
  const [code, setCode] = useState(pairingCode)
  const [entry, setEntry] = useState('')
  const peers = useConnections((state) => state.peers[pairingRoom()])
  const notify = useUi((state) => state.notify)

  const start = (next: string) => {
    pair(next)
    setCode(next)
    setEntry('')
  }

  const importBackup = async (file?: File) => {
    if (!file) return
    const count = await importFile(file, ownDevices)
    notify(count ? `Merged ${count} items` : 'That file is not a Bible backup.')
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
            {peers
              ? `Connected to ${peers} device${peers > 1 ? 's' : ''}.`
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
      <div className="border-t border-line pt-4">
        <h3 className="font-semibold">Backup file</h3>
        <p className="mb-2 text-sm text-muted">
          Importing merges with what is here. Nothing newer is overwritten. Keep the file private:
          it contains your notes.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            onClick={() =>
              downloadRecords(Object.values(useLibrary.getState().records), 'bible-backup.json')
            }
          >
            Export backup
          </Button>
          <label className="inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-line bg-surface px-3 text-sm font-medium has-focus-visible:outline-2 has-focus-visible:outline-accent">
            Import backup
            <input
              type="file"
              accept="application/json,.json"
              className="sr-only"
              onChange={(event) => void importBackup(event.target.files?.[0])}
            />
          </label>
        </div>
      </div>
    </section>
  )
}
