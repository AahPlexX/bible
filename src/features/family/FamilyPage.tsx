/** Reading together at home: a simple summary, shared turns and something to talk about. */
import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useSearchParams } from 'react-router'
import { getBook } from '../../bible/books'
import { loadBook, useResource } from '../../bible/data'
import { adjacentChapter, decodeRef, encodeRef, formatRef, type Ref } from '../../bible/reference'
import { BOOKS_FOR_CHILDREN, CHAPTERS_FOR_CHILDREN, FAMILY_QUESTIONS } from '../../content/family'
import { updateSettings, useSettings } from '../../state/settings'
import { Button } from '../../ui/Button'
import { Status } from '../../ui/controls'
import { cx } from '../../ui/cx'
import { splitTurns } from './turns'

const TONES = [
  'border-hl-blue',
  'border-hl-pink',
  'border-hl-green',
  'border-hl-purple',
  'border-hl-yellow',
]

export function FamilyPage() {
  const [params, setParams] = useSearchParams()
  const ref = decodeRef(params.get('ref') ?? '') ?? { book: 'LUK', chapter: 15 }
  const show = (next: Ref) => setParams({ ref: encodeRef(next) }, { replace: true })
  return (
    <Reading
      key={encodeRef(ref)}
      passage={{ book: ref.book, chapter: ref.chapter }}
      onShow={show}
    />
  )
}

function Reading({ passage, onShow }: { passage: Ref; onShow: (ref: Ref) => void }) {
  const { translation, readers } = useSettings()
  const { data, error, retry } = useResource(`${translation}:${passage.book}`, () =>
    loadBook(translation, passage.book),
  )
  const [question, setQuestion] = useState<number>()
  // Each step remounts this view, so the new heading takes the focus the old buttons lost.
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus(), [])
  const verses = data?.[passage.chapter - 1] ?? []
  const summary = CHAPTERS_FOR_CHILDREN[`${passage.book}.${passage.chapter}`]
  const headings = verses.flatMap((verse) => verse.h ?? [])
  const names = readers.filter((name) => name.trim())
  const previous = adjacentChapter(passage, -1)
  const next = adjacentChapter(passage, 1)

  return (
    <div className="page space-y-4">
      <h1 className="page-title">Family reading</h1>
      <div className="flex items-center justify-between gap-2">
        <Button disabled={!previous} onClick={() => onShow(previous!)}>
          <ChevronLeft aria-hidden="true" className="size-4" /> Previous
        </Button>
        <h2 ref={heading} tabIndex={-1} className="font-book text-xl font-semibold">
          {formatRef(passage)}
        </h2>
        <Button disabled={!next} onClick={() => onShow(next!)}>
          Next <ChevronRight aria-hidden="true" className="size-4" />
        </Button>
      </div>

      <section className="card" aria-label="For younger listeners">
        <p className="text-xs font-bold text-muted uppercase">For younger listeners</p>
        <p className="text-lg">{summary ?? BOOKS_FOR_CHILDREN[passage.book]}</p>
        {!summary && headings.length > 0 && (
          <p className="mt-1 text-sm text-muted">
            In this part of {getBook(passage.book).name}: {headings.join(', ')}.
          </p>
        )}
      </section>

      <label className="block">
        <span className="text-sm text-muted">Who is reading? Separate names with commas.</span>
        <input
          className="field"
          defaultValue={readers.join(', ')}
          onBlur={(event) =>
            updateSettings({
              readers: event.target.value
                .split(',')
                .map((name) => name.trim())
                .filter(Boolean)
                .slice(0, 8),
            })
          }
        />
      </label>

      {!data ? (
        <Status error={error} retry={retry} />
      ) : (
        <ol className="space-y-3" aria-label="Reading turns">
          {splitTurns(verses, names).map((turn, index) => (
            <li
              key={index}
              className={cx(
                'border-l-4 pl-3',
                TONES[Math.max(0, names.indexOf(turn.reader)) % TONES.length],
              )}
            >
              <p className="text-sm font-bold text-muted">{turn.reader}</p>
              <p className="font-book text-xl leading-relaxed">
                {turn.verses.map(({ number, verse }) => (
                  <span key={number}>
                    <sup className="mr-0.5 font-sans text-muted">{number}</sup>
                    {verse.t}{' '}
                  </span>
                ))}
              </p>
            </li>
          ))}
        </ol>
      )}

      <section className="card space-y-2" aria-label="Talk about it">
        <h2 className="font-semibold">Talk about it</h2>
        {question !== undefined && (
          <p role="status" className="font-book text-lg">
            {FAMILY_QUESTIONS[question]}
          </p>
        )}
        <Button
          onClick={() =>
            setQuestion(((question ?? passage.chapter - 1) + 1) % FAMILY_QUESTIONS.length)
          }
        >
          {question === undefined ? 'Show a question' : 'Another question'}
        </Button>
      </section>
    </div>
  )
}
