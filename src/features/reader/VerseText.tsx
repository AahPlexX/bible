import { useState, type MouseEvent, type ReactNode } from 'react'
import { Link } from 'react-router'
import { loadDictionary, useResource, type TranslationId } from '../../bible/data'
import type { Person, Place, Verse } from '../../bible/types'
import { glossaryEntry, GLOSSARY_TERMS } from '../../content/glossary'
import type { RecordOf } from '../../state/records'
import { useUi } from '../../state/ui'
import { Peek, Status } from '../../ui/controls'
import { cx } from '../../ui/cx'
import { MeasurePeek } from '../measures/MeasurePeek'
import { findMeasures, type FoundMeasure } from '../measures/measures'
import { wordPattern } from '../search/match'
import { findTerms, segmentText, type Mark } from './segments'

export interface NamedPerson {
  id: string
  person: Person
}

type MarkData =
  | { type: 'highlight'; color: RecordOf<'highlight'>['color'] }
  | { type: 'person'; id: string }
  | { type: 'place'; place: Place }
  | { type: 'measure'; found: FoundMeasure }
  | { type: 'term'; term: string }
  | { type: 'word' }
  | { type: 'spotlight' }
  | { type: 'phrase' }
  | { type: 'quotation' }
  | { type: 'pointer' }

export const HIGHLIGHT_CLASS = {
  yellow: 'bg-hl-yellow',
  green: 'bg-hl-green',
  blue: 'bg-hl-blue',
  pink: 'bg-hl-pink',
  purple: 'bg-hl-purple',
}

const INLINE_BUTTON =
  'print:hidden -my-1.5 inline-flex size-6 items-center justify-center align-super font-sans text-[0.6em] font-bold text-accent'
const DOTTED = 'underline decoration-dotted decoration-accent underline-offset-4'

/** Names are frequent, so their underline is quieter. */
const NAMED = 'underline decoration-dotted decoration-muted/60 underline-offset-4'

const stop = (event: MouseEvent) => event.stopPropagation()

interface Props {
  verse: Verse
  translation: TranslationId
  highlights: RecordOf<'highlight'>[]
  places: Place[]
  people: NamedPerson[]
  /** Selected verses expose each word for original-language study. */
  wordsSelectable: boolean
  markers: boolean
  /** Word to light up wherever it repeats. */
  spotlight: string
  /** Phrases to underline, such as refrains. */
  phrases: string[]
  /** The words quoted from an earlier writing. */
  quoted?: [start: number, end: number]
  /** Words a live host is pointing at. */
  pointer?: string
  onWord: (word: string) => void
}

function findMarks(props: Props): Mark<MarkData>[] {
  const { verse, translation, highlights, places, people, markers, spotlight, phrases } = props
  const text = verse.t
  const marks: Mark<MarkData>[] = []
  const add = (start: number, end: number, data: MarkData) => marks.push({ start, end, data })

  for (const highlight of highlights) {
    const phrase = highlight.phrase?.translation === translation ? highlight.phrase : undefined
    add(phrase?.start ?? 0, phrase?.end ?? text.length, {
      type: 'highlight',
      color: highlight.color,
    })
  }
  if (markers) {
    for (const { id, person } of people)
      for (const { start, end, term } of findTerms(text, [person.name, ...(person.aka ?? [])]))
        // Names are capitalised, which keeps the word "on" from matching a man called On.
        if (term[0] === term[0].toUpperCase()) add(start, end, { type: 'person', id })
    for (const { start, end, term } of findTerms(
      text,
      places.flatMap((place) => place.names),
    )) {
      const place = places.find((candidate) =>
        candidate.names.some((name) => name.toLowerCase() === term.toLowerCase()),
      )!
      add(start, end, { type: 'place', place })
    }
    for (const found of findMeasures(text)) add(found.start, found.end, { type: 'measure', found })
    for (const { start, end, term } of findTerms(text, GLOSSARY_TERMS))
      add(start, end, { type: 'term', term })
  }
  if (props.wordsSelectable)
    for (const match of text.matchAll(/[\p{L}’']+/gu))
      add(match.index, match.index + match[0].length, { type: 'word' })

  const pattern = spotlight ? wordPattern(spotlight) : undefined
  if (pattern)
    for (const match of text.matchAll(pattern))
      add(match.index, match.index + match[0].length, { type: 'spotlight' })
  for (const { start, end } of findTerms(text, phrases)) add(start, end, { type: 'phrase' })
  if (markers && props.quoted) add(...props.quoted, { type: 'quotation' })
  const at = props.pointer ? text.indexOf(props.pointer) : -1
  if (at >= 0) add(at, at + props.pointer!.length, { type: 'pointer' })

  return marks
}

export function VerseText(props: Props) {
  const { verse, onWord } = props
  const notes = props.markers ? (verse.n ?? []) : []
  const segments = segmentText(
    verse.t,
    findMarks(props),
    notes.map(([offset]) => offset),
  )

  return (
    <>
      {segments.map((segment) => {
        const find = <T extends MarkData['type']>(type: T) =>
          segment.marks.find((mark): mark is Extract<MarkData, { type: T }> => mark.type === type)
        const highlight = segment.marks.findLast((mark) => mark.type === 'highlight')
        // A name, place, measure or term keeps its own button in a selected verse.
        const explained = find('person') ?? find('place') ?? find('measure') ?? find('term')
        const word = explained ? undefined : find('word')
        const openWord = word ? () => onWord(segment.text) : undefined

        return (
          <span key={segment.start}>
            <span
              className={cx(
                highlight && HIGHLIGHT_CLASS[highlight.color],
                word && 'cursor-pointer rounded hover:bg-sunken',
                find('pointer') && 'rounded bg-hl-yellow',
                find('spotlight') && 'rounded bg-accent/25 font-semibold',
                find('phrase') && 'underline decoration-muted decoration-wavy underline-offset-4',
                find('quotation') &&
                  'underline decoration-accent/60 decoration-1 underline-offset-4',
              )}
              // The word list in the selection bar is the keyboard route to the same panel.
              onClick={openWord && ((event) => (event.stopPropagation(), openWord()))}
            >
              {word ? segment.text : <Annotated text={segment.text} find={find} />}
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

/** Wraps a stretch of text in the single most specific explanation available for it. */
function Annotated({
  text,
  find,
}: {
  text: string
  find: <T extends MarkData['type']>(type: T) => Extract<MarkData, { type: T }> | undefined
}): ReactNode {
  const person = find('person')
  if (person)
    return (
      <button
        type="button"
        className={cx('inline', NAMED)}
        onClick={(event) => {
          stop(event)
          useUi.getState().openPanel({ type: 'person', id: person.id })
        }}
      >
        {text}
      </button>
    )
  const place = find('place')
  if (place) return <PlacePeek place={place.place} label={text} />
  const measure = find('measure')
  if (measure) return <MeasurePeek found={measure.found} label={text} />
  const term = find('term')
  if (term) return <TermPeek term={term.term} label={text} />
  return text
}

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
  const {
    data: article,
    error,
    retry,
  } = useResource(`dictionary:${term}`, () => loadDictionary(term))
  if (!plain && !article && !error) return null
  return (
    <div>
      <p className="font-semibold">{term}</p>
      {plain && <p>{plain}</p>}
      {error && <Status error={error} retry={retry} />}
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
