/**
 * What changed, in words for readers. Only the latest release is ever shown. Replace it and
 * bump the version in package.json together; a test fails if they differ.
 */
export interface Release {
  version: string
  changes: string[]
}

export const LATEST: Release = {
  version: '1.3.0',
  changes: [
    'The version number is now on the home page and in Settings.',
    'A new version waits for you: tap Update to see what is in it, then choose.',
    'The home page shows everything the app does, not only the books.',
    'Deleting a note, highlight or bookmark offers Undo, and unsaved writing is kept.',
    'On phones, names stay tappable after you select a verse.',
  ],
}
