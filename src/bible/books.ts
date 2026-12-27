export type Testament = 'old' | 'new'

export const DIVISIONS = [
  'Law',
  'History',
  'Wisdom',
  'Major Prophets',
  'Minor Prophets',
  'Gospels & Acts',
  'Letters of Paul',
  'General Letters',
  'Prophecy',
] as const

export type Division = (typeof DIVISIONS)[number]

export interface Book {
  /** USFM book code, e.g. "JHN". */
  id: string
  name: string
  /** Book code used by OSIS-based datasets. */
  osis: string
  chapters: number
  division: Division
  testament: Testament
}

/** [code, name, OSIS code, chapter count], grouped by division in canonical order. */
const CANON: [Division, [string, string, string, number][]][] = [
  [
    'Law',
    [
      ['GEN', 'Genesis', 'Gen', 50],
      ['EXO', 'Exodus', 'Exod', 40],
      ['LEV', 'Leviticus', 'Lev', 27],
      ['NUM', 'Numbers', 'Num', 36],
      ['DEU', 'Deuteronomy', 'Deut', 34],
    ],
  ],
  [
    'History',
    [
      ['JOS', 'Joshua', 'Josh', 24],
      ['JDG', 'Judges', 'Judg', 21],
      ['RUT', 'Ruth', 'Ruth', 4],
      ['1SA', '1 Samuel', '1Sam', 31],
      ['2SA', '2 Samuel', '2Sam', 24],
      ['1KI', '1 Kings', '1Kgs', 22],
      ['2KI', '2 Kings', '2Kgs', 25],
      ['1CH', '1 Chronicles', '1Chr', 29],
      ['2CH', '2 Chronicles', '2Chr', 36],
      ['EZR', 'Ezra', 'Ezra', 10],
      ['NEH', 'Nehemiah', 'Neh', 13],
      ['EST', 'Esther', 'Esth', 10],
    ],
  ],
  [
    'Wisdom',
    [
      ['JOB', 'Job', 'Job', 42],
      ['PSA', 'Psalms', 'Ps', 150],
      ['PRO', 'Proverbs', 'Prov', 31],
      ['ECC', 'Ecclesiastes', 'Eccl', 12],
      ['SNG', 'Song of Songs', 'Song', 8],
    ],
  ],
  [
    'Major Prophets',
    [
      ['ISA', 'Isaiah', 'Isa', 66],
      ['JER', 'Jeremiah', 'Jer', 52],
      ['LAM', 'Lamentations', 'Lam', 5],
      ['EZK', 'Ezekiel', 'Ezek', 48],
      ['DAN', 'Daniel', 'Dan', 12],
    ],
  ],
  [
    'Minor Prophets',
    [
      ['HOS', 'Hosea', 'Hos', 14],
      ['JOL', 'Joel', 'Joel', 3],
      ['AMO', 'Amos', 'Amos', 9],
      ['OBA', 'Obadiah', 'Obad', 1],
      ['JON', 'Jonah', 'Jonah', 4],
      ['MIC', 'Micah', 'Mic', 7],
      ['NAM', 'Nahum', 'Nah', 3],
      ['HAB', 'Habakkuk', 'Hab', 3],
      ['ZEP', 'Zephaniah', 'Zeph', 3],
      ['HAG', 'Haggai', 'Hag', 2],
      ['ZEC', 'Zechariah', 'Zech', 14],
      ['MAL', 'Malachi', 'Mal', 4],
    ],
  ],
  [
    'Gospels & Acts',
    [
      ['MAT', 'Matthew', 'Matt', 28],
      ['MRK', 'Mark', 'Mark', 16],
      ['LUK', 'Luke', 'Luke', 24],
      ['JHN', 'John', 'John', 21],
      ['ACT', 'Acts', 'Acts', 28],
    ],
  ],
  [
    'Letters of Paul',
    [
      ['ROM', 'Romans', 'Rom', 16],
      ['1CO', '1 Corinthians', '1Cor', 16],
      ['2CO', '2 Corinthians', '2Cor', 13],
      ['GAL', 'Galatians', 'Gal', 6],
      ['EPH', 'Ephesians', 'Eph', 6],
      ['PHP', 'Philippians', 'Phil', 4],
      ['COL', 'Colossians', 'Col', 4],
      ['1TH', '1 Thessalonians', '1Thess', 5],
      ['2TH', '2 Thessalonians', '2Thess', 3],
      ['1TI', '1 Timothy', '1Tim', 6],
      ['2TI', '2 Timothy', '2Tim', 4],
      ['TIT', 'Titus', 'Titus', 3],
      ['PHM', 'Philemon', 'Phlm', 1],
    ],
  ],
  [
    'General Letters',
    [
      ['HEB', 'Hebrews', 'Heb', 13],
      ['JAS', 'James', 'Jas', 5],
      ['1PE', '1 Peter', '1Pet', 5],
      ['2PE', '2 Peter', '2Pet', 3],
      ['1JN', '1 John', '1John', 5],
      ['2JN', '2 John', '2John', 1],
      ['3JN', '3 John', '3John', 1],
      ['JUD', 'Jude', 'Jude', 1],
    ],
  ],
  ['Prophecy', [['REV', 'Revelation', 'Rev', 22]]],
]

export const BOOKS: Book[] = CANON.flatMap(([division, books]) =>
  books.map(([id, name, osis, chapters]) => ({
    id,
    name,
    osis,
    chapters,
    division,
    testament: 'old' as Testament,
  })),
).map((book, index) => ({ ...book, testament: index < 39 ? 'old' : 'new' }))

const BY_ID = new Map(BOOKS.map((book) => [book.id, book]))

export function findBook(id: string): Book | undefined {
  return BY_ID.get(id)
}

export function getBook(id: string): Book {
  const book = BY_ID.get(id)
  if (!book) throw new Error(`Unknown book: ${id}`)
  return book
}

export function bookIndex(id: string): number {
  return BOOKS.findIndex((book) => book.id === id)
}
