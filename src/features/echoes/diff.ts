import { normalise } from '../search/match'

export interface Word {
  text: string
  /** Also present, in the same order, in the other passage. */
  shared: boolean
}

/** Marks the longest common sequence of words between two passages. */
export function compareWords(first: string, second: string): [Word[], Word[]] {
  const a = first.split(/\s+/).filter(Boolean)
  const b = second.split(/\s+/).filter(Boolean)
  const keysA = a.map(normalise)
  const keysB = b.map(normalise)
  // table[i][j] is the common length of a from i and b from j.
  const table = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0))
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      table[i][j] =
        keysA[i] && keysA[i] === keysB[j]
          ? table[i + 1][j + 1] + 1
          : Math.max(table[i + 1][j], table[i][j + 1])

  const sharedA = new Set<number>()
  const sharedB = new Set<number>()
  for (let i = 0, j = 0; i < a.length && j < b.length;) {
    if (keysA[i] && keysA[i] === keysB[j]) {
      sharedA.add(i++)
      sharedB.add(j++)
    } else if (table[i + 1][j] >= table[i][j + 1]) i++
    else j++
  }
  return [
    a.map((text, index) => ({ text, shared: sharedA.has(index) })),
    b.map((text, index) => ({ text, shared: sharedB.has(index) })),
  ]
}
