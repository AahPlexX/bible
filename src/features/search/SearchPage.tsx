import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Search } from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { BOOKS, DIVISIONS, findBook } from '../../bible/books'
import { dataUrl, translationName } from '../../bible/data'
import { encodeRef, formatRef, parseReference, readerPath } from '../../bible/reference'
import { useSettings } from '../../state/settings'
import { Empty } from '../../ui/controls'
import { findTerms, segmentText } from '../reader/segments'
import { parseQuery } from './match'
import type { SearchRequest, SearchResponse } from './search.worker'

function booksIn(scope: string): string[] {
  return BOOKS.filter(
    (book) => scope === 'all' || [book.testament, book.division, book.id].includes(scope),
  ).map((book) => book.id)
}

function useSearch(query: string, scope: string) {
  const { translation } = useSettings()
  const [response, setResponse] = useState<SearchResponse & { key: string }>()
  const worker = useRef<Worker>(null)
  const sequence = useRef(0)
  const key = `${translation}|${scope}|${query}`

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
      current.postMessage({ id, query, source, books: booksIn(scope) } satisfies SearchRequest)
    }, 150)
    return () => window.clearTimeout(timer)
  }, [query, scope, translation, key])

  return { response, stale: response?.key !== key }
}

export function SearchPage() {
  const [params, setParams] = useSearchParams()
  const query = params.get('q') ?? ''
  const scope = params.get('in') ?? 'all'
  const navigate = useNavigate()
  const { translation } = useSettings()
  const { response, stale } = useSearch(query, scope)
  const reference = parseReference(query)
  const terms = parseQuery(query)?.words ?? []

  const update = (name: string, value: string) => {
    const next = new URLSearchParams(params)
    next.set(name, value)
    setParams(next, { replace: true })
  }

  return (
    <div className="page">
      <h1 className="page-title">Search</h1>
      <form
        role="search"
        className="space-y-2"
        onSubmit={(event) => {
          event.preventDefault()
          if (reference) navigate(readerPath(reference))
        }}
      >
        <label className="relative block">
          <span className="sr-only">Words, phrase or reference</span>
          <Search aria-hidden="true" className="absolute top-3.5 left-3 size-4 text-muted" />
          <input
            type="search"
            className="field pl-10"
            placeholder="“quiet waters” or John 3:16"
            value={query}
            autoFocus
            enterKeyHint="search"
            onChange={(event) => update('q', event.target.value)}
          />
        </label>
        <label className="block">
          <span className="sr-only">Search within</span>
          <select
            className="field"
            value={scope}
            onChange={(event) => update('in', event.target.value)}
          >
            <option value="all">Whole Bible ({translationName(translation)})</option>
            <option value="old">Old Testament</option>
            <option value="new">New Testament</option>
            <optgroup label="Divisions">
              {DIVISIONS.map((division) => (
                <option key={division}>{division}</option>
              ))}
            </optgroup>
            <optgroup label="Single book">
              {BOOKS.map((book) => (
                <option key={book.id} value={book.id}>
                  {book.name}
                </option>
              ))}
            </optgroup>
          </select>
        </label>
      </form>

      {reference && (
        <Link
          className="card mt-4 flex items-center justify-between border-accent font-semibold"
          to={readerPath(reference)}
        >
          Go to {formatRef(reference)}
          <ArrowRight aria-hidden="true" className="size-5" />
        </Link>
      )}

      <p role="status" className="my-3 text-sm text-muted">
        {!parseQuery(query)
          ? 'Type at least two letters.'
          : stale
            ? 'Searching…'
            : response?.failed
              ? 'Search needs this translation online or saved for offline use.'
              : `${response?.total.toLocaleString()} matching verses${findBook(scope) ? ` in ${findBook(scope)!.name}` : ''}${(response?.total ?? 0) > 100 ? ', showing 100' : ''}`}
      </p>

      {parseQuery(query) && !stale && response?.total === 0 && !response.failed && (
        <Empty>Try fewer words, another spelling or a wider scope.</Empty>
      )}

      <ul className="space-y-2">
        {parseQuery(query) &&
          response?.hits.map((hit) => (
            <li key={encodeRef(hit)}>
              <Link className="card block hover:bg-sunken" to={readerPath(hit)}>
                <span className="font-semibold">{formatRef(hit)}</span>
                <span className="mt-1 block font-book">
                  <Emphasis text={hit.text} terms={terms} />
                </span>
              </Link>
            </li>
          ))}
      </ul>
    </div>
  )
}

function Emphasis({ text, terms }: { text: string; terms: string[] }) {
  const marks = findTerms(text, terms).map(({ start, end }) => ({ start, end, data: true }))
  return segmentText(text, marks).map((segment) =>
    segment.marks.length ? (
      <mark key={segment.start} className="rounded bg-hl-yellow text-ink">
        {segment.text}
      </mark>
    ) : (
      segment.text
    ),
  )
}
