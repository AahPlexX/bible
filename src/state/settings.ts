import { useMemo } from 'react'
import type { TranslationId } from '../bible/data'
import { useLibrary } from './library'
import { settingsValue } from './records'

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
  speakers: boolean
  structure: boolean
  units: 'metric' | 'us' | 'imperial'
  stillness: 'off' | 'breath' | 'moments'
  /** Offer to show what was noted on a passage long ago. */
  resurface: boolean
  /** Whether new groups see this reader's checkmarks. Private unless chosen. */
  shareProgress: boolean
  narrationVolume: number
  soundscape: 'off' | 'rain' | 'stream' | 'wind' | 'chords'
  soundVolume: number
  paceSpeed: number
  paceDim: number
  /** Names of people taking turns in read-together sessions. */
  readers: string[]
  reminderDays: number[]
  reminderTime: string
  reminderPausedUntil: string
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
  speakers: false,
  structure: false,
  units: 'metric',
  stillness: 'off',
  resurface: true,
  shareProgress: false,
  narrationVolume: 1,
  soundscape: 'off',
  soundVolume: 0.4,
  paceSpeed: 20,
  paceDim: 0.55,
  readers: ['Reader 1', 'Reader 2'],
  reminderDays: [],
  reminderTime: '07:00',
  reminderPausedUntil: '',
}

const ID = 'settings'

/** Stored values get the same checks as incoming ones, so older data cannot reach a calendar or a group. */
function read(value: Record<string, unknown> | undefined): Settings {
  const { displayName, reminderDays, reminderTime, reminderPausedUntil } = settingsValue.parse(
    value ?? {},
  )
  return {
    ...DEFAULT_SETTINGS,
    ...(value as Partial<Settings>),
    displayName,
    reminderDays,
    reminderTime,
    reminderPausedUntil,
  }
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
