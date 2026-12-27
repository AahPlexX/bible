/**
 * Everything the visitor creates is a small record with an id and a timestamp.
 * One shape means one way to save, back up, sync and merge.
 * The schemas also validate data arriving from files, links and peers.
 */
import { z } from 'zod'

const text = z.string().max(20_000)
const shortText = z.string().max(200)
const id = z.string().min(1).max(200)
const count = z.number().int().nonnegative()

const base = {
  id,
  updatedAt: count,
  deleted: z.boolean().optional(),
}

const span = {
  book: shortText,
  chapter: count,
  from: count,
  to: count,
}

export const HIGHLIGHT_COLORS = ['yellow', 'green', 'blue', 'pink', 'purple'] as const
export type HighlightColor = (typeof HIGHLIGHT_COLORS)[number]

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
    /** Earlier timestamps of this note, used to detect edits made in parallel. */
    history: z.array(count).max(30),
  }),
  z.object({
    ...base,
    kind: z.literal('bookmark'),
    ref: shortText,
    collectionId: id.optional(),
    order: z.number(),
  }),
  z.object({ ...base, kind: z.literal('collection'), name: shortText }),
  z.object({
    ...base,
    kind: z.literal('plan'),
    planId: id,
    startDate: shortText,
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
  z.object({ ...base, kind: z.literal('settings'), value: z.record(shortText, z.unknown()) }),
  z.object({
    ...base,
    kind: z.literal('group'),
    name: shortText,
    secret: id,
    planId: id,
    startDate: shortText,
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
])

export type LibraryRecord = z.infer<typeof recordSchema>
export type Kind = LibraryRecord['kind']
export type RecordOf<K extends Kind> = Extract<LibraryRecord, { kind: K }>
export type Records = Record<string, LibraryRecord>

/** Parses untrusted input, keeping only well-formed records. */
export function parseRecords(input: unknown): LibraryRecord[] {
  if (!Array.isArray(input)) return []
  return input.slice(0, 100_000).flatMap((item) => {
    const result = recordSchema.safeParse(item)
    return result.success ? [result.data] : []
  })
}
