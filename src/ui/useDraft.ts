import { useState } from 'react'

/** Unsaved writing, kept for this tab so closing a panel or following a link does not lose it. */
export function useDraft(key: string, saved = '') {
  const storageKey = `bible-draft:${key}`
  const [value, setValue] = useState(() => sessionStorage.getItem(storageKey) ?? saved)
  const set = (next: string) => {
    setValue(next)
    if (next === saved) sessionStorage.removeItem(storageKey)
    else sessionStorage.setItem(storageKey, next)
  }
  const clear = () => sessionStorage.removeItem(storageKey)
  return [value, set, clear] as const
}
