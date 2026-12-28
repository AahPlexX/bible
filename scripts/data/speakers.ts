/** Who speaks in each verse, from the Glyssen project (MIT). */
import { readFileSync } from 'node:fs'
import { BOOKS } from '../../src/bible/books'
import { download, write } from './shared'

const SOURCE =
  'https://raw.githubusercontent.com/sillsdev/Glyssen/master/GlyssenCharacters/Resources/CharacterVerse.txt'

/** Other quote types describe hypothetical, indirect or alternative readings. */
const SPOKEN = new Set(['Normal', 'Implicit', 'Dialogue', 'Potential', 'Quotation'])

function speakerName(character: string, source: string): string | undefined {
  if (character.startsWith('narrator') || character === 'Needs Review') return undefined
  if (character === 'scripture') return source ? `Scripture (${source.split(',')[0]})` : 'Scripture'
  // "/" joins several voices; "(old)" or "(2nd)" tell apart people with one name.
  const voices = character.split(',')[0].replace(/ \((old|young|child|\d(st|nd|rd|th))\)/g, '')
  const [first, second, third] = voices.split('/')
  if (third) return `${first} and others`
  return second ? `${first} and ${second}` : first
}

export async function buildSpeakers() {
  const path = await download(SOURCE, 'CharacterVerse.txt')
  const books = new Map<string, Record<string, string[]>>()
  const known = new Set(BOOKS.map((book) => book.id))

  for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const [book, chapter, verses, character, , , quoteType, source] = line.split('\t')
    if (!known.has(book) || !SPOKEN.has(quoteType)) continue
    const name = speakerName(character, source)
    if (!name) continue
    const file = books.get(book) ?? {}
    const [first, last = first] = verses.split('-').map(Number)
    for (let verse = first; verse <= last; verse++) {
      const key = `${chapter}:${verse}`
      if (!file[key]?.includes(name)) file[key] = [...(file[key] ?? []), name]
    }
    books.set(book, file)
  }

  for (const { id } of BOOKS) write(`speakers/${id}.json`, books.get(id) ?? {})
}
