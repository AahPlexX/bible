import {
  loadBook,
  loadCrossReferences,
  loadPlaces,
  useResource,
  type TranslationId,
} from '../../bible/data'
import type { Place } from '../../bible/types'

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

/** The chapter in each requested translation, plus the study data that decorates it. */
export function useChapterData(book: string, chapter: number, translations: TranslationId[]) {
  const texts = useResource(`${book}:${translations.join()}`, () =>
    Promise.all(translations.map((translation) => loadBook(translation, book))),
  )
  const references = useResource(`xrefs:${book}`, () => loadCrossReferences(book))
  const places = useResource('places', loadPlaceIndex)

  return {
    error: texts.error,
    chapters: texts.data?.map((text) => text[chapter - 1]),
    references: references.data,
    places: places.data,
  }
}
