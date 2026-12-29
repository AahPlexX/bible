/** Transient interface state, plus the reading trail that lasts for one browser session. */
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { encodeRef, type Ref } from '../bible/reference'

export interface Selection {
  book: string
  chapter: number
  from: number
  to: number
  /** Set when the visitor dragged across part of the text. */
  phrase?: { translation: string; start: number; end: number }
  /** The dragged-across words themselves. */
  words?: string
}

export type Panel =
  | { type: 'references'; ref: Ref }
  | { type: 'words'; ref: Ref; word?: string }
  | { type: 'overview'; book: string }
  | { type: 'note'; ref: Ref; noteId?: string; dictate?: boolean }
  | { type: 'person'; id: string }
  | { type: 'memories'; ref: Ref }
  | { type: 'echo'; ref: Ref }
  | { type: 'ask'; ref: Ref }

export type Dialog = 'picker' | 'display' | 'trail' | 'copy' | 'tools' | 'sound'

interface UiState {
  selection: Selection | null
  panel: Panel | null
  dialog: Dialog | null
  /** Book the passage picker should start on. */
  pickerBook?: string
  openPicker: (book?: string) => void
  focus: boolean
  /** Controls are briefly visible during distraction-free reading. */
  recalled: boolean
  setRecalled: (recalled: boolean) => void
  /** Chapter currently at the top of the reader. */
  location: Ref | null
  toast: string
  /** Reverses whatever the notice announces. */
  undo?: () => void
  /** Saved data could not be read, or the latest change could not be written. */
  storageError: '' | 'read' | 'write'
  setStorageError: (storageError: UiState['storageError']) => void
  /** A word lit up wherever it repeats in the chapters on screen. */
  spotlight: string
  /** Speaker whose lines are being followed. */
  speaker: string
  /** The reading guide and auto-scroll are on. */
  pace: boolean
  /** The settling screen is showing. */
  still: boolean
  /** An unrelated passage held open beside the main one. */
  second: Ref | null
  split: 'narrow' | 'even' | 'wide'
  setSecond: (second: Ref | null) => void
  setSplit: (split: UiState['split']) => void
  setSpotlight: (spotlight: string) => void
  setSpeaker: (speaker: string) => void
  setPace: (pace: boolean) => void
  setStill: (still: boolean) => void
  select: (selection: Selection | null) => void
  openPanel: (panel: Panel | null) => void
  openDialog: (dialog: Dialog | null) => void
  setFocus: (focus: boolean) => void
  setLocation: (location: Ref) => void
  notify: (toast: string, undo?: () => void) => void
}

export const useUi = create<UiState>()((set) => ({
  selection: null,
  panel: null,
  dialog: null,
  focus: false,
  recalled: false,
  setRecalled: (recalled) => set({ recalled }),
  location: null,
  toast: '',
  storageError: '',
  setStorageError: (storageError) => set({ storageError }),
  spotlight: '',
  speaker: '',
  pace: false,
  still: false,
  second: null,
  split: 'even',
  setSecond: (second) => set({ second }),
  setSplit: (split) => set({ split }),
  setSpotlight: (spotlight) => set({ spotlight }),
  setSpeaker: (speaker) => set({ speaker }),
  setPace: (pace) => set({ pace }),
  setStill: (still) => set({ still }),
  select: (selection) => set({ selection }),
  openPanel: (panel) => set({ panel }),
  openDialog: (dialog) => set({ dialog, pickerBook: undefined }),
  openPicker: (pickerBook) => set({ dialog: 'picker', pickerBook }),
  setFocus: (focus) => set({ focus, selection: null, panel: null, dialog: null }),
  setLocation: (location) => set({ location }),
  notify: (toast, undo) => set({ toast, undo }),
}))

interface Trail {
  stops: string[]
  visit: (ref: Ref) => void
  clear: () => void
}

export const useTrail = create<Trail>()(
  persist(
    (set) => ({
      stops: [],
      visit: (ref) =>
        set(({ stops }) => {
          const stop = encodeRef(ref)
          return stops.at(-1) === stop ? { stops } : { stops: [...stops, stop].slice(-100) }
        }),
      clear: () => set({ stops: [] }),
    }),
    { name: 'bible-trail', storage: createJSONStorage(() => sessionStorage) },
  ),
)
