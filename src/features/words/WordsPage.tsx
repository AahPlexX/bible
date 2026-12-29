/** Where a word, or an original root, is used across the whole Bible. */
import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { BOOKS, getBook } from '../../bible/books'
import { loadLexicon, useResource } from '../../bible/data'
import { decodeRef, formatRef, readerPath } from '../../bible/reference'
import { Button } from '../../ui/Button'
import { Choices, Empty, Status } from '../../ui/controls'
import { cx } from '../../ui/cx'
import { useSearch } from '../search/useSearch'
import { Excerpt } from '../study/Excerpt'
import { distribute } from './distribute'

export function WordsPage() {
  const [params, setParams] = useSearchParams()
  const strongs = params.get('strongs') ?? ''
  const word = params.get('w') ?? ''
  const lexicon = useResource(strongs ? `lexicon:${strongs}` : null, () => loadLexicon(strongs))
  const search = useSearch(strongs ? '' : word, 'all', 'spread')

  const refs = strongs ? lexicon.data?.refs : search.stale ? undefined : search.response?.refs
  const subject = strongs ? (lexicon.data?.translit ?? strongs) : word
  const failure = lexicon.error ?? (search.failed ? new Error('Search is unavailable') : undefined)

  return (
    <div className="page">
      <h1 className="page-title">Word study</h1>
      <label className="block">
        <span className="text-sm text-muted">Word to trace</span>
        <input
          type="search"
          className="field"
          placeholder="e.g. mercy"
          value={strongs ? '' : word}
          onChange={(event) => setParams({ w: event.target.value }, { replace: true })}
        />
      </label>
      {strongs && lexicon.data && (
        <p className="card mt-3">
          <span className="mr-2 font-book text-2xl">{lexicon.data.lemma}</span>
          <strong>{lexicon.data.translit}</strong> ({strongs}): {lexicon.data.definition}
        </p>
      )}
      {!subject ? (
        <p className="mt-3 text-sm text-muted">Type a word to see which books use it most.</p>
      ) : !refs ? (
        <Status error={failure} retry={lexicon.retry} />
      ) : !refs.length ? (
        <div className="mt-4">
          <Empty>No verses use “{subject}” in this translation.</Empty>
        </div>
      ) : (
        <Distribution key={subject} subject={subject} refs={refs} />
      )}
    </div>
  )
}

function Distribution({ subject, refs }: { subject: string; refs: string[] }) {
  const [order, setOrder] = useState<'most' | 'canon'>('most')
  const [book, setBook] = useState<string>()
  const [chapter, setChapter] = useState<number>()
  const { books, densest } = useMemo(() => distribute(refs), [refs])
  const max = Math.max(...books.map((item) => item.count))
  const shown = [...books].sort((a, b) =>
    order === 'most'
      ? b.count - a.count
      : BOOKS.findIndex((item) => item.id === a.book) -
        BOOKS.findIndex((item) => item.id === b.book),
  )

  const choose = (nextBook: string, nextChapter?: number) => {
    setBook(nextBook)
    setChapter(nextChapter)
    requestAnimationFrame(() => document.getElementById('cluster')?.scrollIntoView())
  }

  return (
    <>
      <p role="status" className="my-3 font-semibold">
        “{subject}” appears in {refs.length.toLocaleString()} verses across {books.length} books.
      </p>
      <h2 className="mb-1 text-lg font-semibold">Densest chapters</h2>
      <ul className="mb-4 flex flex-wrap gap-2" aria-label="Densest chapters">
        {densest.map((item) => (
          <li key={`${item.book}${item.chapter}`}>
            <Button onClick={() => choose(item.book, item.chapter)}>
              {formatRef(item)} · {item.count}
            </Button>
          </li>
        ))}
      </ul>

      {book && (
        <section id="cluster" className="card mb-4 scroll-mt-4" aria-label={getBook(book).name}>
          <h2 className="mb-2 text-lg font-semibold">{getBook(book).name} by chapter</h2>
          <ol className="grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-1">
            {Array.from({ length: getBook(book).chapters }, (_, index) => {
              const count = books.find((item) => item.book === book)!.chapters[index + 1] ?? 0
              return (
                <li key={index}>
                  <Button
                    className={cx(
                      'w-full px-0',
                      count > 0 && 'border-2 border-accent',
                      count > 2 && 'bg-hl-yellow',
                      chapter === index + 1 && 'ring-2 ring-accent',
                    )}
                    disabled={!count}
                    aria-label={`Chapter ${index + 1}, ${count} verses`}
                    aria-pressed={chapter === index + 1}
                    onClick={() => setChapter(index + 1)}
                  >
                    {/* The count is printed too, so density does not rely on colour alone. */}
                    <span className="flex flex-col items-center leading-tight">
                      {index + 1}
                      {count > 0 && <span className="text-[0.65rem] font-normal">{count}</span>}
                    </span>
                  </Button>
                </li>
              )
            })}
          </ol>
          {chapter && (
            <ul className="mt-3 space-y-2" aria-label="Matching verses">
              {refs
                .filter((ref) => ref.startsWith(`${book}.${chapter}.`))
                .map((encoded) => {
                  const ref = decodeRef(encoded)!
                  return (
                    <li key={encoded}>
                      <Link className="block rounded-lg p-2 hover:bg-sunken" to={readerPath(ref)}>
                        <span className="font-semibold">{formatRef(ref)}</span>
                        <span className="block font-book">
                          <Excerpt passage={ref} />
                        </span>
                      </Link>
                    </li>
                  )
                })}
            </ul>
          )}
        </section>
      )}

      <Choices
        label="Order books by"
        value={order}
        onChange={setOrder}
        options={[
          { value: 'most', label: 'Most uses' },
          { value: 'canon', label: 'Bible order' },
        ]}
      />
      <ul className="mt-3 space-y-1">
        {shown.map((item) => (
          <li key={item.book}>
            <button
              type="button"
              className="grid min-h-11 w-full grid-cols-[8rem_1fr_3rem] items-center gap-2 rounded-lg px-2 text-left text-sm hover:bg-sunken"
              aria-pressed={book === item.book}
              onClick={() => choose(item.book)}
            >
              <span>{getBook(item.book).name}</span>
              <span aria-hidden="true">
                <span
                  className="block h-3 rounded-full bg-accent"
                  style={{ width: `${Math.max(3, (item.count / max) * 100)}%` }}
                />
              </span>
              <span className="text-right font-semibold">{item.count}</span>
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}
