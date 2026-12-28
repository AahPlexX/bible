/** People, their family ties and where they appear, from Theographic (CC BY-SA 4.0). */
import { readFileSync } from 'node:fs'
import { BOOKS } from '../../src/bible/books'
import type { Person, PersonDetail } from '../../src/bible/types'
import { download, fromOsis, write } from './shared'

const SOURCE =
  'https://raw.githubusercontent.com/robertrouse/theographic-bible-metadata/master/json'
const DETAILS_PER_FILE = 200

/** Listed as other names in the source, but marking them would mislead. */
const TITLES = new Set(
  (
    'lord god son father fathers holy king word light judge saviour savior master prophet ' +
    'prince branch root sun star lamb counsellor wonderful sceptre messiah man priest teacher ' +
    'shepherd rock ancient host hosts almighty last lawgiver dayspring brother mother daughter ' +
    'sister wife widow servant captain chief elder angel'
  ).split(' '),
)

const otherNames = (list = '') => {
  const names = list
    .split(',')
    .map((name) => name.trim())
    .filter((name) => name && !TITLES.has(name.toLowerCase()))
  return names.length ? names : undefined
}

interface Row<Fields> {
  id: string
  fields: Fields
}

interface PersonFields {
  personLookup: string
  name: string
  alsoCalled?: string
  gender?: 'Male' | 'Female'
  father?: string[]
  mother?: string[]
  partners?: string[]
  children?: string[]
  siblings?: string[]
  dictText?: string[]
  verses?: string[]
}

interface VerseFields {
  osisRef: string
  people?: string[]
}

interface EventFields {
  title: string
  participants?: string[]
  verses?: string[]
  sortKey?: string | number
}

async function table<Fields>(name: string): Promise<Row<Fields>[]> {
  const path = await download(`${SOURCE}/${name}.json`, `theographic-${name}.json`)
  return JSON.parse(readFileSync(path, 'utf8')) as Row<Fields>[]
}

/** Dictionary text uses Markdown links, which are not needed here. */
const plain = (entries: string[] = []) =>
  entries
    .join('\n\n')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[^\S\n]+/g, ' ')
    .trim()

export async function buildPeople() {
  const people = await table<PersonFields>('people')
  const verses = await table<VerseFields>('verses')
  const events = await table<EventFields>('events')

  const slug = new Map(people.map((person) => [person.id, person.fields.personLookup]))
  const verseRef = new Map(verses.map((verse) => [verse.id, fromOsis(verse.fields.osisRef)]))
  const toSlugs = (ids: string[] = []) => ids.flatMap((id) => slug.get(id) ?? [])
  const toRefs = (ids: string[] = []) => ids.flatMap((id) => verseRef.get(id) ?? [])

  const eventsFor = new Map<string, PersonDetail['events']>()
  for (const { fields } of [...events].sort(
    (a, b) => Number(a.fields.sortKey) - Number(b.fields.sortKey),
  )) {
    const ref = toRefs(fields.verses)[0]
    for (const id of toSlugs(fields.participants))
      eventsFor.set(id, [...(eventsFor.get(id) ?? []), { title: fields.title, ref }])
  }

  const index: Record<string, Person> = {}
  const details: Record<string, PersonDetail>[] = []
  people.forEach(({ fields }, position) => {
    const chunk = Math.floor(position / DETAILS_PER_FILE)
    const optional = (list: string[]) => (list.length ? list : undefined)
    index[fields.personLookup] = {
      name: fields.name,
      aka: otherNames(fields.alsoCalled),
      gender: fields.gender,
      father: toSlugs(fields.father)[0],
      mother: toSlugs(fields.mother)[0],
      partners: optional(toSlugs(fields.partners)),
      children: optional(toSlugs(fields.children)),
      siblings: optional(toSlugs(fields.siblings)),
      chunk,
    }
    details[chunk] ??= {}
    details[chunk][fields.personLookup] = {
      bio: plain(fields.dictText),
      refs: toRefs(fields.verses),
      events: eventsFor.get(fields.personLookup) ?? [],
    }
  })

  // Which people each verse mentions, so names can be marked in the text.
  const books = new Map<string, Record<string, string[]>>()
  for (const { fields } of verses) {
    const ref = fromOsis(fields.osisRef)
    const ids = toSlugs(fields.people)
    if (!ref || !ids.length) continue
    const [book, chapter, verse] = ref.split('.')
    const file = books.get(book) ?? {}
    file[`${chapter}:${verse}`] = ids
    books.set(book, file)
  }

  write('people/index.json', index)
  details.forEach((detail, chunk) => write(`people/detail/${chunk}.json`, detail))
  for (const { id } of BOOKS) write(`people/books/${id}.json`, books.get(id) ?? {})
}
