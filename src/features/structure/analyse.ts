/** Patterns that can be read straight from the text: refrains and poetic parallel lines. */
import type { Verse } from '../../bible/types'
import { normalise } from '../search/match'

export interface Refrain {
  /** The clause as written the first time. */
  phrase: string
  verses: number[]
}

const MIN_WORDS = 4

/** Clauses of four or more words that recur in two or more verses of a chapter. */
export function findRefrains(verses: Verse[]): Refrain[] {
  const found = new Map<string, Refrain>()
  verses.forEach((verse, index) => {
    for (const raw of verse.t.split(/[.;:!?,\n“”"]+/)) {
      const phrase = raw.trim()
      const key = normalise(phrase)
      if (key.split(' ').length < MIN_WORDS) continue
      const refrain = found.get(key) ?? { phrase, verses: [] }
      if (!refrain.verses.includes(index + 1)) refrain.verses.push(index + 1)
      found.set(key, refrain)
    }
  })
  return [...found.values()].filter((refrain) => refrain.verses.length > 1)
}

/** Poetry verses written as two or more lines, where the lines answer one another. */
export function parallelVerses(verses: Verse[]): number[] {
  return verses.flatMap((verse, index) => (verse.q && verse.t.includes('\n') ? index + 1 : []))
}
