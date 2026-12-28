import { BOOKS, bookIndex, findBook, getBook } from './books'

/** A chapter, verse or verse span within one chapter. */
export interface Ref {
  book: string
  chapter: number
  verse?: number
  end?: number
}

/** Stable text form used in URLs and saved data, e.g. "JHN.3.16-18". */
export function encodeRef({ book, chapter, verse, end }: Ref): string {
  const span = verse ? `.${verse}${end && end > verse ? `-${end}` : ''}` : ''
  return `${book}.${chapter}${span}`
}

export function decodeRef(value: string): Ref | undefined {
  const match = /^([A-Z0-9]{3})\.(\d+)(?:\.(\d+)(?:-(\d+))?)?$/.exec(value)
  if (!match) return undefined
  const [, book, chapter, verse, end] = match
  const info = findBook(book)
  if (!info || Number(chapter) < 1 || Number(chapter) > info.chapters) return undefined
  return {
    book,
    chapter: Number(chapter),
    verse: verse ? Number(verse) : undefined,
    end: end ? Number(end) : undefined,
  }
}

export function formatRef({ book, chapter, verse, end }: Ref): string {
  const { name, chapters } = getBook(book)
  const label = book === 'PSA' ? 'Psalm' : name
  const span = verse ? `${verse}${end && end > verse ? `–${end}` : ''}` : ''
  if (chapters === 1) return span ? `${label} ${span}` : label
  return `${label} ${chapter}${span ? `:${span}` : ''}`
}

/** A compact chapter label for very narrow screens, e.g. "1 Cor 13". */
export function shortRef({ book, chapter }: Ref): string {
  const { osis, chapters } = getBook(book)
  const name = osis.replace(/^(\d)/, '$1 ')
  return chapters === 1 ? name : `${name} ${chapter}`
}

export function readerPath({ book, chapter, verse }: Ref): string {
  return `/read/${book}/${chapter}${verse ? `/${verse}` : ''}`
}

export function isInRef(ref: Ref, verse: number): boolean {
  return ref.verse !== undefined && verse >= ref.verse && verse <= (ref.end ?? ref.verse)
}

/** The neighbouring chapter in canonical order, or undefined at either end. */
export function adjacentChapter({ book, chapter }: Ref, step: 1 | -1): Ref | undefined {
  const next = chapter + step
  if (next >= 1 && next <= getBook(book).chapters) return { book, chapter: next }
  const neighbour = BOOKS[bookIndex(book) + step]
  if (!neighbour) return undefined
  return { book: neighbour.id, chapter: step === 1 ? 1 : neighbour.chapters }
}

/** Canonical sort key for ordering passages. */
export function refOrder({ book, chapter, verse }: Ref): number {
  return bookIndex(book) * 1_000_000 + chapter * 1000 + (verse ?? 0)
}

const ALIASES: Record<string, string> = {
  gn: 'GEN',
  ex: 'EXO',
  dt: 'DEU',
  ps: 'PSA',
  psalm: 'PSA',
  pr: 'PRO',
  song: 'SNG',
  mt: 'MAT',
  mk: 'MRK',
  mr: 'MRK',
  lk: 'LUK',
  jn: 'JHN',
  jhn: 'JHN',
  rm: 'ROM',
  phil: 'PHP',
  phlm: 'PHM',
  jas: 'JAS',
  jude: 'JUD',
  rev: 'REV',
}

const squash = (value: string) => value.toLowerCase().replace(/[\s.]/g, '')

function matchBook(input: string): string | undefined {
  const query = squash(input).replace(/^(i{1,3})(?=[a-z]{3})/, (roman) => String(roman.length))
  if (!query) return undefined
  if (ALIASES[query]) return ALIASES[query]
  const exact = BOOKS.find((book) => squash(book.name) === query)
  if (exact) return exact.id
  if (query.length < 2) return undefined
  return BOOKS.find((book) => squash(book.name).startsWith(query))?.id
}

/** Reads typed references such as "jn 3:16-18", "1 cor 13" or "Psalm 23". */
export function parseReference(input: string): Ref | undefined {
  const match =
    /^\s*((?:[123]|i{1,3})?\s*[a-z][a-z .]*?)\s*(\d+)?(?:\s*[:. ]\s*(\d+)(?:\s*[-–]\s*(\d+))?)?\s*$/i.exec(
      input,
    )
  if (!match) return undefined
  const [, name, first, second, third] = match
  const book = matchBook(name)
  if (!book) return undefined
  const info = getBook(book)
  // One-chapter books are cited by verse alone ("Jude 4").
  const singleChapter = info.chapters === 1 && first && !second
  const chapter = singleChapter ? 1 : Number(first ?? 1)
  if (chapter < 1 || chapter > info.chapters) return undefined
  const verse = singleChapter ? Number(first) : second ? Number(second) : undefined
  return { book, chapter, verse, end: third ? Number(third) : undefined }
}
