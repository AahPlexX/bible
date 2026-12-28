/** Privately notes which chapters the visitor has spent time in. */
import { useEffect } from 'react'
import { useLibrary } from '../../state/library'
import { useUi } from '../../state/ui'

/** Long enough to mean reading rather than passing through. */
const DWELL_MS = 8000

export function useVisitTracking() {
  const location = useUi((state) => state.location)
  const book = location?.book
  const chapter = location?.chapter

  useEffect(() => {
    if (!book) return
    const timer = window.setTimeout(() => {
      if (document.visibilityState !== 'visible') return
      const ref = `${book}.${chapter}`
      useLibrary.getState().save({ id: `visit:${ref}`, kind: 'visit', ref })
    }, DWELL_MS)
    return () => window.clearTimeout(timer)
  }, [book, chapter])
}
