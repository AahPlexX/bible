import type { Draft } from '../../state/library'
import type { RecordOf } from '../../state/records'

/**
 * Takes verses from..to out of the highlights that overlap them. A part outside the span
 * keeps the colour, label and phrase of its record; the first part kept keeps its id.
 */
export function clearSpan(overlapping: RecordOf<'highlight'>[], from: number, to: number) {
  const keep: Draft<RecordOf<'highlight'>>[] = []
  const drop: string[] = []
  for (const item of overlapping) {
    const before = item.from < from
    const after = item.to > to
    if (before) keep.push({ ...item, to: from - 1 })
    if (after) keep.push({ ...item, id: before ? undefined : item.id, from: to + 1 })
    if (!before && !after) drop.push(item.id)
  }
  return { keep, drop }
}
