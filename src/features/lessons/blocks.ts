/** Reordering a lesson outline. Moving a heading carries its whole section with it. */
import type { LessonBlock } from '../../state/records'

/** Splits an outline into sections: each heading with what follows, plus any opening blocks. */
export function sections(blocks: LessonBlock[]): LessonBlock[][] {
  const result: LessonBlock[][] = []
  for (const block of blocks) {
    if (block.type === 'heading' || !result.length) result.push([])
    result.at(-1)!.push(block)
  }
  return result
}

function swap<T>(items: T[], from: number, to: number): T[] {
  if (from < 0 || to < 0 || to >= items.length) return items
  const next = [...items]
  ;[next[from], next[to]] = [next[to], next[from]]
  return next
}

export function moveBlock(blocks: LessonBlock[], index: number, step: 1 | -1): LessonBlock[] {
  if (blocks[index].type !== 'heading') return swap(blocks, index, index + step)
  const groups = sections(blocks)
  const from = groups.findIndex((group) => group[0].id === blocks[index].id)
  return swap(groups, from, from + step).flat()
}
