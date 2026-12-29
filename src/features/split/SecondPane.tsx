/** A second, independent passage beside (or below) the main one. */
import { useRef, useState } from 'react'
import { ArrowLeftRight, ChevronLeft, ChevronRight, Columns3, Search, X } from 'lucide-react'
import { useNavigate } from 'react-router'
import { BOOKS, getBook } from '../../bible/books'
import {
  adjacentChapter,
  encodeRef,
  formatRef,
  parseReference,
  readerPath,
  type Ref,
} from '../../bible/reference'
import { useUi } from '../../state/ui'
import { IconButton } from '../../ui/Button'
import { ChapterView } from '../reader/ChapterView'
import { searchStatus, useSearch } from '../search/useSearch'

const NEXT_SIZE = { narrow: 'even', even: 'wide', wide: 'narrow' } as const

export function SecondPane({ passage }: { passage: Ref }) {
  const navigate = useNavigate()
  const { setSecond, setSplit } = useUi.getState()
  const split = useUi((state) => state.split)
  const [searching, setSearching] = useState(false)
  const text = useRef<HTMLDivElement>(null)
  const show = ({ book, chapter, verse, end }: Ref) => setSecond({ book, chapter, verse, end })
  // Second panes have no element ids, so the verse is found by its data attribute.
  const scrollToVerse = () => {
    if (passage.verse)
      text.current
        ?.querySelector(`[data-verse="${passage.verse}"]`)
        ?.scrollIntoView({ block: 'center' })
  }
  const previous = adjacentChapter(passage, -1)
  const next = adjacentChapter(passage, 1)

  const swap = () => {
    const main = useUi.getState().location
    if (!main) return
    show(main)
    navigate(readerPath(passage))
  }

  return (
    <aside
      aria-label="Second passage"
      className="no-print fixed inset-x-0 bottom-(--nav-height) z-20 flex h-(--pane-height) flex-col border-t border-line bg-page docked:top-0 docked:bottom-0 docked:left-auto docked:h-auto docked:w-(--pane-width) docked:border-t-0 docked:border-l"
    >
      <div className="@container border-b border-line bg-surface px-2 py-1">
        <div className="flex flex-wrap items-center gap-1">
          <div className="@docked:w-auto @docked:flex-1 flex w-full gap-1">
            <label className="min-w-0 flex-1">
              <span className="sr-only">Book in second pane</span>
              <select
                className="field"
                value={passage.book}
                onChange={(event) => show({ book: event.target.value, chapter: 1 })}
              >
                {BOOKS.map((book) => (
                  <option key={book.id} value={book.id}>
                    {book.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="w-20 shrink-0">
              <span className="sr-only">Chapter in second pane</span>
              <select
                className="field"
                value={passage.chapter}
                onChange={(event) =>
                  show({ book: passage.book, chapter: Number(event.target.value) })
                }
              >
                {Array.from({ length: getBook(passage.book).chapters }, (_, index) => (
                  <option key={index}>{index + 1}</option>
                ))}
              </select>
            </label>
          </div>
          <IconButton
            label="Previous chapter in second pane"
            disabled={!previous}
            onClick={() => show(previous!)}
          >
            <ChevronLeft aria-hidden="true" className="size-5" />
          </IconButton>
          <IconButton
            label="Next chapter in second pane"
            disabled={!next}
            onClick={() => show(next!)}
          >
            <ChevronRight aria-hidden="true" className="size-5" />
          </IconButton>
          <span className="@docked:hidden flex-1" />
          <IconButton
            label="Search in second pane"
            aria-expanded={searching}
            onClick={() => setSearching(!searching)}
          >
            <Search aria-hidden="true" className="size-5" />
          </IconButton>
          <IconButton label="Swap panes" onClick={swap}>
            <ArrowLeftRight aria-hidden="true" className="size-5" />
          </IconButton>
          <IconButton label="Change pane size" onClick={() => setSplit(NEXT_SIZE[split])}>
            <Columns3 aria-hidden="true" className="size-5" />
          </IconButton>
          <IconButton label="Close second pane" onClick={() => setSecond(null)}>
            <X aria-hidden="true" className="size-5" />
          </IconButton>
        </div>
      </div>
      {searching && (
        <PaneSearch
          onPick={(ref) => {
            show(ref)
            setSearching(false)
          }}
        />
      )}
      <div
        ref={text}
        className="flex-1 overflow-y-auto overscroll-contain px-4 pb-10 font-book"
        tabIndex={0}
        aria-label={`${formatRef(passage)}, second pane text`}
        role="region"
      >
        <ChapterView
          key={encodeRef(passage)}
          book={passage.book}
          chapter={passage.chapter}
          target={passage}
          onReady={scrollToVerse}
          secondary
        />
      </div>
    </aside>
  )
}

/** Jumps to a typed reference, or lists matching verses, without touching the main pane. */
function PaneSearch({ onPick }: { onPick: (ref: Ref) => void }) {
  const [query, setQuery] = useState('')
  const reference = parseReference(query)
  const { response, stale } = useSearch(reference ? '' : query, 'all')
  const hits = !reference && query.length > 1 && !stale ? (response?.hits.slice(0, 20) ?? []) : []

  return (
    <form
      role="search"
      aria-label="Search in second pane"
      className="relative border-b border-line p-2"
      onSubmit={(event) => {
        event.preventDefault()
        if (reference) onPick(reference)
      }}
    >
      <label>
        <span className="sr-only">Go to a reference or search, second pane</span>
        <input
          type="search"
          className="field"
          placeholder="Go to or search…"
          value={query}
          autoFocus
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>
      {!reference && (
        <p role="status" className="px-1 pt-1 text-sm text-muted">
          {searchStatus(query, 'all', response, stale)}
        </p>
      )}
      {hits.length > 0 && (
        <ul className="absolute inset-x-2 z-30 max-h-60 overflow-y-auto rounded-lg border border-line bg-surface shadow-xl">
          {hits.map((hit) => (
            <li key={`${hit.book}${hit.chapter}.${hit.verse}`}>
              <button
                type="button"
                className="block w-full p-2 text-left text-sm hover:bg-sunken"
                onClick={() => onPick(hit)}
              >
                <span className="font-semibold">{formatRef(hit)}</span>
                <span className="line-clamp-2 block">{hit.text}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </form>
  )
}
