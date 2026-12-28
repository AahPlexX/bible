/** Passages held open side by side in time, each remembering its own place. */
import { create } from 'zustand'
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware'
import { encodeRef, type Ref } from '../../bible/reference'
import type { Anchor } from '../reader/anchor'

export interface Tab {
  id: string
  /** Encoded chapter. */
  ref: string
  verse?: number
  offset?: number
  /** A name the visitor chose; otherwise the passage is shown. */
  name?: string
  pinned?: boolean
}

interface Tabs {
  tabs: Tab[]
  activeId: string
  closed: Tab[]
  /** Keeps the active tab pointed at what is on screen. */
  track: (ref: Ref, anchor?: Anchor) => void
  /** Opens another passage without leaving the current one, and switches to it. */
  open: (ref: Ref) => Tab
  activate: (id: string) => Tab | undefined
  /** Returns the tab to show next, if the active one was closed. */
  close: (id: string) => Tab | undefined
  move: (id: string, step: 1 | -1) => void
  togglePin: (id: string) => void
  rename: (id: string, name: string) => void
  reopen: (id: string) => Tab | undefined
}

const newTab = (ref: Ref): Tab => ({
  id: crypto.randomUUID(),
  ref: encodeRef({ book: ref.book, chapter: ref.chapter }),
  verse: ref.verse,
})

/** Pinned tabs stay at the front. */
const arrange = (tabs: Tab[]) => [...tabs].sort((a, b) => Number(!a.pinned) - Number(!b.pinned))

/**
 * Each browser window keeps its own workspace while it is open. A new window starts
 * from whichever was saved last.
 */
const perWindow: StateStorage = {
  getItem: (name) => sessionStorage.getItem(name) ?? localStorage.getItem(name),
  setItem: (name, value) => {
    sessionStorage.setItem(name, value)
    localStorage.setItem(name, value)
  },
  removeItem: (name) => {
    sessionStorage.removeItem(name)
    localStorage.removeItem(name)
  },
}

export const useTabs = create<Tabs>()(
  persist(
    (set, get) => {
      const change = (id: string, update: (tab: Tab) => Tab) =>
        set(({ tabs }) => ({ tabs: tabs.map((tab) => (tab.id === id ? update(tab) : tab)) }))

      return {
        tabs: [],
        activeId: '',
        closed: [],
        track: (ref, anchor) => {
          const chapter = encodeRef({
            book: anchor?.book ?? ref.book,
            chapter: anchor?.chapter ?? ref.chapter,
          })
          if (!get().tabs.some((tab) => tab.id === get().activeId)) {
            const tab = newTab(ref)
            return set({ tabs: [...get().tabs, tab], activeId: tab.id })
          }
          change(get().activeId, (tab) => ({
            ...tab,
            ref: chapter,
            verse: anchor?.verse ?? ref.verse,
            offset: anchor?.offset,
          }))
        },
        open: (ref) => {
          const tab = newTab(ref)
          set(({ tabs }) => ({ tabs: [...tabs, tab], activeId: tab.id }))
          return tab
        },
        activate: (id) => {
          const tab = get().tabs.find((item) => item.id === id)
          if (tab) set({ activeId: id })
          return tab
        },
        close: (id) => {
          const { tabs, activeId, closed } = get()
          const index = tabs.findIndex((tab) => tab.id === id)
          if (index < 0 || tabs[index].pinned || tabs.length === 1) return undefined
          const remaining = tabs.filter((tab) => tab.id !== id)
          const next = id === activeId ? remaining[Math.max(0, index - 1)] : undefined
          set({
            tabs: remaining,
            activeId: next?.id ?? activeId,
            closed: [tabs[index], ...closed].slice(0, 10),
          })
          return next
        },
        move: (id, step) =>
          set(({ tabs }) => {
            const from = tabs.findIndex((tab) => tab.id === id)
            const to = from + step
            if (from < 0 || to < 0 || to >= tabs.length) return { tabs }
            const next = [...tabs]
            ;[next[from], next[to]] = [next[to], next[from]]
            return { tabs: arrange(next) }
          }),
        togglePin: (id) => {
          change(id, (tab) => ({ ...tab, pinned: !tab.pinned }))
          set(({ tabs }) => ({ tabs: arrange(tabs) }))
        },
        rename: (id, name) => change(id, (tab) => ({ ...tab, name: name.trim() || undefined })),
        reopen: (id) => {
          const tab = get().closed.find((item) => item.id === id)
          if (!tab) return undefined
          set(({ tabs, closed }) => ({
            tabs: [...tabs, tab],
            activeId: tab.id,
            closed: closed.filter((item) => item.id !== id),
          }))
          return tab
        },
      }
    },
    { name: 'bible-tabs', storage: createJSONStorage(() => perWindow) },
  ),
)
