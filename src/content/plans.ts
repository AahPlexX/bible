import { BOOKS } from '../bible/books'
import { TOPICS } from './topics'

export interface Plan {
  id: string
  name: string
  description: string
  theme: 'Whole Bible' | 'New Testament' | 'Wisdom' | 'Gospels' | 'Topical' | 'Short'
  /** Each day is a list of encoded references. */
  days: string[][]
}

const chaptersOf = (...books: string[]) =>
  BOOKS.filter((book) => books.includes(book.id)).flatMap((book) =>
    Array.from({ length: book.chapters }, (_, index) => `${book.id}.${index + 1}`),
  )

/** Spreads readings over a number of days as evenly as possible. */
export function spread(readings: string[], days: number): string[][] {
  return Array.from({ length: days }, (_, day) =>
    readings.slice(
      Math.round((day * readings.length) / days),
      Math.round(((day + 1) * readings.length) / days),
    ),
  )
}

const ids = BOOKS.map((book) => book.id)
const plan = (
  id: string,
  name: string,
  theme: Plan['theme'],
  description: string,
  days: string[][],
) => ({
  id,
  name,
  theme,
  description,
  days,
})

export const PLANS: Plan[] = [
  plan('john', 'The Gospel of John', 'Short', 'One chapter a day.', spread(chaptersOf('JHN'), 21)),
  plan(
    'gospels',
    'The four Gospels',
    'Gospels',
    'The life of Jesus, four times over.',
    spread(chaptersOf('MAT', 'MRK', 'LUK', 'JHN'), 45),
  ),
  plan(
    'nt90',
    'New Testament in 90 days',
    'New Testament',
    'About three chapters a day.',
    spread(chaptersOf(...ids.slice(39)), 90),
  ),
  plan(
    'wisdom',
    'Psalms and Proverbs',
    'Wisdom',
    'Prayer and practical wisdom.',
    spread(chaptersOf('PSA', 'PRO'), 60),
  ),
  plan(
    'year',
    'Whole Bible in a year',
    'Whole Bible',
    'Genesis to Revelation in order.',
    spread(chaptersOf(...ids), 365),
  ),
  plan(
    'twoyears',
    'Whole Bible in two years',
    'Whole Bible',
    'A gentler pace.',
    spread(chaptersOf(...ids), 730),
  ),
  ...TOPICS.map((topic) => {
    const refs = topic.subtopics.flatMap((subtopic) => subtopic.refs)
    return plan(
      `topic-${topic.id}`,
      topic.name,
      'Topical',
      'Curated passages on one theme.',
      spread(refs, Math.ceil(refs.length / 2)),
    )
  }),
]

export const findPlan = (id: string) => PLANS.find((item) => item.id === id)
