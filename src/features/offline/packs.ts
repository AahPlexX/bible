/** Content the visitor can choose to keep on this device. */
import { BOOKS } from '../../bible/books'
import { dataUrl, lexiconChunk, TRANSLATIONS } from '../../bible/data'
import { decodeRef } from '../../bible/reference'
import type { Plan } from '../../content/plans'

/** Must match the runtime cache name in vite.config.ts. */
export const DATA_CACHE = 'bible-data'

export interface Pack {
  id: string
  name: string
  detail: string
  files: string[]
}

const perBook = (folder: string) => BOOKS.map((book) => `${folder}/${book.id}.json`)

const lexiconFiles = [
  ...new Set([
    ...Array.from({ length: 87 }, (_, index) => lexiconChunk(`H${index * 100 + 1}`)),
    ...Array.from({ length: 57 }, (_, index) => lexiconChunk(`G${index * 100 + 1}`)),
  ]),
]

const dictionaryFiles = 'abcdefghijklmnopqrstuvwyz'
  .split('')
  .map((letter) => `dictionary/${letter}.json`)

/** One file per 200 people. */
const peopleFiles = [
  'people/index.json',
  ...Array.from({ length: 16 }, (_, index) => `people/detail/${index}.json`),
]

export const PACKS: Pack[] = [
  ...TRANSLATIONS.map((translation) => ({
    id: translation.id,
    name: translation.name,
    detail: 'Text, headings and notes, about 5 MB',
    files: perBook(`translations/${translation.id}`),
  })),
  {
    id: 'study',
    name: 'Study tools',
    detail: 'Original words, references, people, speakers and dictionary, about 25 MB',
    files: [
      ...['words', 'xrefs', 'echoes', 'speakers', 'people/books'].flatMap(perBook),
      ...peopleFiles,
      ...lexiconFiles,
      ...dictionaryFiles,
    ],
  },
  {
    id: 'maps',
    name: 'Maps',
    detail: 'Places and coastlines, about 2 MB',
    files: ['geo.json', 'places.json'],
  },
]

/** The books a reading plan needs, in one translation. */
export function planPack(plan: Plan, translation: string): Pack {
  const books = new Set(plan.days.flat().map((ref) => decodeRef(ref)!.book))
  return {
    id: `plan-${plan.id}`,
    name: `Reading plan: ${plan.name}`,
    detail: `${books.size} books in ${translation.toUpperCase()}`,
    files: [...books].map((book) => `translations/${translation}/${book}.json`),
  }
}

export async function isSaved(pack: Pack): Promise<boolean> {
  const cache = await caches.open(DATA_CACHE)
  const found = await Promise.all(pack.files.map((file) => cache.match(dataUrl(file))))
  return found.every(Boolean)
}

/** `refresh` fetches every file again, to pick up corrections to a pack already saved. */
export async function savePack(pack: Pack, onProgress: (done: number) => void, refresh = false) {
  const cache = await caches.open(DATA_CACHE)
  let done = 0
  let aborted = false
  const queue = [...pack.files]
  const worker = async () => {
    for (let file = queue.pop(); file && !aborted; file = queue.pop()) {
      const url = dataUrl(file)
      try {
        if (refresh || !(await cache.match(url))) {
          // The query keeps the service worker from answering with the copy being replaced.
          const response = await fetch(refresh ? `${url}?fresh` : url, { cache: 'no-cache' })
          // Some letters or lexicon ranges have no file.
          if (response.ok) await cache.put(url, response)
          else if (response.status !== 404) throw new Error(`${response.status} for ${file}`)
        }
      } catch (error) {
        aborted = true
        throw error
      }
      onProgress(++done)
    }
  }
  // Wait for every worker, so no progress is reported after the failure.
  const results = await Promise.allSettled(Array.from({ length: 6 }, worker))
  const failure = results.find((result) => result.status === 'rejected')
  if (failure?.status === 'rejected') throw failure.reason
}

export async function removePack(pack: Pack) {
  const cache = await caches.open(DATA_CACHE)
  await Promise.all(pack.files.map((file) => cache.delete(dataUrl(file))))
}
