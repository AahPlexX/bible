/** Shown once after an update: the new version and what changed in it. */
import { useEffect, useState } from 'react'
import { useLibrary } from '../state/library'
import { Button } from '../ui/Button'
import { Sheet } from '../ui/Sheet'
import { RELEASES, releasesSince } from './releases'

const KEY = 'bible-version'

const read = () => {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null
  }
}

const remember = () => {
  try {
    localStorage.setItem(KEY, RELEASES[0].version)
  } catch {
    // Without storage the notice returns next visit, which is harmless.
  }
}

export function WhatsNew() {
  const [unseen, setUnseen] = useState(() => {
    const seen = read()
    // Someone with nothing saved is new here, so nothing has changed for them.
    const isNew = seen === null && Object.keys(useLibrary.getState().records).length === 0
    return isNew ? [] : releasesSince(seen)
  })

  useEffect(() => {
    if (!unseen.length) remember()
  }, [unseen])

  if (!unseen.length) return null
  const close = () => setUnseen([])
  return (
    <Sheet title={`What’s new in version ${unseen[0].version}`} onClose={close}>
      {unseen.map((release, index) => (
        <section key={release.version} className="mb-4">
          {index > 0 && <h3 className="mb-2 font-semibold">Version {release.version}</h3>}
          <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed">
            {release.changes.map((change) => (
              <li key={change}>{change}</li>
            ))}
          </ul>
        </section>
      ))}
      <Button variant="solid" className="w-full" onClick={close}>
        Got it
      </Button>
    </Sheet>
  )
}
