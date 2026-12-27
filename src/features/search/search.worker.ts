import { BOOKS } from '../../bible/books'
import type { BookText } from '../../bible/types'
import { parseQuery, score } from './match'

export interface SearchRequest {
  id: number
  query: string
  /** Base URL of the translation's book files. */
  source: string
  books: string[]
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

let latest = 0

self.onmessage = async ({ data }: MessageEvent<SearchRequest>) => {
  const { id, source, books } = data
  latest = id
  const query = parseQuery(data.query)
  if (!query) return self.postMessage({ id, hits: [], total: 0 })

  try {
    const wanted = new Set(books)
    const ordered = BOOKS.filter((book) => wanted.has(book.id))
    const texts = await Promise.all(ordered.map((book) => load(`${source}/${book.id}.json`)))
    if (id !== latest) return

    const exact: Hit[] = []
    const partial: Hit[] = []
    let total = 0
    texts.forEach((chapters, index) =>
      chapters.forEach((verses, chapter) =>
        verses.forEach((verse, position) => {
          const rank = score(verse.t, query)
          if (!rank) return
          total++
          const bucket = rank === 2 ? exact : partial
          if (bucket.length < LIMIT)
            bucket.push({
              book: ordered[index].id,
              chapter: chapter + 1,
              verse: position + 1,
              text: verse.t.replaceAll('\n', ' '),
            })
        }),
      ),
    )
    self.postMessage({ id, hits: [...exact, ...partial].slice(0, LIMIT), total })
  } catch {
    self.postMessage({ id, hits: [], total: 0, failed: true })
  }
}
