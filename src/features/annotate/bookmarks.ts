import { encodeRef, formatRef, type Ref } from '../../bible/reference'
import { recordsOf, useLibrary } from '../../state/library'

/** Adds or removes a quick bookmark and describes what happened. */
export function toggleBookmark(ref: Ref): string {
  const { records, save, remove } = useLibrary.getState()
  const encoded = encodeRef(ref)
  const existing = recordsOf(records, 'bookmark').filter(
    (bookmark) => bookmark.ref === encoded && !bookmark.collectionId,
  )
  if (existing.length) {
    remove(...existing.map((bookmark) => bookmark.id))
    return `Removed bookmark on ${formatRef(ref)}`
  }
  save({ kind: 'bookmark', ref: encoded, order: Date.now() })
  return `Bookmarked ${formatRef(ref)}`
}
