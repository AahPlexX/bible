import { useState, type MouseEvent } from 'react'
import { Link } from 'react-router'
import { loadDictionary, useResource, type TranslationId } from '../../bible/data'
import type { Place, Verse } from '../../bible/types'
import { glossaryEntry, GLOSSARY_TERMS } from '../../content/glossary'
import type { RecordOf } from '../../state/records'
import { Peek } from '../../ui/controls'
import { cx } from '../../ui/cx'
import { findTerms, segmentText, type Mark } from './segments'

type MarkData =
  | { type: 'highlight'; color: RecordOf<'highlight'>['color'] }
  | { type: 'place'; place: Place }
  | { type: 'term'; term: string }
  | { type: 'word' }

export const HIGHLIGHT_CLASS = {
  yellow: 'bg-hl-yellow',
  green: 'bg-hl-green',
  blue: 'bg-hl-blue',
  pink: 'bg-hl-pink',
  purple: 'bg-hl-purple',
}

const INLINE_BUTTON = 'print:hidden align-super font-sans text-[0.6em] font-bold text-accent px-0.5'

interface Props {
  verse: Verse
  translation: TranslationId
  highlights: RecordOf<'highlight'>[]
  places: Place[]
  /** Selected verses expose each word for original-language study. */
  wordsSelectable: boolean
  markers: boolean
  onWord: (word: string) => void
}

export function VerseText({
  verse,
  translation,
  highlights,
  places,
  wordsSelectable,
  markers,
  onWord,
}: Props) {
  const text = verse.t
  const marks: Mark<MarkData>[] = []

  for (const highlight of highlights) {
    const phrase = highlight.phrase?.translation === translation ? highlight.phrase : undefined
    marks.push({
      start: phrase?.start ?? 0,
      end: phrase?.end ?? text.length,
      data: { type: 'highlight', color: highlight.color },
    })
  }
  if (markers) {
    for (const { start, end, term } of findTerms(
      text,
      places.flatMap((place) => place.names),
    )) {
      const place = places.find((candidate) =>
        candidate.names.some((name) => name.toLowerCase() === term.toLowerCase()),
      )!
      marks.push({ start, end, data: { type: 'place', place } })
    }
    for (const { start, end, term } of findTerms(text, GLOSSARY_TERMS))
      marks.push({ start, end, data: { type: 'term', term } })
  }
  if (wordsSelectable) {
    for (const match of text.matchAll(/[\p{L}’']+/gu))
      marks.push({ start: match.index, end: match.index + match[0].length, data: { type: 'word' } })
  }

  const notes = markers ? (verse.n ?? []) : []
  const segments = segmentText(
    text,
    marks,
    notes.map(([offset]) => offset),
  )

  return (
    <>
      {segments.map((segment) => {
        const highlight = segment.marks.findLast((mark) => mark.type === 'highlight')
        const place = segment.marks.find((mark) => mark.type === 'place')
        const term = segment.marks.find((mark) => mark.type === 'term')
        const word = segment.marks.some((mark) => mark.type === 'word')
        const openWord = word ? () => onWord(segment.text) : undefined

        return (
          <span key={segment.start}>
            <span
              className={cx(
                highlight && HIGHLIGHT_CLASS[highlight.color],
                word && 'cursor-pointer rounded hover:bg-sunken',
              )}
              // The word list in the selection bar is the keyboard route to the same panel.
              onClick={openWord && ((event) => (event.stopPropagation(), openWord()))}
            >
              {place && !word ? (
                <PlacePeek place={place.place} label={segment.text} />
              ) : term && !word ? (
                <TermPeek term={term.term} label={segment.text} />
              ) : (
                segment.text
              )}
            </span>
            {notes
              .filter(([offset]) => offset === segment.end)
              .map(([, note], index) => (
                <Peek
                  key={index}
                  label="Translator note"
                  trigger={
                    // Text comes from CSS so that selection offsets match the verse text.
                    <button
                      type="button"
                      aria-label="Translator note"
                      className={cx(INLINE_BUTTON, "before:content-['*']")}
                      onClick={stop}
                    />
                  }
                >
                  <p className="mb-1 font-semibold text-muted">Translator note</p>
                  <p>{note}</p>
                </Peek>
              ))}
          </span>
        )
      })}
    </>
  )
}

const stop = (event: MouseEvent) => event.stopPropagation()

const DOTTED = 'underline decoration-dotted decoration-accent underline-offset-4'

function PlacePeek({ place, label }: { place: Place; label: string }) {
  return (
    <Peek
      label={`About ${place.name}`}
      trigger={
        <button type="button" className={cx('inline', DOTTED)} onClick={stop}>
          {label}
        </button>
      }
    >
      <p className="font-semibold">{place.name}</p>
      <p className="mb-2 text-muted capitalize">{place.type}</p>
      <Link className="font-medium text-accent underline" to={`/map?place=${place.id}`}>
        Show on map
      </Link>
    </Peek>
  )
}

function TermPeek({ term, label }: { term: string; label: string }) {
  return (
    <Peek
      label={`Definition of ${term}`}
      trigger={
        <button type="button" className={cx('inline', DOTTED)} onClick={stop}>
          {label}
        </button>
      }
    >
      <Definition term={term} />
    </Peek>
  )
}

/** Short explanation, with the longer dictionary article available on request. */
export function Definition({ term }: { term: string }) {
  const [more, setMore] = useState(false)
  const plain = glossaryEntry(term)
  const { data: article } = useResource(`dictionary:${term}`, () => loadDictionary(term))
  if (!plain && !article) return null
  return (
    <div>
      <p className="font-semibold">{term}</p>
      {plain && <p>{plain}</p>}
      {article && (
        <>
          <button
            type="button"
            className="min-h-9 font-medium text-accent underline"
            aria-expanded={more}
            onClick={() => setMore(!more)}
          >
            {more ? 'Hide' : 'Read'} dictionary article
          </button>
          {more && <p className="whitespace-pre-line">{article}</p>}
        </>
      )}
    </div>
  )
}
