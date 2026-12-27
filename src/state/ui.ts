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
}

export type Panel =
  | { type: 'references'; ref: Ref }
  | { type: 'words'; ref: Ref; word?: string }
  | { type: 'overview'; book: string }
  | { type: 'note'; ref: Ref; noteId?: string }

export type Dialog = 'picker' | 'display' | 'trail' | 'copy'

interface UiState {
  selection: Selection | null
  panel: Panel | null
  dialog: Dialog | null
  focus: boolean
  /** Controls are briefly visible during distraction-free reading. */
  recalled: boolean
  setRecalled: (recalled: boolean) => void
  /** Chapter currently at the top of the reader. */
  location: Ref | null
  toast: string
  select: (selection: Selection | null) => void
  openPanel: (panel: Panel | null) => void
  openDialog: (dialog: Dialog | null) => void
  setFocus: (focus: boolean) => void
  setLocation: (location: Ref) => void
  notify: (toast: string) => void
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
  select: (selection) => set({ selection }),
  openPanel: (panel) => set({ panel }),
  openDialog: (dialog) => set({ dialog }),
  setFocus: (focus) => set({ focus, selection: null, panel: null, dialog: null }),
  setLocation: (location) => set({ location }),
  notify: (toast) => set({ toast }),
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
