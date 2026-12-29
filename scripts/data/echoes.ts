/**
 * New Testament passages that quote or echo the Old Testament. Quotations come from
 * the Berean Standard Bible's footnotes; echoes from highly rated cross-references.
 */
import { readFileSync } from 'node:fs'
import { BOOKS, getBook } from '../../src/bible/books'
import type { BookText, Echo } from '../../src/bible/types'
import { CACHE, fromOsis, OUT, write } from './shared'

const ECHO_VOTES = 40

const OLD = BOOKS.filter((book) => book.testament === 'old')
const byName = new Map(OLD.map((book) => [book.name, book.id])).set('Psalm', 'PSA')
const REFERENCE = new RegExp(
  `(${[...byName.keys()].join('|')})\\s(\\d+):(\\d+)(?:[–-](\\d+))?`,
  'g',
)
const STARTS_WITH_REFERENCE = new RegExp(
  `^(See |Cited from )?(${[...byName.keys()].join('|')})\\s\\d`,
)

/** The Old Testament references a footnote cites, if the footnote is a citation. */
export function citedBy(note: string): string[] {
  if (!STARTS_WITH_REFERENCE.test(note)) return []
  return [...note.matchAll(REFERENCE)].flatMap(([, name, chapter, verse, end]) => {
    const book = byName.get(name)!
    // A chapter the book does not have is not a real citation.
    return Number(chapter) <= getBook(book).chapters
      ? [`${book}.${chapter}.${verse}${end ? `-${end}` : ''}`]
      : []
  })
}

export function buildEchoes() {
  const books = new Map<string, Record<string, Echo[]>>()

  const add = (from: string, to: string, kind: Echo[1]) => {
    const [book, chapter, verses] = from.split('.')
    const file = books.get(book) ?? {}
    const key = `${chapter}:${verses.split('-')[0]}`
    const list = file[key] ?? []
    if (!list.some(([ref]) => ref === to)) file[key] = [...list, [to, kind]]
    books.set(book, file)
  }
  const link = (later: string, earlier: string, kind: Echo[1]) => {
    add(later, earlier, kind)
    add(earlier, later, kind)
  }

  for (const book of BOOKS.filter((candidate) => candidate.testament === 'new')) {
    const text = JSON.parse(
      readFileSync(`${OUT}/translations/bsb/${book.id}.json`, 'utf8'),
    ) as BookText
    text.forEach((chapter, c) =>
      chapter.forEach((verse, v) => {
        for (const [, note] of verse.n ?? [])
          for (const source of citedBy(note)) link(`${book.id}.${c + 1}.${v + 1}`, source, 'quote')
      }),
    )
  }

  const lines = readFileSync(`${CACHE}/cross_references.txt`, 'utf8').split('\n').slice(1)
  for (const line of lines) {
    const [from, to, votes] = line.split('\t')
    const later = fromOsis(from)
    const earlier = fromOsis(to)
    if (!later || !earlier || Number(votes) < ECHO_VOTES) continue
    const testament = (ref: string) => getBook(ref.split('.')[0]).testament
    if (testament(later) === 'new' && testament(earlier) === 'old') link(later, earlier, 'echo')
  }

  for (const { id } of BOOKS) write(`echoes/${id}.json`, books.get(id) ?? {})
}
