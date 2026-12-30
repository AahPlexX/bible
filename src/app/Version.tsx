/** The version in use, and, when a newer one is waiting, the way to get it. */
import { useState } from 'react'
import { useResource } from '../bible/data'
import { Button } from '../ui/Button'
import { Status } from '../ui/controls'
import { Sheet } from '../ui/Sheet'
import { LATEST, type Release } from './releases'
import { applyUpdate, rememberVersion, useUpdate } from './update'

/** The notes of the waiting version. This build cannot know them, so they are fetched. */
async function loadNotes(): Promise<Release> {
  const response = await fetch(`${import.meta.env.BASE_URL}releases.json`, { cache: 'no-store' })
  if (!response.ok) throw new Error('The notes for this update could not be loaded.')
  return response.json()
}

export function Version() {
  const waiting = useUpdate((state) => state.waiting)
  const [open, setOpen] = useState(false)
  return (
    <div className="flex items-center gap-2">
      <p className="text-xs text-muted">Version {LATEST.version}</p>
      {waiting && (
        <Button variant="solid" onClick={() => setOpen(true)}>
          Update
        </Button>
      )}
      {open && <UpdateSheet onClose={() => setOpen(false)} />}
    </div>
  )
}

function UpdateSheet({ onClose }: { onClose: () => void }) {
  const { data, error, retry } = useResource('release-notes', loadNotes)
  const [updating, setUpdating] = useState(false)
  const confirm = () => {
    setUpdating(true)
    if (data) rememberVersion(data.version)
    void applyUpdate()
  }

  return (
    <Sheet title={data ? `Update to version ${data.version}` : 'Update'} onClose={onClose}>
      {data ? (
        <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed">
          {data.changes.map((change) => (
            <li key={change}>{change}</li>
          ))}
        </ul>
      ) : (
        <Status error={error} retry={retry} />
      )}
      <div className="mt-5 flex gap-2">
        <Button className="flex-1" onClick={onClose}>
          Cancel
        </Button>
        <Button variant="solid" className="flex-1" disabled={updating} onClick={confirm}>
          {updating ? 'Updating…' : 'Update now'}
        </Button>
      </div>
    </Sheet>
  )
}
