import { useState } from 'react'
import { X } from 'lucide-react'
import { decodeRef, formatRef, readerPath } from '../../bible/reference'
import { useRecords } from '../../state/library'
import { ButtonLink, IconButton } from '../../ui/Button'
import { deviceId } from './position'

const DISMISSED = 'bible-resume-dismissed'

/** After a sync, offers to jump to where another device left off. */
export function ResumeBanner() {
  const positions = useRecords('position')
  const [dismissed, setDismissed] = useState(() => Number(localStorage.getItem(DISMISSED)))
  // Judge "newer" against when this page opened, so reading here does not hide the offer.
  const [openedWith] = useState(
    () => positions.find((position) => position.device === deviceId())?.updatedAt ?? 0,
  )
  const other = positions
    .filter((position) => position.device !== deviceId())
    .sort((a, b) => b.updatedAt - a.updatedAt)[0]
  const ref = other && decodeRef(other.ref)
  if (!other || !ref || other.updatedAt <= Math.max(openedWith, dismissed)) return null

  const dismiss = () => {
    localStorage.setItem(DISMISSED, String(other.updatedAt))
    setDismissed(other.updatedAt)
  }

  return (
    <div className="no-print mx-auto mt-3 flex w-[min(42rem,calc(100%-1rem))] items-center gap-2 rounded-xl border border-line bg-surface p-2 pl-4 text-sm">
      <p className="flex-1">You were reading {formatRef(ref)} on another device.</p>
      <ButtonLink variant="solid" to={readerPath(ref)} onClick={dismiss}>
        Resume
      </ButtonLink>
      <IconButton label="Dismiss" onClick={dismiss}>
        <X aria-hidden="true" className="size-4" />
      </IconButton>
    </div>
  )
}
