import { useMemo } from 'react'
import type { TranslationId } from '../bible/data'
import { useLibrary } from './library'

export interface Settings {
  translation: TranslationId
  compare: TranslationId[]
  compareLayout: 'auto' | 'columns' | 'rows'
  theme: 'auto' | 'light' | 'paper' | 'dim' | 'contrast'
  font: 'book' | 'clean' | 'legible'
  fontSize: number
  lineHeight: number
  columnWidth: number
  verseNumbers: boolean
  headings: boolean
  markers: boolean
  prompts: boolean
  continuous: boolean
  speechRate: number
  voice: string
  displayName: string
}

export const DEFAULT_SETTINGS: Settings = {
  translation: 'bsb',
  compare: [],
  compareLayout: 'auto',
  theme: 'auto',
  font: 'book',
  fontSize: 20,
  lineHeight: 1.75,
  columnWidth: 68,
  verseNumbers: true,
  headings: true,
  markers: true,
  prompts: true,
  continuous: true,
  speechRate: 1,
  voice: '',
  displayName: '',
}

const ID = 'settings'

function read(value: Record<string, unknown> | undefined): Settings {
  return { ...DEFAULT_SETTINGS, ...(value as Partial<Settings>) }
}

export function getSettings(): Settings {
  const record = useLibrary.getState().records[ID]
  return read(record?.kind === 'settings' ? record.value : undefined)
}

export function updateSettings(change: Partial<Settings>) {
  useLibrary.getState().save({ id: ID, kind: 'settings', value: { ...getSettings(), ...change } })
}

export function useSettings(): Settings {
  const record = useLibrary((state) => state.records[ID])
  return useMemo(() => read(record?.kind === 'settings' ? record.value : undefined), [record])
}
