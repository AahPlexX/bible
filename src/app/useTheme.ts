import { useEffect } from 'react'
import { useSettings } from '../state/settings'

/** Applies the chosen theme, following the device when set to match it. */
export function useTheme(ready: boolean) {
  const { theme } = useSettings()

  useEffect(() => {
    if (!ready) return
    const dark = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      document.documentElement.dataset.theme =
        theme === 'auto' ? (dark.matches ? 'dim' : 'light') : theme
      const page = getComputedStyle(document.documentElement).getPropertyValue('--page')
      document.querySelector('meta[name=theme-color]')!.setAttribute('content', page.trim())
    }
    // Remembered so index.html can paint the right colours before the app loads.
    try {
      localStorage.setItem('bible-theme', theme)
    } catch {
      // Blocked or full storage only loses the first-paint colours; the theme still applies.
    }
    apply()
    dark.addEventListener('change', apply)
    return () => dark.removeEventListener('change', apply)
  }, [theme, ready])
}
