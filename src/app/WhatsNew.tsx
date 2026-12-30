/** Shown once after an update: the new version and what changed in it. */
import { useEffect, useState } from 'react'
import { useLibrary } from '../state/library'
import { Button } from '../ui/Button'
import { Sheet } from '../ui/Sheet'
import { LATEST } from './releases'
import { rememberVersion, SEEN_VERSION } from './update'

const read = () => {
  try {
    return localStorage.getItem(SEEN_VERSION)
  } catch {
    return null
  }
}

export function WhatsNew() {
  const [show, setShow] = useState(() => {
    const seen = read()
    // Someone with nothing saved is new here, so nothing has changed for them.
    const isNew = seen === null && Object.keys(useLibrary.getState().records).length === 0
    return !isNew && seen !== LATEST.version
  })

  useEffect(() => {
    if (!show) rememberVersion(LATEST.version)
  }, [show])

  if (!show) return null
  const close = () => setShow(false)
  return (
    <Sheet title={`What’s new in version ${LATEST.version}`} onClose={close}>
      <ul className="mb-4 list-disc space-y-2 pl-5 text-sm leading-relaxed">
        {LATEST.changes.map((change) => (
          <li key={change}>{change}</li>
        ))}
      </ul>
      <Button variant="solid" className="w-full" onClick={close}>
        Got it
      </Button>
    </Sheet>
  )
}
