/**
 * Everything the visitor creates is a small record with an id and a timestamp.
 * One shape means one way to save, back up, sync and merge.
 * The schemas also validate data arriving from files, links and peers.
 */
import { z } from 'zod'
import { HIGHLIGHT_COLORS, HISTORY_LIMIT, PRAYER_KINDS, RELATIONS } from './constants'

const DAY = 86_400_000
const text = z.string().max(20_000)
const shortText = z.string().max(200)
// "__proto__" would replace the prototype of the records map instead of adding a record.
const id = z
  .string()
  .min(1)
  .max(200)
  .refine((value) => value !== '__proto__')
const count = z.number().int().nonnegative()
/** A clock running far ahead must not let its edits win every merge. */
const timestamp = count.transform((time) => Math.min(time, Date.now() + DAY))
/** A real calendar date written YYYY-MM-DD; anything else breaks a schedule. */
const calendarDate = z.string().refine((value) => {
  const date = new Date(`${value}T12:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
})

const base = {
  id,
  createdAt: timestamp.optional(),
  updatedAt: timestamp,
  deleted: z.boolean().optional(),
  /** Earlier timestamps of a record the visitor writes by hand. */
  history: z.array(count).max(HISTORY_LIMIT).optional(),
}

/** Who may see an item. Absent means private. */
const visibility = z.union([
  z.object({ to: z.literal('group'), groupId: id }),
  z.object({ to: z.literal('link') }),
])
export type Visibility = z.infer<typeof visibility> | undefined
/** When the choice of visibility was last made, so a stale copy cannot undo it. */
const sharing = { visibility: visibility.optional(), visibilityAt: timestamp.optional() }

/** Settings that reach a calendar file or other members are checked; the rest pass through. */
export const settingsValue = z.looseObject({
  // A group receives the name as an author, which has the same limit as any other author.
  displayName: shortText.catch(''),
  reminderDays: z.array(z.number().int().min(0).max(6)).max(7).catch([]),
  reminderTime: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
    .catch('07:00'),
  reminderPausedUntil: z.union([z.literal(''), calendarDate]).catch(''),
})

const lessonBlock = z.object({
  id,
  type: z.enum(['heading', 'passage', 'point', 'question']),
  text,
  ref: shortText.optional(),
})
export type LessonBlock = z.infer<typeof lessonBlock>

const diagramLine = z.object({
  text,
  indent: z.number().int().min(0).max(8),
  relation: z.enum(RELATIONS).optional(),
})
export type DiagramLine = z.infer<typeof diagramLine>

const span = {
  book: shortText,
  chapter: count,
  from: count,
  to: count,
}

export const recordSchema = z.discriminatedUnion('kind', [
  z.object({
    ...base,
    ...span,
    kind: z.literal('highlight'),
    color: z.enum(HIGHLIGHT_COLORS),
    label: shortText,
    /** Character offsets apply only to the translation they were made in. */
    phrase: z.object({ translation: shortText, start: count, end: count }).optional(),
  }),
  z.object({
    ...base,
    ...span,
    kind: z.literal('note'),
    text,
    prompt: shortText.optional(),
    ...sharing,
    /** Earlier timestamps of this note, used to detect edits made in parallel. */
    history: z.array(count).max(HISTORY_LIMIT),
  }),
  z.object({
    ...base,
    kind: z.literal('bookmark'),
    ref: shortText,
    collectionId: id.optional(),
    order: z.number(),
    note: text.optional(),
  }),
  z.object({
    ...base,
    kind: z.literal('collection'),
    name: shortText,
    intro: text.optional(),
    ...sharing,
  }),
  z.object({
    ...base,
    kind: z.literal('plan'),
    planId: id,
    startDate: calendarDate,
    daysPerWeek: z.number().int().min(1).max(7),
  }),
  z.object({ ...base, kind: z.literal('planDone'), planId: id, day: count }),
  z.object({
    ...base,
    kind: z.literal('memory'),
    ref: shortText,
    translation: shortText,
    intervalDays: z.number().nonnegative(),
    ease: z.number(),
    due: count,
    stage: count,
  }),
  z.object({ ...base, kind: z.literal('position'), ref: shortText, device: id }),
  z.object({ ...base, kind: z.literal('settings'), value: settingsValue }),
  z.object({
    ...base,
    kind: z.literal('group'),
    name: shortText,
    secret: id,
    planId: id,
    startDate: calendarDate,
    /** Read quietly: others do not see this member's checkmarks. */
    quiet: z.boolean().optional(),
  }),
  z.object({
    ...base,
    kind: z.literal('comment'),
    groupId: id,
    day: count,
    author: shortText,
    text,
    parentId: id.optional(),
  }),
  z.object({
    ...base,
    kind: z.literal('groupProgress'),
    groupId: id,
    author: shortText,
    day: count,
  }),
  z.object({
    ...base,
    kind: z.literal('question'),
    groupId: id,
    ref: shortText,
    author: shortText,
    text,
  }),
  z.object({
    ...base,
    kind: z.literal('answer'),
    groupId: id,
    questionId: id,
    author: shortText,
    viewpoint: shortText,
    text,
  }),
  /** A copy of a private item that its owner chose to show one group. */
  z.object({
    ...base,
    kind: z.literal('shared'),
    groupId: id,
    ref: shortText,
    author: shortText,
    text,
  }),
  z.object({
    ...base,
    kind: z.literal('profile'),
    name: shortText,
    value: z.record(shortText, z.unknown()),
  }),
  z.object({
    ...base,
    kind: z.literal('lesson'),
    title: shortText,
    blocks: z.array(lessonBlock).max(500),
  }),
  z.object({
    ...base,
    kind: z.literal('diagram'),
    ref: shortText,
    translation: shortText,
    lines: z.array(diagramLine).max(500),
  }),
  z.object({
    ...base,
    kind: z.literal('prayer'),
    category: z.enum(PRAYER_KINDS),
    text,
    refs: z.array(shortText).max(50),
    followUps: z.array(z.object({ at: count, text, milestone: z.boolean() })).max(200),
  }),
  z.object({
    ...base,
    kind: z.literal('milestone'),
    name: shortText,
    month: z.number().int().min(1).max(12),
    day: z.number().int().min(1).max(31),
    ref: shortText,
  }),
  /** Marks a chapter the visitor has spent time in. */
  z.object({ ...base, kind: z.literal('visit'), ref: shortText }),
  z.object({
    ...base,
    kind: z.literal('customPlan'),
    name: shortText,
    description: text,
    days: z.array(z.array(shortText).max(50)).max(1000),
  }),
])

export type LibraryRecord = z.infer<typeof recordSchema>
export type Kind = LibraryRecord['kind']
export type RecordOf<K extends Kind> = Extract<LibraryRecord, { kind: K }>
export type Records = Record<string, LibraryRecord>

/** Notes and collections are the two kinds that can be shared with a group or by link. */
export const isShareable = (
  record: LibraryRecord,
): record is RecordOf<'note'> | RecordOf<'collection'> =>
  record.kind === 'note' || record.kind === 'collection'

/** Parses untrusted input, keeping only well-formed records. */
export function parseRecords(input: unknown): LibraryRecord[] {
  if (!Array.isArray(input)) return []
  return input.slice(0, 100_000).flatMap((item) => {
    const result = recordSchema.safeParse(item)
    return result.success ? [result.data] : []
  })
}
