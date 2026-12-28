/** A quiet, optional invitation to revisit what was noticed here long ago. */
import { useMemo, useState } from 'react'
import { useLibrary } from '../../state/library'
import { useSettings } from '../../state/settings'
import { useUi } from '../../state/ui'
import { Button } from '../../ui/Button'
import { memoriesIn, monthAndYear, writtenAt } from './memories'

export function MemoryCue({ book, chapter }: { book: string; chapter: number }) {
  const { resurface } = useSettings()
  const records = useLibrary((state) => state.records)
  const [now] = useState(Date.now)
  const [dismissed, setDismissed] = useState(false)
  const memories = useMemo(
    () => memoriesIn(records, book, chapter, now),
    [records, book, chapter, now],
  )
  if (!resurface || dismissed || !memories.length) return null

  return (
    <aside className="no-print card mb-4 flex flex-wrap items-center gap-2 font-sans text-sm leading-normal">
      <p className="flex-1">
        You noticed something here in {monthAndYear(writtenAt(memories[0]))}.
      </p>
      <Button
        onClick={() => useUi.getState().openPanel({ type: 'memories', ref: { book, chapter } })}
      >
        Show me
      </Button>
      <Button variant="ghost" onClick={() => setDismissed(true)}>
        Not now
      </Button>
    </aside>
  )
}
