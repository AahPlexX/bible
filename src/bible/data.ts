import { useEffect, useState } from 'react'
import type { FeatureCollection } from 'geojson'
import type { BookText, BookWords, Echo, LexiconEntry, Person, PersonDetail, Place } from './types'

export const TRANSLATIONS = [
  { id: 'bsb', short: 'BSB', name: 'Berean Standard Bible' },
  { id: 'web', short: 'WEB', name: 'World English Bible' },
  { id: 'kjv', short: 'KJV', name: 'King James Version' },
  { id: 'asv', short: 'ASV', name: 'American Standard Version' },
] as const

export type TranslationId = (typeof TRANSLATIONS)[number]['id']

export function translationName(id: TranslationId): string {
  return TRANSLATIONS.find((translation) => translation.id === id)!.short
}

export function dataUrl(path: string): string {
  return `${import.meta.env.BASE_URL}data/${path}`
}

const cache = new Map<string, Promise<unknown>>()

function loadJson<T>(path: string): Promise<T> {
  let request = cache.get(path)
  if (!request) {
    request = fetch(dataUrl(path)).then((response) => {
      if (!response.ok) throw new Error(`Could not load ${path} (${response.status})`)
      return response.json()
    })
    // Forget failures so a retry can succeed after reconnecting.
    request.catch(() => cache.delete(path))
    cache.set(path, request)
  }
  return request as Promise<T>
}

export const loadBook = (translation: TranslationId, book: string) =>
  loadJson<BookText>(`translations/${translation}/${book}.json`)

export const loadWords = (book: string) => loadJson<BookWords>(`words/${book}.json`)

/** Keys are "chapter:verse"; values are encoded references. */
export const loadCrossReferences = (book: string) =>
  loadJson<Record<string, string[]>>(`xrefs/${book}.json`)

export const loadPlaces = () => loadJson<Place[]>('places.json')

export const lexiconChunk = (strongs: string) =>
  `lexicon/${strongs[0]}${Math.floor(Number(strongs.slice(1)) / 100)}.json`

export const loadLexicon = (strongs: string) =>
  loadJson<Record<string, LexiconEntry>>(lexiconChunk(strongs)).then(
    (chunk) => chunk[strongs] ?? Promise.reject(new Error('Not found')),
  )

export const loadDictionary = (term: string) =>
  loadJson<Record<string, string>>(`dictionary/${term[0].toLowerCase()}.json`).then(
    (letter) => letter[term.toLowerCase()],
  )

export const loadPeople = () => loadJson<Record<string, Person>>('people/index.json')

export const loadPersonDetail = (id: string, chunk: number) =>
  loadJson<Record<string, PersonDetail>>(`people/detail/${chunk}.json`).then(
    (file) => file[id] ?? Promise.reject(new Error('Not found')),
  )

/** Study files keyed by "chapter:verse". */
const loadVerseMap = <T>(folder: string, book: string) =>
  loadJson<Record<string, T>>(`${folder}/${book}.json`)

export const loadPeopleInBook = (book: string) => loadVerseMap<string[]>('people/books', book)

export const loadSpeakers = (book: string) => loadVerseMap<string[]>('speakers', book)

export const loadEchoes = (book: string) => loadVerseMap<Echo[]>('echoes', book)

export interface Geography {
  countries: FeatureCollection
  rivers: FeatureCollection
  lakes: FeatureCollection
}

export const loadGeography = () => loadJson<Geography>('geo.json')

export interface Resource<T> {
  data?: T
  error?: Error
  /** Present with an error: loads again. */
  retry?: () => void
}

/** Runs `load` whenever `key` changes. A null key loads nothing. */
export function useResource<T>(key: string | null, load: () => Promise<T>): Resource<T> {
  const [state, setState] = useState<Resource<T> & { key?: string }>({})

  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (key === null) return
    let current = true
    load().then(
      (data) => current && setState({ key, data }),
      (error: Error) =>
        current &&
        setState({
          key,
          error,
          retry: () => {
            setState({})
            setAttempt((count) => count + 1)
          },
        }),
    )
    return () => {
      current = false
    }
    // `key` identifies the request; `load` is a new closure on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, attempt])

  return state.key === key ? state : {}
}
