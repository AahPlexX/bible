import { loadBook, translationName, type TranslationId } from './data'
import { formatRef, type Ref } from './reference'
import type { Verse } from './types'

export interface PassageVerse extends Verse {
  number: number
}

/** The verses a reference covers; a bare chapter covers all of them. */
export async function loadPassage(translation: TranslationId, ref: Ref): Promise<PassageVerse[]> {
  const book = await loadBook(translation, ref.book)
  const verses = (book[ref.chapter - 1] ?? []).map((verse, index) => ({
    ...verse,
    number: index + 1,
  }))
  if (!ref.verse) return verses
  return verses.slice(ref.verse - 1, ref.end ?? ref.verse)
}

export interface FormatOptions {
  numbers: boolean
  headings: boolean
  citation: boolean
}

export const plainText = (verses: Verse[]) =>
  verses
    .map((verse) => verse.t.replaceAll('\n', ' '))
    .filter(Boolean)
    .join(' ')

export function formatPassage(
  verses: PassageVerse[],
  ref: Ref,
  translation: TranslationId,
  options: FormatOptions,
): string {
  let output = ''
  for (const verse of verses) {
    if (!verse.t) continue
    if (options.headings && verse.h) output += `${output ? '\n\n' : ''}${verse.h}\n`
    else if (output) output += ' '
    if (options.numbers) output += `${verse.number} `
    output += verse.t.replaceAll('\n', ' ')
  }
  if (options.citation) output += `\n— ${formatRef(ref)} (${translationName(translation)})`
  return output
}
