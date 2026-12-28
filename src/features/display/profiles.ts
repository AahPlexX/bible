/** Named bundles of comfort and study settings, switched in one tap. */
import { useRecords, useLibrary } from '../../state/library'
import { getSettings, updateSettings, type Settings } from '../../state/settings'
import { useUi } from '../../state/ui'

export const PROFILE_KEYS = [
  'theme',
  'font',
  'fontSize',
  'lineHeight',
  'columnWidth',
  'verseNumbers',
  'headings',
  'markers',
  'prompts',
  'continuous',
  'speakers',
  'structure',
] as const

export type ProfileValue = Pick<Settings, (typeof PROFILE_KEYS)[number]> & { focus: boolean }

const base: ProfileValue = {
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
  speakers: false,
  structure: false,
  focus: false,
}

export const BUILT_IN: { name: string; value: ProfileValue }[] = [
  {
    name: 'Quiet morning',
    value: {
      ...base,
      theme: 'paper',
      fontSize: 22,
      lineHeight: 1.9,
      columnWidth: 60,
      markers: false,
    },
  },
  {
    name: 'Deep desk study',
    value: {
      ...base,
      theme: 'light',
      font: 'clean',
      fontSize: 18,
      columnWidth: 76,
      speakers: true,
      structure: true,
    },
  },
  {
    name: 'Dim evening',
    value: {
      ...base,
      theme: 'dim',
      fontSize: 22,
      lineHeight: 2,
      markers: false,
      prompts: false,
      focus: true,
    },
  },
]

export function snapshot(): ProfileValue {
  const settings = getSettings()
  return {
    ...(Object.fromEntries(PROFILE_KEYS.map((key) => [key, settings[key]])) as ProfileValue),
    focus: useUi.getState().focus,
  }
}

export function applyProfile({ focus, ...value }: Partial<ProfileValue>) {
  updateSettings(value)
  const ui = useUi.getState()
  // Distraction-free only makes sense over the text, and toggling it closes open panels.
  const wanted = Boolean(focus) && window.location.hash.startsWith('#/read')
  if (wanted !== ui.focus) ui.setFocus(wanted)
}

export function saveProfile(name: string, id?: string) {
  useLibrary.getState().save({ id, kind: 'profile', name, value: snapshot() })
}

export const useProfiles = () => useRecords('profile').sort((a, b) => a.name.localeCompare(b.name))
