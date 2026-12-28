import { useEffect, useRef, useState } from 'react'
import { BOOKS } from '../../bible/books'
import { dataUrl } from '../../bible/data'
import { useSettings } from '../../state/settings'
import type { SearchRequest, SearchResponse } from './search.worker'

export function booksIn(scope: string): string[] {
  return BOOKS.filter(
    (book) => scope === 'all' || [book.testament, book.division, book.id].includes(scope),
  ).map((book) => book.id)
}

/** Runs the query in a worker, debounced, and ignores answers to superseded queries. */
export function useSearch(query: string, scope: string, mode?: SearchRequest['mode']) {
  const { translation } = useSettings()
  const [response, setResponse] = useState<SearchResponse & { key: string }>()
  const worker = useRef<Worker>(null)
  const sequence = useRef(0)
  const key = `${translation}|${scope}|${query}|${mode}`

  useEffect(() => {
    worker.current = new Worker(new URL('./search.worker.ts', import.meta.url), { type: 'module' })
    return () => worker.current?.terminate()
  }, [])

  useEffect(() => {
    const id = ++sequence.current
    const timer = window.setTimeout(() => {
      const current = worker.current!
      current.onmessage = ({ data }: MessageEvent<SearchResponse>) => {
        if (data.id === sequence.current) setResponse({ ...data, key })
      }
      const source = new URL(dataUrl(`translations/${translation}`), window.location.href).href
      const request: SearchRequest = { id, query, source, books: booksIn(scope), mode }
      current.postMessage(request)
    }, 150)
    return () => window.clearTimeout(timer)
  }, [query, scope, mode, translation, key])

  return { response, stale: response?.key !== key }
}
