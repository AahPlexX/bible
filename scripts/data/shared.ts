/** Helpers shared by the data builders. */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { BOOKS } from '../../src/bible/books'

export const CACHE = '.cache'
export const OUT = 'public/data'

export async function download(url: string, name: string): Promise<string> {
  const path = `${CACHE}/${name}`
  if (!existsSync(path)) {
    const response = await fetch(url)
    if (!response.ok) throw new Error(`${url}: ${response.status}`)
    writeFileSync(path, Buffer.from(await response.arrayBuffer()))
  }
  return path
}

export function write(path: string, data: unknown) {
  const file = `${OUT}/${path}`
  mkdirSync(file.slice(0, file.lastIndexOf('/')), { recursive: true })
  writeFileSync(file, JSON.stringify(data))
}

const BY_OSIS = new Map(BOOKS.map((book) => [book.osis, book.id]))

/** "John.3.16-John.3.18" → "JHN.3.16-18". Ranges that cross a chapter keep their start. */
export function fromOsis(range = ''): string | undefined {
  const [start, end] = range.split('-')
  const [book, chapter, verse] = start.split('.')
  const id = BY_OSIS.get(book)
  if (!id || !verse) return undefined
  const [endBook, endChapter, endVerse] = end?.split('.') ?? []
  const sameChapter = endBook === book && endChapter === chapter
  return `${id}.${chapter}.${verse}${sameChapter ? `-${endVerse}` : ''}`
}
