import { useState } from 'react'
import { X } from 'lucide-react'
import { decodeRef, formatRef, readerPath } from '../../bible/reference'
import { useRecords } from '../../state/library'
import { ButtonLink, IconButton } from '../../ui/Button'

/** On a day the visitor marked, offers the passage chosen for it. */
export function MilestoneBanner() {
  const milestones = useRecords('milestone')
  const [dismissed, setDismissed] = useState(() => sessionStorage.getItem('bible-milestone'))
  const today = new Date()
  const match = milestones.find(
    (item) => item.month === today.getMonth() + 1 && item.day === today.getDate(),
  )
  const ref = match && decodeRef(match.ref)
  if (!match || !ref || dismissed === match.id) return null

  return (
    <div className="no-print mx-auto mt-3 flex w-[min(42rem,calc(100%-1rem))] items-center gap-2 rounded-xl border border-line bg-surface p-2 pl-4 text-sm">
      <p className="flex-1">
        Today: {match.name}. Your passage is {formatRef(ref)}.
      </p>
      <ButtonLink to={readerPath(ref)}>Read</ButtonLink>
      <IconButton
        label="Dismiss"
        onClick={() => {
          sessionStorage.setItem('bible-milestone', match.id)
          setDismissed(match.id)
        }}
      >
        <X aria-hidden="true" className="size-4" />
      </IconButton>
    </div>
  )
}
