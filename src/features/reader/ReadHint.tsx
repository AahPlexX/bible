import { useState } from 'react'
import { X } from 'lucide-react'
import { IconButton } from '../../ui/Button'

const SEEN = 'bible-read-hint'

/** Shown above the text until dismissed, then never again. It takes no focus and covers nothing. */
export function ReadHint() {
  const [shown, setShown] = useState(() => {
    try {
      return localStorage.getItem(SEEN) === null
    } catch {
      return true
    }
  })
  if (!shown) return null

  const dismiss = () => {
    try {
      localStorage.setItem(SEEN, '1')
    } catch {
      // Storage may be blocked or full; the tip still closes for this visit.
    }
    // The button is about to vanish; keep keyboard focus in the reader.
    document.getElementById('main')?.focus({ preventScroll: true })
    setShown(false)
  }

  return (
    <div
      role="note"
      className="no-print mx-auto mt-3 flex w-[min(42rem,calc(100%-1rem))] items-center gap-2 rounded-xl border border-line bg-surface p-2 pl-4 text-sm"
    >
      <p className="flex-1">
        Tap a verse to highlight it or add a note. Tap a dotted name to see who they are.
      </p>
      <IconButton label="Dismiss tip" onClick={dismiss}>
        <X aria-hidden="true" className="size-4" />
      </IconButton>
    </div>
  )
}
