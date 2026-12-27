/** Exercises for recalling a verse: hidden words and shuffled phrases. */

export const STAGES = ['Read', 'A few hidden', 'Half hidden', 'Most hidden', 'All hidden'] as const

/** A small deterministic scramble, so hidden words stay put between renders. */
const scramble = (index: number) => (index * 2654435761) % 1000

/** Indexes of the words hidden at a stage. Each stage keeps what the last one hid. */
export function hiddenWords(count: number, stage: number): Set<number> {
  const order = Array.from({ length: count }, (_, index) => index).sort(
    (a, b) => scramble(a + 1) - scramble(b + 1),
  )
  return new Set(order.slice(0, Math.round((count * stage) / (STAGES.length - 1))))
}

export const bare = (word: string) => word.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')

/** Splits a verse into short phrases for reassembly. */
export function phrases(text: string, size = 4): string[] {
  const words = text.split(/\s+/).filter(Boolean)
  const length = Math.max(size, Math.ceil(words.length / 10))
  return Array.from({ length: Math.ceil(words.length / length) }, (_, index) =>
    words.slice(index * length, (index + 1) * length).join(' '),
  )
}
