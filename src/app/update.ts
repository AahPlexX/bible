/** A newer version waits until the reader asks for it. */
import { registerSW } from 'virtual:pwa-register'
import { create } from 'zustand'

export const useUpdate = create<{ waiting: boolean }>()(() => ({ waiting: false }))

/** Where the version last seen is kept, so its notes are not shown twice. */
export const SEEN_VERSION = 'bible-version'

let apply: ((reload?: boolean) => Promise<void>) | undefined

export function watchForUpdates() {
  apply = registerSW({
    immediate: true,
    onNeedRefresh: () => useUpdate.setState({ waiting: true }),
    onRegisteredSW: (_url, registration) => {
      if (!registration) return
      // An app left open would otherwise not look again until it is reloaded.
      const check = () => {
        if (!document.hidden && navigator.onLine) registration.update().catch(() => {})
      }
      document.addEventListener('visibilitychange', check)
      window.setInterval(check, 60 * 60 * 1000)
    },
  })
}

export function rememberVersion(version: string) {
  try {
    localStorage.setItem(SEEN_VERSION, version)
  } catch {
    // Without storage the notice returns next visit, which is harmless.
  }
}

/** Switches to the waiting version and reloads. */
export const applyUpdate = () => apply?.(true)
