/**
 * Downloads the open-licensed sources and writes the static JSON under public/data.
 * Run with `pnpm build:data`. Downloads are cached in .cache/.
 */
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { feature } from 'topojson-client'
import { BOOKS } from '../src/bible/books'
import type { BookText, BookWords, LexiconEntry, Place, Verse } from '../src/bible/types'

const CACHE = '.cache'
const OUT = 'public/data'
const require = createRequire(import.meta.url)

const TRANSLATIONS = {
  bsb: 'engbsb',
  web: 'engwebp',
  kjv: 'eng-kjv2006',
  asv: 'eng-asv',
}

async function download(url: string, name: string): Promise<string> {
  const path = `${CACHE}/${name}`
  if (!existsSync(path)) {
    const response = await fetch(url)
    if (!response.ok) throw new Error(`${url}: ${response.status}`)
    writeFileSync(path, Buffer.from(await response.arrayBuffer()))
  }
  return path
}

function write(path: string, data: unknown) {
  const file = `${OUT}/${path}`
  mkdirSync(file.slice(0, file.lastIndexOf('/')), { recursive: true })
  writeFileSync(file, JSON.stringify(data))
}

const strongsId = (raw: string) => raw[0] + Number(raw.slice(1).replace(/\D.*$/, ''))

// ---------------------------------------------------------------- USFM

const NOTE_MARK = '\u0001'

interface RawVerse {
  raw: string
  verse: Omit<Verse, 't'>
}

function extractWords(raw: string): [string, string][] {
  const words: [string, string][] = []
  const tagged = /\\\+?w ([^|\\]*)\|[^\\]*?strong="([HG]\d+)[^\\]*?\\\+?w\*/g
  for (const [, word, strongs] of raw.matchAll(tagged)) {
    const id = strongsId(strongs)
    const previous = words.at(-1)
    if (previous?.[1] === id) previous[0] += ` ${word}`
    else words.push([word, id])
  }
  return words
}

