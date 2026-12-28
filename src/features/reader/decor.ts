import type { ReactNode } from 'react'

/** What one study aid adds to the presentation of one verse. */
export interface Decoration {
  className?: string
  /** Shown before the verse, outside its selectable text. */
  before?: ReactNode
  /** Small markers after the verse. */
  after?: ReactNode
  /** Phrases to underline inside the verse. */
  phrases?: string[]
}

export type Decorate = (verse: number) => Decoration

export const NONE: Decorate = () => ({})
