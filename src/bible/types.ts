export interface Verse {
  /** Verse text. Poetry line breaks are "\n". Empty when a translation omits the verse. */
  t: string
  /** Starts a new paragraph. */
  p?: 1
  /** Poetry indent level. */
  q?: number
  /** Section heading printed before this verse. */
  h?: string
  /** Translator notes as [character offset, note]. */
  n?: [number, string][]
}

/** A book is a list of chapters, each a list of verses (index 0 is verse 1). */
export type BookText = Verse[][]

/** Original-language tagging: chapters → verses → [English words, Strong's number]. */
export type BookWords = [string, string][][][]

export interface LexiconEntry {
  lemma: string
  translit: string
  pronunciation: string
  definition: string
  usage: string
  refs: string[]
}

export interface Place {
  id: string
  name: string
  names: string[]
  type: string
  lon: number
  lat: number
  refs: string[]
}
