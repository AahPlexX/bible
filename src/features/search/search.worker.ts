import { BOOKS } from '../../bible/books'
import type { BookText } from '../../bible/types'
import { parseQuery, score, wordPattern } from './match'

export interface SearchRequest {
  id: number
  query: string
  /** Base URL of the translation's book files. */
  source: string
  books: string[]
  /** "spread" returns every verse using a word, for distribution views. */
  mode?: 'spread'
}

export interface Hit {
  book: string
  chapter: number
  verse: number
  text: string
}

export interface SearchResponse {
  id: number
  hits: Hit[]
  total: number
  /** Encoded references, only for "spread" requests. */
  refs?: string[]
  failed?: boolean
}

const LIMIT = 100
const cache = new Map<string, Promise<BookText>>()

function load(url: string) {
  let request = cache.get(url)
  if (!request) {
    request = fetch(url).then((response) => {
      if (!response.ok) throw new Error(url)
      return response.json() as Promise<BookText>
    })
    request.catch(() => cache.delete(url))
    cache.set(url, request)
  }
  return request
}

async function loadBooks(source: string, ids: string[]) {
  const wanted = new Set(ids)
  const books = BOOKS.filter((book) => wanted.has(book.id))
  const texts = await Promise.all(books.map((book) => load(`${source}/${book.id}.json`)))
  return texts.flatMap((chapters, index) =>
    chapters.flatMap((verses, chapter) =>
      verses.map((verse, position) => ({
        book: books[index].id,
        chapter: chapter + 1,
        verse: position + 1,
        text: verse.t.replaceAll('\n', ' '),
      })),
    ),
  )
}

function search(verses: Hit[], input: string) {
  const query = parseQuery(input)
  if (!query) return { hits: [], total: 0 }
  const exact: Hit[] = []
  const partial: Hit[] = []
  let total = 0
  for (const verse of verses) {
    const rank = score(verse.text, query)
    if (!rank) continue
    total++
    const bucket = rank === 2 ? exact : partial
    if (bucket.length < LIMIT) bucket.push(verse)
  }
  return { hits: [...exact, ...partial].slice(0, LIMIT), total }
}

function spread(verses: Hit[], word: string) {
  const pattern = wordPattern(word)
  const refs = pattern
    ? verses
        .filter((verse) => verse.text.search(pattern) >= 0)
        .map((verse) => `${verse.book}.${verse.chapter}.${verse.verse}`)
    : []
  return { hits: [], total: refs.length, refs }
}

let latest = 0

self.onmessage = async ({ data }: MessageEvent<SearchRequest>) => {
  const { id, source, books, query, mode } = data
  latest = id
  // Nothing to look for, so download nothing.
  const usable = mode === 'spread' ? wordPattern(query) : parseQuery(query)
  if (!usable) return self.postMessage({ id, hits: [], total: 0, refs: [] })
  try {
    const verses = await loadBooks(source, books)
    if (id !== latest) return
    const result = mode === 'spread' ? spread(verses, query) : search(verses, query)
    self.postMessage({ id, ...result })
  } catch {
    self.postMessage({ id, hits: [], total: 0, failed: true })
  }
}
