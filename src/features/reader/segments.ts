export interface Mark<T> {
  start: number
  end: number
  data: T
}

export interface Segment<T> {
  start: number
  end: number
  text: string
  marks: T[]
}

/**
 * Cuts text wherever a mark starts or ends, or at an extra break point, so that
 * overlapping highlights, place names and words can each be rendered once.
 */
export function segmentText<T>(
  text: string,
  marks: Mark<T>[],
  breaks: number[] = [],
): Segment<T>[] {
  const points = [0, text.length, ...breaks, ...marks.flatMap((mark) => [mark.start, mark.end])]
  const cuts = [...new Set(points.filter((point) => point >= 0 && point <= text.length))].sort(
    (a, b) => a - b,
  )
  return cuts.slice(0, -1).map((start, index) => {
    const end = cuts[index + 1]
    return {
      start,
      end,
      text: text.slice(start, end),
      marks: marks
        .filter((mark) => mark.start <= start && mark.end >= end)
        .map((mark) => mark.data),
    }
  })
}

const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Compiled patterns by their term list: the same glossary is searched in every verse. */
const patterns = new Map<string, RegExp>()

/** Positions of any of the terms as whole words, longest term first. */
export function findTerms(
  text: string,
  terms: string[],
): { start: number; end: number; term: string }[] {
  if (!terms.length) return []
  const key = terms.join('\n')
  let pattern = patterns.get(key)
  if (!pattern) {
    const alternatives = [...terms].sort((a, b) => b.length - a.length).map(escape)
    pattern = new RegExp(`(?<![\\p{L}])(?:${alternatives.join('|')})(?![\\p{L}])`, 'giu')
    patterns.set(key, pattern)
  }
  return [...text.matchAll(pattern)].map((match) => ({
    start: match.index,
    end: match.index + match[0].length,
    term: match[0],
  }))
}
