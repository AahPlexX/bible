export interface Query {
  phrase: string
  words: string[]
}

export const normalise = (value: string) =>
  value
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[^\p{L}\p{N}' ]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()

export function parseQuery(input: string): Query | undefined {
  const phrase = normalise(input)
  return phrase.length < 2 ? undefined : { phrase, words: phrase.split(' ') }
}

/**
 * 2 when the exact phrase appears, 1 when every word appears, 0 otherwise.
 * Words match from their start, so results arrive while a word is still being typed.
 */
export function score(text: string, { phrase, words }: Query): number {
  const haystack = ` ${normalise(text)}`
  if (haystack.includes(` ${phrase}`)) return 2
  return words.every((word) => haystack.includes(` ${word}`)) ? 1 : 0
}

/** Matches a word and its ordinary English endings: love, loves, loved, loving, loveth. */
export function wordPattern(word: string): RegExp | undefined {
  const clean = normalise(word).split(' ')[0]?.replace(/'s?$/, '')
  if (!clean || clean.length < 2) return undefined
  const stem = clean.length > 3 ? clean.replace(/(ing|eth|est|ed|es|s|e)$/, '') : clean
  return new RegExp(`(?<![\\p{L}])${stem}(?:e|es|s|d|ed|ing|eth|est|th|st)?(?![\\p{L}])`, 'giu')
}