function cleanNote(note: string): string {
  return note
    .replace(/\\fr [\d:.\-–]+/g, '')
    .replace(/^\\f \S+/, '')
    .replace(/\|[^\\]*(?=\\)/g, '')
    .replace(/\\\+?[a-z]+\d?\*?/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Strips USFM character markup, returning plain text and footnotes by offset. */
function cleanVerse(raw: string): Pick<Verse, 't' | 'n'> {
  const notes: string[] = []
  const plain = raw
    .replace(/\\x .*?\\x\*/g, '')
    .replace(/\\f .*?\\f\*/g, (note) => {
      notes.push(cleanNote(note))
      return NOTE_MARK
    })
    .replace(/\|[^\\]*(?=\\)/g, '')
    .replace(/\\\+?[a-z]+\d?\*/g, '')
    .replace(/\\\+?[a-z]+\d? /g, '')
    .replace(/¶\s*/g, '')
    .replace(/[^\S\n]+/g, ' ')
    .replace(/ ?\n ?/g, '\n')
    .replace(/\n+/g, '\n')
    // Keep a note mark against the word it annotates.
    // eslint-disable-next-line no-control-regex
    .replace(/ +\u0001/g, NOTE_MARK)
    .trim()

  const n: [number, string][] = []
  let text = ''
  plain.split(NOTE_MARK).forEach((part, index) => {
    text += part
    if (index < notes.length) n.push([text.length, notes[index]])
  })
  return n.length ? { t: text, n } : { t: text }
}

const POETRY = /^(q\d?|qm\d?|pi\d?|li\d?|qr|qc)$/
const PARAGRAPH = /^(p|m|mi|nb|pc|pmo|b)$/
const HEADING = /^(s1|s2|d)$/
const IGNORED = /^(id|ide|h|toc\d|mt\d?|ms\d?|mr|r|cl|is\d?|ip|ili\d?|ib|sp|qa)$/

function parseUsfm(source: string): { text: BookText; words: BookWords } {
  const chapters: RawVerse[][] = []
  let current: RawVerse | undefined
  let pending: Omit<Verse, 't'> = {}
  let indent = 0

  for (const chunk of source.split(/\r?\n|(?=\\v )/)) {
    const match = /^\\([a-z]+\d?)(?: (.*))?$/.exec(chunk)
    const marker = match?.[1] ?? ''
    const body = match ? (match[2] ?? '') : chunk

    if (marker === 'c') {
      chapters.push([])
      current = undefined
      pending = {}
      indent = 0
    } else if (!chapters.length || IGNORED.test(marker)) {
      continue
    } else if (HEADING.test(marker)) {
      const heading = cleanVerse(body).t
      pending.h = pending.h ? `${pending.h} · ${heading}` : heading
    } else if (marker === 'v') {
      const [, number, text] = /^(\d+)\S*\s?(.*)$/.exec(body)!
      const chapter = chapters.at(-1)!
      while (chapter.length < Number(number) - 1) chapter.push({ raw: '', verse: {} })
      current = { raw: text, verse: { ...pending, ...(indent ? { q: indent } : {}) } }
      chapter.push(current)
      pending = {}
    } else if (PARAGRAPH.test(marker)) {
      pending.p = 1
      indent = 0
      if (current && body) current.raw += ` ${body}`
    } else if (POETRY.test(marker)) {
      indent = Number(marker.replace(/\D/g, '') || 1)
      if (current) current.raw += `\n${body}`
    } else if (current) {
      // A continuation line, possibly starting with character markup such as \w.
      current.raw += ` ${chunk}`
    }
  }

  return {
    text: chapters.map((chapter) =>
      chapter.map(({ raw, verse }) => ({ ...cleanVerse(raw), ...verse })),
    ),
    words: chapters.map((chapter) => chapter.map(({ raw }) => extractWords(raw))),
  }
}

/** Writes each translation and returns the verses in which every Strong's number occurs. */
async function buildTranslations() {
  const occurrences = new Map<string, Set<string>>()
  for (const [id, source] of Object.entries(TRANSLATIONS)) {
    const zip = await download(`https://ebible.org/Scriptures/${source}_usfm.zip`, `${source}.zip`)
    const dir = `${CACHE}/${source}`
    execFileSync('unzip', ['-oq', zip, '-d', dir])
    const files = readdirSync(dir)
    for (const book of BOOKS) {
      const file = files.find((name) => name.includes(`-${book.id}`))
      if (!file) throw new Error(`${source} is missing ${book.id}`)
      const parsed = parseUsfm(readFileSync(`${dir}/${file}`, 'utf8'))
      if (parsed.text.length !== book.chapters)
        throw new Error(`${source} ${book.id}: ${parsed.text.length} chapters`)
      write(`translations/${id}/${book.id}.json`, parsed.text)
      if (id !== 'kjv') continue
      write(`words/${book.id}.json`, parsed.words)
      parsed.words.forEach((chapter, c) =>
        chapter.forEach((verse, v) =>
          verse.forEach(([, strongs]) => {
            const refs = occurrences.get(strongs) ?? new Set()
            occurrences.set(strongs, refs.add(`${book.id}.${c + 1}.${v + 1}`))
          }),
        ),
      )
    }
  }
  return occurrences
}

// ---------------------------------------------------------------- Lexicon

async function buildLexicon(occurrences: Map<string, Set<string>>) {
  const chunks = new Map<string, Record<string, LexiconEntry>>()
  for (const language of ['hebrew', 'greek']) {
    const path = await download(
      `https://raw.githubusercontent.com/openscriptures/strongs/master/${language}/strongs-${language}-dictionary.js`,
      `${language}.js`,
    )
    const source = readFileSync(path, 'utf8')
    const json = source.slice(source.indexOf('= {') + 2, source.lastIndexOf('};') + 1)
    const entries = JSON.parse(json) as Record<string, Record<string, string>>
    for (const [raw, entry] of Object.entries(entries)) {
      const id = strongsId(raw)
      const chunk = `${id[0]}${Math.floor(Number(id.slice(1)) / 100)}`
      const group = chunks.get(chunk) ?? {}
      group[id] = {
        lemma: entry.lemma ?? '',
        translit: entry.xlit ?? entry.translit ?? '',
        pronunciation: entry.pron ?? '',
        definition: (entry.strongs_def ?? entry.derivation ?? '').trim(),
        usage: (entry.kjv_def ?? '').trim(),
        refs: [...(occurrences.get(id) ?? [])],
      }
      chunks.set(chunk, group)
    }
  }
  for (const [chunk, entries] of chunks) write(`lexicon/${chunk}.json`, entries)
}

// ---------------------------------------------------------------- Cross-references

const BY_OSIS = new Map(BOOKS.map((book) => [book.osis, book.id]))

/** "John.3.16-John.3.18" → "JHN.3.16-18". Ranges that cross a chapter keep their start. */
function fromOsis(range = ''): string | undefined {
  const [start, end] = range.split('-')
  const [book, chapter, verse] = start.split('.')
  const id = BY_OSIS.get(book)
  if (!id || !verse) return undefined
  const [endBook, endChapter, endVerse] = end?.split('.') ?? []
  const sameChapter = endBook === book && endChapter === chapter
  return `${id}.${chapter}.${verse}${sameChapter ? `-${endVerse}` : ''}`
}

async function buildCrossReferences() {
  const zip = await download('https://a.openbible.info/data/cross-references.zip', 'xrefs.zip')
  execFileSync('unzip', ['-oq', zip, '-d', CACHE])
  const books = new Map<string, Map<string, [number, string][]>>()
  for (const line of readFileSync(`${CACHE}/cross_references.txt`, 'utf8').split('\n').slice(1)) {
    const [from, to, votes] = line.split('\t')
    if (Number(votes) < 3) continue
    const source = fromOsis(from)
    const target = fromOsis(to)
    if (!source || !target) continue
    const [book, chapter, verse] = source.split('.')
    const verses = books.get(book) ?? new Map<string, [number, string][]>()
    const key = `${chapter}:${verse}`
    verses.set(key, [...(verses.get(key) ?? []), [Number(votes), target]])
    books.set(book, verses)
  }
  for (const [book, verses] of books) {
    const strongest = [...verses].map(([key, list]) => [
      key,
      list
        .sort((a, b) => b[0] - a[0])
        .slice(0, 8)
        .map(([, ref]) => ref),
    ])
    write(`xrefs/${book}.json`, Object.fromEntries(strongest))
  }
}

// ---------------------------------------------------------------- Places

interface AncientPlace {
  id: string
  friendly_id: string
  types: string[]
  translation_name_counts: Record<string, number>
  identifications: { resolutions: { lonlat?: string }[] }[]
  verses?: { osis: string }[]
}

async function buildPlaces() {
  const path = await download(
    'https://raw.githubusercontent.com/openbibleinfo/Bible-Geocoding-Data/main/data/ancient.jsonl',
    'ancient.jsonl',
  )
  const places: Place[] = []
  for (const line of readFileSync(path, 'utf8').trim().split('\n')) {
    const record = JSON.parse(line) as AncientPlace
    const lonlat = record.identifications[0]?.resolutions[0]?.lonlat
    const refs = (record.verses ?? []).flatMap((verse) => fromOsis(verse.osis) ?? [])
    if (!lonlat || !refs.length) continue
    const name = record.friendly_id.replace(/ \d+$/, '')
    const [lon, lat] = lonlat.split(',').map(Number)
    const variants = Object.keys(record.translation_name_counts).filter(
      (variant) => variant.slice(0, 4) === name.slice(0, 4),
    )
    places.push({
      id: record.id,
      name: record.friendly_id,
      names: [...new Set([name, ...variants])],
      type: record.types[0] ?? 'place',
      lon: Number(lon.toFixed(4)),
      lat: Number(lat.toFixed(4)),
      refs,
    })
  }
  write('places.json', places)
}

// ---------------------------------------------------------------- Dictionary

async function buildDictionary() {
  const path = await download('https://www.ccel.org/ccel/e/easton/ebd2.xml', 'easton.xml')
  const xml = readFileSync(path, 'utf8')
  const letters = new Map<string, Record<string, string>>()
  const entry = /<term[^>]*>([^<]+)<\/term>\s*<def[^>]*>(.*?)<\/def>/gs
  for (const [, term, body] of xml.matchAll(entry)) {
    const key = term.trim().toLowerCase()
    const text = body
      .split(/<\/p>/)
      .map((paragraph) =>
        paragraph
          .replace(/<[^>]+>/g, '')
          .replace(/\s+/g, ' ')
          .trim(),
      )
      .filter(Boolean)
      .join('\n\n')
    const letter = /^[a-z]/.test(key) ? key[0] : 'a'
    letters.set(letter, { ...letters.get(letter), [key]: text })
  }
  for (const [letter, entries] of letters) write(`dictionary/${letter}.json`, entries)
}

// ---------------------------------------------------------------- Map

const REGION = { west: -12, south: 10, east: 75, north: 50 }

function inRegion(coordinates: unknown): boolean {
  const flat = (coordinates as number[]).flat(Infinity) as number[]
  for (let i = 0; i < flat.length; i += 2) {
    const [lon, lat] = [flat[i], flat[i + 1]]
    if (lon > REGION.west && lon < REGION.east && lat > REGION.south && lat < REGION.north)
      return true
  }
  return false
}

function trimToRegion(collection: GeoJSON.FeatureCollection): GeoJSON.FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: collection.features
      .filter((f) => f.geometry && 'coordinates' in f.geometry && inRegion(f.geometry.coordinates))
      .map((f) => ({
        type: 'Feature',
        properties: { name: f.properties?.name ?? '' },
        geometry: f.geometry,
      })),
  }
}

async function naturalEarth(name: string): Promise<GeoJSON.FeatureCollection> {
  const path = await download(
    `https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/${name}.geojson`,
    `${name}.geojson`,
  )
  return JSON.parse(readFileSync(path, 'utf8')) as GeoJSON.FeatureCollection
}

async function buildMap() {
  const atlas = require('world-atlas/countries-50m.json')
  const countries = feature(atlas, atlas.objects.countries) as unknown as GeoJSON.FeatureCollection
  write('geo.json', {
    countries: trimToRegion(countries),
    rivers: trimToRegion(await naturalEarth('ne_50m_rivers_lake_centerlines')),
    lakes: trimToRegion(await naturalEarth('ne_50m_lakes')),
  })
}

mkdirSync(CACHE, { recursive: true })
rmSync(OUT, { recursive: true, force: true })
await buildLexicon(await buildTranslations())
await buildCrossReferences()
await buildPlaces()
await buildDictionary()
await buildMap()
console.log('Data written to', OUT)
