/** Splits a passage into short, even turns for reading aloud together. */
import type { Verse } from '../../bible/types'

export interface Turn {
  reader: string
  verses: { number: number; verse: Verse }[]
}

const words = (verse: Verse) => verse.t.split(/\s+/).filter(Boolean).length

export function splitTurns(verses: Verse[], readers: string[], wordsPerTurn = 50): Turn[] {
  const names = readers.length ? readers : ['Reader']
  const turns: Turn[] = []
  let count = wordsPerTurn
  verses.forEach((verse, index) => {
    if (count >= wordsPerTurn) {
      turns.push({ reader: names[turns.length % names.length], verses: [] })
      count = 0
    }
    turns.at(-1)!.verses.push({ number: index + 1, verse })
    count += words(verse)
  })
  return turns
}
