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
