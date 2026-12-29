/** What the room sees: verses one at a time. Notes and talking points are never included. */
import type { TranslationId } from '../../bible/data'
import { loadPassage } from '../../bible/passage'
import { decodeRef, formatRef } from '../../bible/reference'
import type { RecordOf } from '../../state/records'

export interface Slide {
  /** Which queued item this belongs to. */
  item: number
  caption: string
  text: string
}

export type QueueItem = { ref: string } | { title: string }

export function queueFromLesson(lesson: RecordOf<'lesson'>): QueueItem[] {
  return lesson.blocks.flatMap((block): QueueItem[] => {
    if (block.type === 'passage' && block.ref)
      return decodeRef(block.ref) ? [{ ref: block.ref }] : []
    if (block.type === 'point' || !block.text.trim()) return []
    return [{ title: block.text }]
  })
}

export async function buildSlides(
  queue: QueueItem[],
  translation: TranslationId,
): Promise<Slide[]> {
  const slides = await Promise.all(
    queue.map(async (entry, item): Promise<Slide[]> => {
      if ('title' in entry) return [{ item, caption: '', text: entry.title }]
      const ref = decodeRef(entry.ref)
      if (!ref) return []
      const verses = await loadPassage(translation, ref)
      return verses
        .filter((verse) => verse.t)
        .map((verse) => ({
          item,
          caption: formatRef({ book: ref.book, chapter: ref.chapter, verse: verse.number }),
          text: verse.t,
        }))
    }),
  )
  return slides.flat()
}
