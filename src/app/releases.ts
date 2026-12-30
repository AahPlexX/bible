/**
 * What changed, in words for readers. Only the latest release is ever shown. Replace it and
 * bump the version in package.json together; a test fails if they differ.
 */
export interface Release {
  version: string
  changes: string[]
}

export const LATEST: Release = {
  version: '1.4.0',
  changes: [
    'A short tip in the reader shows what you can tap.',
    'The selected verse, and a name you tap, stay visible above the panels.',
    'Chapter tools is shorter, in plainer words, and labelled “Tools”.',
    'Verse numbers and note marks are easier to hit.',
    'The text settings show a live sample as you change them.',
    'Greyed-out buttons now tell you what is missing when you press them.',
    'The book list separates testament from type of book.',
  ],
}
