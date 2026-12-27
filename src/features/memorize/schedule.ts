/** Spaced repetition in the style of SM-2: hard verses return soon, easy ones later. */
import type { Draft } from '../../state/library'
import type { RecordOf } from '../../state/records'

export const DAY = 86_400_000

export const RATINGS = [
  { id: 'again', label: 'Forgot' },
  { id: 'hard', label: 'Hard' },
  { id: 'good', label: 'Good' },
  { id: 'easy', label: 'Easy' },
] as const

export type Rating = (typeof RATINGS)[number]['id']

export function newCard(ref: string, translation: string): Draft<RecordOf<'memory'>> {
  return {
    id: `memory:${ref}:${translation}`,
    kind: 'memory',
    ref,
    translation,
    intervalDays: 0,
    ease: 2.5,
    due: Date.now(),
    stage: 0,
  }
}

export function review(
  card: RecordOf<'memory'>,
  rating: Rating,
  now = Date.now(),
): RecordOf<'memory'> {
  if (rating === 'again')
    return { ...card, intervalDays: 0, ease: Math.max(1.3, card.ease - 0.2), due: now, stage: 0 }

  const ease = Math.max(1.3, card.ease + { hard: -0.15, good: 0, easy: 0.15 }[rating])
  const growth = { hard: 1.2, good: ease, easy: ease * 1.3 }[rating]
  const first = { hard: 1, good: 2, easy: 4 }[rating]
  const intervalDays = card.intervalDays ? Math.round(card.intervalDays * growth * 10) / 10 : first
  return { ...card, ease, intervalDays, due: now + intervalDays * DAY, stage: card.stage }
}
