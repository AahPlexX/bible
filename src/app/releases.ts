/**
 * What changed, newest first, in words for readers. Add an entry and bump the version in
 * package.json together; a test fails if they differ.
 */
export interface Release {
  version: string
  changes: string[]
}

export const RELEASES: Release[] = [
  {
    version: '1.2.0',
    changes: [
      'The home page now shows everything the app does, not only the books.',
      'Deleting a note, highlight or bookmark offers Undo.',
      'Writing you have not saved yet stays put if you close a panel or change page.',
      'Sharing with a group or by link now asks first.',
      'Pages that fail to load offer Try again.',
      'Saved offline packs have an Update button for text corrections.',
      'Fixes for highlights, memory verses, reading plans, narration and keyboard use.',
    ],
  },
]

/** The releases a visitor has not seen. An unknown or absent version gets the latest only. */
export function releasesSince(seen: string | null, releases = RELEASES): Release[] {
  const index = releases.findIndex((release) => release.version === seen)
  return index === -1 ? releases.slice(0, 1) : releases.slice(0, index)
}
