/**
 * Fixed choices used by both the interface and the record schemas. Kept apart from
 * the schemas so that showing a colour picker does not load the validator.
 */
export const HIGHLIGHT_COLORS = ['yellow', 'green', 'blue', 'pink', 'purple'] as const
export type HighlightColor = (typeof HIGHLIGHT_COLORS)[number]

export const RELATIONS = [
  'Main idea',
  'Because',
  'So that',
  'Therefore',
  'But',
  'If',
  'Promise',
  'Example',
] as const

export const PRAYER_KINDS = ['prayer', 'intention', 'gratitude'] as const

/** Earlier timestamps kept per record, so an older copy edited elsewhere is recognised as an ancestor. */
export const HISTORY_LIMIT = 100

/** Kinds the visitor writes by hand. Only these keep history, and an edit on two devices keeps both. */
export const AUTHORED_KINDS: ReadonlySet<string> = new Set([
  'note',
  'collection',
  'bookmark',
  'highlight',
  'prayer',
  'lesson',
  'diagram',
  'customPlan',
])

/** shortcut: one cap for files (bytes) and peer messages (characters), under trystero's 256 MiB receive limit; raise it if a full library is refused. */
export const MAX_TRANSFER = 50_000_000
