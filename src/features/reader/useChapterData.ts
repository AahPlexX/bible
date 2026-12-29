import {
  loadBook,
  loadCrossReferences,
  loadEchoes,
  loadPeople,
  loadPeopleInBook,
  loadPlaces,
  useResource,
  type TranslationId,
} from '../../bible/data'
import type { Place } from '../../bible/types'
import type { NamedPerson } from './VerseText'

let placeIndex: Promise<Map<string, Place[]>> | undefined

/** Places keyed by "BOOK.chapter.verse". */
function loadPlaceIndex(): Promise<Map<string, Place[]>> {
  placeIndex ??= loadPlaces().then((places) => {
    const index = new Map<string, Place[]>()
    for (const place of places)
      for (const ref of place.refs) index.set(ref, [...(index.get(ref) ?? []), place])
    return index
  })
  placeIndex.catch(() => (placeIndex = undefined))
  return placeIndex
}

/** People mentioned in each verse of a book. God is left unmarked: it would be every other line. */
async function loadNamed(book: string): Promise<Record<string, NamedPerson[]>> {
  const [mentions, people] = await Promise.all([loadPeopleInBook(book), loadPeople()])
  return Object.fromEntries(
    Object.entries(mentions).map(([key, ids]) => [
      key,
      ids.filter((id) => !id.startsWith('god_')).map((id) => ({ id, person: people[id] })),
    ]),
  )
}

/** The chapter in each requested translation, plus the study data that decorates it. */
export function useChapterData(book: string, chapter: number, translations: TranslationId[]) {
  const texts = useResource(`${book}:${translations.join()}`, () =>
    Promise.all(translations.map((translation) => loadBook(translation, book))),
  )
  const references = useResource(`xrefs:${book}`, () => loadCrossReferences(book))
  const places = useResource('places', loadPlaceIndex)
  const people = useResource(`named:${book}`, () => loadNamed(book))
  const echoes = useResource(`echoes:${book}`, () => loadEchoes(book))

  return {
    error: texts.error,
    retry: texts.retry,
    chapters: texts.data?.map((text) => text[chapter - 1]),
    references: references.data,
    places: places.data,
    people: people.data,
    echoes: echoes.data,
  }
}
