/** Builds a few questions about a chapter from its themes, headings, speakers, people and places. */
import { decodeRef, isInRef } from '../../bible/reference'
import type { BookText, Place } from '../../bible/types'
import { OVERVIEWS } from '../../content/overviews'
import { wordPattern } from '../search/match'

export interface Question {
  prompt: string
  options: string[]
  answer: number
  /** The verse that settles it. */
  verse: number
}

export interface ChapterFacts {
  book: string
  chapter: number
  text: BookText
  /** "chapter:verse" → names speaking. */
  speakers: Record<string, string[]>
  /** "chapter:verse" → person names mentioned. */
  people: Record<string, string[]>
  places: Place[]
}

/** A repeatable shuffle, so a chapter asks the same questions each visit. */
function seeded(seed: string) {
  let state = [...seed].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, 7)
  return <T>(items: T[]): T[] => {
    const copy = [...items]
    for (let index = copy.length - 1; index > 0; index--) {
      state = (state * 1_103_515_245 + 12_345) >>> 0
      const other = state % (index + 1)
      ;[copy[index], copy[other]] = [copy[other], copy[index]]
    }
    return copy
  }
}

export function buildQuestions(facts: ChapterFacts): Question[] {
  const { book, chapter, text } = facts
  const shuffle = seeded(`${book}.${chapter}`)
  const questions: Question[] = []
  const verses = text[chapter - 1] ?? []

  const ask = (prompt: string, correct: string, wrong: string[], verse: number) => {
    const distractors = shuffle([...new Set(wrong)].filter((item) => item !== correct)).slice(0, 2)
    if (distractors.length < 2) return
    const options = shuffle([correct, ...distractors])
    questions.push({ prompt, options, answer: options.indexOf(correct), verse })
  }

  const headings = verses.flatMap((verse, index) =>
    verse.h ? { title: verse.h, verse: index + 1 } : [],
  )
  const otherHeadings = text.flatMap((other, index) =>
    index === chapter - 1 ? [] : other.flatMap((verse) => verse.h ?? []),
  )
  if (headings.length) {
    const chosen = shuffle(headings)[0]
    ask('Which of these happens in this chapter?', chosen.title, otherHeadings, chosen.verse)
  }

  const spoken = verses.flatMap((verse, index) => {
    const names = facts.speakers[`${chapter}:${index + 1}`]
    return names?.length === 1 && verse.t.length > 40 && verse.t.length < 200
      ? { name: names[0], line: verse.t.replaceAll('\n', ' '), verse: index + 1 }
      : []
  })
  if (spoken.length) {
    const chosen = shuffle(spoken)[0]
    const others = Object.values(facts.speakers).flat()
    const quote = chosen.line.replace(/[“”"]/g, '')
    ask(`Who says “${quote}”?`, chosen.name, [...others, 'Moses', 'David', 'Paul'], chosen.verse)
  }

  const mentioned = (map: (key: string) => string[]) =>
    verses.flatMap((_, index) =>
      map(`${chapter}:${index + 1}`).map((name) => ({ name, verse: index + 1 })),
    )
  const appearing = (
    prompt: string,
    here: { name: string; verse: number }[],
    anywhere: string[],
  ) => {
    if (!here.length) return
    const present = new Set(here.map((item) => item.name))
    const chosen = shuffle(here)[0]
    ask(
      prompt,
      chosen.name,
      anywhere.filter((name) => !present.has(name)),
      chosen.verse,
    )
  }

  appearing(
    'Which of these people appears in this chapter?',
    mentioned((key) => facts.people[key] ?? []),
    Object.values(facts.people).flat(),
  )
  // A place's refs can be verse ranges ("GEN.12.1-3"), so compare decoded spans, not strings.
  const placesIn = (key: string) => {
    const verse = Number(key.split(':')[1])
    return facts.places
      .filter((place) =>
        place.refs.some((encoded) => {
          const ref = decodeRef(encoded)
          return ref?.book === book && ref.chapter === chapter && isInRef(ref, verse)
        }),
      )
      .map((place) => place.name)
  }
  appearing(
    'Which of these places is mentioned in this chapter?',
    mentioned(placesIn),
    facts.places
      .filter((place) => place.refs.some((ref) => ref.startsWith(`${book}.`)))
      .map((place) => place.name),
  )

  // Ask about a theme only when a verse here names it, so there is something to point to.
  const namedAt = (theme: string) => {
    const pattern = wordPattern(theme)!
    return verses.findIndex((verse) => verse.t.search(pattern) >= 0) + 1
  }
  const named = (OVERVIEWS[book]?.themes ?? []).flatMap((theme) => {
    const verse = namedAt(theme)
    return verse ? { theme, verse } : []
  })
  if (named.length) {
    const chosen = shuffle(named)[0]
    const elsewhere = Object.values(OVERVIEWS)
      .flatMap((overview) => overview.themes)
      .filter((theme) => !namedAt(theme))
    ask('Which of these themes does this chapter speak of?', chosen.theme, elsewhere, chosen.verse)
  }

  if (headings.length > 2) {
    const first = headings[0]
    ask(
      'Which of these comes first in the chapter?',
      first.title,
      headings.slice(1).map((heading) => heading.title),
      first.verse,
    )
  }
  return questions.slice(0, 5)
}
