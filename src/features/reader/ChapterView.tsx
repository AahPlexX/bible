import { useEffect, useMemo, useRef, type MouseEvent } from 'react'
import { Bookmark, GitBranch, HelpCircle, Link2, StickyNote } from 'lucide-react'
import { Link } from 'react-router'
import { getBook } from '../../bible/books'
import { translationName, type TranslationId } from '../../bible/data'
import { decodeRef, encodeRef, formatRef, isInRef, type Ref } from '../../bible/reference'
import type { Verse } from '../../bible/types'
import { useRecords } from '../../state/library'
import type { RecordOf } from '../../state/records'
import { useSettings } from '../../state/settings'
import { useUi, type Panel } from '../../state/ui'
import { Status } from '../../ui/controls'
import { cx } from '../../ui/cx'
import { useMediaQuery } from '../../ui/useMediaQuery'
import { usePlayer } from '../audio/player'
import { quotedSpan } from '../echoes/quoted'
import { LazyPart } from '../../app/Lazy'
import { useLive } from '../live/session'
import { MemoryCue } from '../memories/MemoryCue'
import { Reflection } from '../reflect/Reflection'
import { SpeakerFilter, useSpeakerDecor } from '../speakers/useSpeakers'
import { StructureNotice, useStructureDecor } from '../structure/useStructure'
import { useChapterData } from './useChapterData'
import { verseElementId } from './verseId'
import { HIGHLIGHT_CLASS, VerseText } from './VerseText'

const loadCheckIn = () => import('../checkin/CheckIn').then((m) => ({ default: m.CheckIn }))

const MARGIN_BUTTON =
  'print:hidden inline-flex size-6 items-center justify-center rounded align-middle text-muted hover:text-accent'

function MarginButton({
  label,
  panel,
  children,
}: {
  label: string
  panel: Panel
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      className={MARGIN_BUTTON}
      aria-label={label}
      title={label}
      onClick={() => useUi.getState().openPanel(panel)}
    >
      {children}
    </button>
  )
}

interface Props {
  book: string
  chapter: number
  /** Verse span the visitor arrived for. */
  target?: Ref
  onReady?: () => void
  /** A second pane: no element ids, reflection or check-in, so the main pane stays in charge. */
  secondary?: boolean
}

export function ChapterView({ book, chapter, target, onReady, secondary }: Props) {
  const settings = useSettings()
  const translations = [...new Set([settings.translation, ...settings.compare])]
  const { chapters, references, places, people, echoes, error, retry } = useChapterData(
    book,
    chapter,
    translations,
  )
  const highlights = useRecords('highlight')
  const notes = useRecords('note')
  const bookmarks = useRecords('bookmark')
  const questions = useRecords('question')
  const diagrams = useRecords('diagram')
  // Only the chapter holding the selection re-renders when it changes.
  const selected = useUi((state) =>
    state.selection?.book === book && state.selection.chapter === chapter
      ? state.selection
      : undefined,
  )
  const spotlight = useUi((state) => state.spotlight)
  const { select, openPanel } = useUi.getState()
  const speaking = usePlayer((state) =>
    state.ref?.book === book && state.ref.chapter === chapter ? state.ref.verse : undefined,
  )
  const follow = usePlayer((state) => state.follow)
  const pointed = useLive((state) =>
    state.spotlight?.book === book && state.spotlight.chapter === chapter
      ? state.spotlight
      : undefined,
  )
  const speakers = useSpeakerDecor(book, chapter)
  const structure = useStructureDecor(book, chapter, chapters?.[0])
  const section = useRef<HTMLElement>(null)
  const ready = Boolean(chapters)
  const arrived = useRef(false)

  // Only the first successful load moves the page; later reloads leave the reader where it is.
  useEffect(() => {
    if (!ready || arrived.current) return
    arrived.current = true
    onReady?.()
  }, [ready, onReady])

  useEffect(() => {
    if (!speaking || !follow || secondary) return
    document
      .getElementById(verseElementId(book, chapter, speaking))
      ?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [speaking, follow, book, chapter, secondary])

  const here = { book, chapter }
  const inChapter = <T extends { book: string; chapter: number }>(items: T[]) =>
    items.filter((item) => item.book === book && item.chapter === chapter)
  const chapterHighlights = inChapter(highlights)
  const chapterNotes = inChapter(notes)
  // Decoded once per change of records, not once per verse.
  const local = useMemo(() => {
    const marked = new Set<number>()
    const asked = new Map<number, number>()
    const diagramAt = new Map<string, RecordOf<'diagram'>>()
    for (const bookmark of bookmarks) {
      const ref = decodeRef(bookmark.ref)
      if (ref?.book === book && ref.chapter === chapter && ref.verse) marked.add(ref.verse)
    }
    for (const question of questions) {
      const ref = decodeRef(question.ref)
      if (ref?.book === book && ref.chapter === chapter && ref.verse)
        asked.set(ref.verse, (asked.get(ref.verse) ?? 0) + 1)
    }
    for (const item of diagrams) {
      const ref = decodeRef(item.ref)
      const key = `${item.translation}:${ref?.verse ?? 1}`
      if (ref?.book === book && ref.chapter === chapter && !diagramAt.has(key))
        diagramAt.set(key, item)
    }
    return { marked, asked, diagramAt }
  }, [bookmarks, questions, diagrams, book, chapter])

  const isSelected = (verse: number) =>
    Boolean(selected && verse >= selected.from && verse <= selected.to)

  /** Tapping selects a verse; tapping another extends the span to it. */
  const tapVerse = (verse: number) => {
    if (!selected) return select({ ...here, from: verse, to: verse })
    if (selected.from === verse && selected.to === verse) return select(null)
    select({ ...here, from: Math.min(selected.from, verse), to: Math.max(selected.to, verse) })
  }

  const onVerseClick = (verse: number) => (event: MouseEvent) => {
    const interactive = (event.target as Element).closest('button, a, [role=dialog]')
    // A drag across text is a phrase selection, handled elsewhere.
    if (interactive || !window.getSelection()?.isCollapsed) return
    tapVerse(verse)
  }

  const title = formatRef(here)

  function renderVerse(verse: Verse, number: number, index: number) {
    const translation = translations[index]
    const primary = index === 0
    const covering = <T extends { from: number; to: number }>(items: T[]) =>
      items.filter((item) => number >= item.from && number <= item.to)
    const verseHighlights = covering(chapterHighlights)
    // A highlight made in another translation colours the whole verse here.
    const wholeVerse = verseHighlights.findLast(
      (highlight) => highlight.phrase && highlight.phrase.translation !== translation,
    )
    const note = chapterNotes.find((candidate) => candidate.to === number)
    const marked = local.marked.has(number)
    const asked = local.asked.get(number) ?? 0
    const key = `${chapter}:${number}`
    const diagram = local.diagramAt.get(`${translation}:${number}`)
    const speaker = speakers(number)
    const shape = structure(number)
    const pointing = pointed?.verse === number ? pointed : undefined
    // A phrase is marked on its own; otherwise, or in another translation, the whole verse.
    const phrase = pointing?.words && verse.t.includes(pointing.words) ? pointing.words : undefined
    const quotes =
      getBook(book).testament === 'new' && echoes?.[key]?.some(([, kind]) => kind === 'quote')

    return (
      <span
        id={primary && !secondary ? verseElementId(book, chapter, number) : undefined}
        onClick={onVerseClick(number)}
        className={cx(
          'scroll-mt-28 rounded box-decoration-clone',
          Boolean(verse.q) && 'block whitespace-pre-line',
          Boolean(verse.q) && (verse.q! > 1 ? 'pl-10' : 'pl-5'),
          speaker.className,
          shape.className,
          wholeVerse && HIGHLIGHT_CLASS[wholeVerse.color],
          isSelected(number) && (wholeVerse ? 'ring-2 ring-accent' : 'bg-accent/15'),
          speaking === number && 'bg-accent/20',
          pointing && !phrase && 'bg-hl-yellow underline decoration-accent decoration-2',
          target && isInRef(target, number) && !selected && 'bg-accent/10',
        )}
      >
        {primary && shape.before}
        {primary && speaker.before}
        <button
          type="button"
          aria-label={`Verse ${number}`}
          aria-pressed={isSelected(number)}
          onClick={() => tapVerse(number)}
          className={cx(
            'align-super font-sans text-[0.6em] font-semibold text-muted',
            // The 24px box is the touch target; negative margins keep the line height unchanged.
            settings.verseNumbers
              ? '-my-1.5 inline-flex size-6 items-center justify-center'
              : 'sr-only focus:not-sr-only',
          )}
        >
          {number}
        </button>
        <span data-verse={number} data-translation={translation}>
          {verse.t ? (
            <VerseText
              verse={verse}
              translation={translation}
              highlights={verseHighlights.filter((highlight) => highlight !== wholeVerse)}
              places={places?.get(`${book}.${chapter}.${number}`) ?? []}
              people={people?.[key] ?? []}
              wordsSelectable={isSelected(number)}
              markers={settings.markers}
              spotlight={spotlight}
              phrases={shape.phrases ?? []}
              pointer={phrase}
              quoted={quotes ? quotedSpan(verse.t) : undefined}
              onWord={(word) => openPanel({ type: 'words', ref: { ...here, verse: number }, word })}
            />
          ) : (
            <span className="text-sm text-muted italic">
              Not included in {translationName(translation)}
            </span>
          )}
        </span>
        {primary && settings.markers && (references?.[key] || echoes?.[key]) && (
          <MarginButton
            label={
              echoes?.[key]?.some(([, kind]) => kind === 'quote')
                ? `Quotation and cross-references for verse ${number}`
                : `Cross-references for verse ${number}`
            }
            panel={{ type: 'references', ref: { ...here, verse: number } }}
          >
            <Link2 aria-hidden="true" className="size-3" />
          </MarginButton>
        )}
        {primary && asked > 0 && (
          <MarginButton
            label={`${asked} group question${asked > 1 ? 's' : ''} on verse ${number}`}
            panel={{ type: 'ask', ref: { ...here, verse: number } }}
          >
            <HelpCircle aria-hidden="true" className="size-4" />
          </MarginButton>
        )}
        {primary && note && (
          <MarginButton
            label={`Your note on verse ${number}`}
            panel={{ type: 'note', ref: { ...here, verse: note.from }, noteId: note.id }}
          >
            <StickyNote aria-hidden="true" className="size-4" />
          </MarginButton>
        )}
        {primary && diagram && (
          <Link
            className={MARGIN_BUTTON}
            to={`/diagram?ref=${diagram.ref}`}
            aria-label={`Your diagram of verse ${number}`}
            title={`Your diagram of verse ${number}`}
          >
            <GitBranch aria-hidden="true" className="size-4" />
          </Link>
        )}
        {primary && marked && (
          <Bookmark
            role="img"
            aria-label="Bookmarked"
            className="inline size-4 fill-current align-middle text-accent"
          />
        )}{' '}
      </span>
    )
  }

  return (
    <section
      ref={section}
      aria-label={title}
      data-chapter={encodeRef(here)}
      className="scroll-mt-20"
    >
      <h2 className="mt-8 mb-6 text-center font-book text-[1.6em] font-semibold">{title}</h2>
      {!secondary && <MemoryCue book={book} chapter={chapter} />}
      {chapters && <StructureNotice book={book} chapter={chapter} verses={chapters[0]} />}
      <SpeakerFilter book={book} chapter={chapter} />
      {!chapters ? (
        <Status error={error} retry={retry} />
      ) : translations.length === 1 ? (
        paragraphs(chapters[0]).map((block) => (
          <div key={block[0].number}>
            {settings.headings && block[0].verse.h && (
              <h3 className="mt-6 mb-2 font-sans text-[0.85em] font-semibold">
                {block[0].verse.h}
              </h3>
            )}
            <p className="mb-4">
              {block.map(({ verse, number }) => (
                <span key={number}>{renderVerse(verse, number, 0)}</span>
              ))}
            </p>
          </div>
        ))
      ) : (
        <CompareGrid
          chapters={chapters}
          translations={translations}
          layout={settings.compareLayout}
          headings={settings.headings}
          renderVerse={renderVerse}
        />
      )}
      {chapters && !secondary && (
        <>
          {settings.prompts && <Reflection book={book} chapter={chapter} />}
          <LazyPart load={loadCheckIn} book={book} chapter={chapter} />
        </>
      )}
    </section>
  )
}

function paragraphs(verses: Verse[]) {
  const blocks: { verse: Verse; number: number }[][] = []
  verses.forEach((verse, index) => {
    if (!blocks.length || verse.p || verse.h) blocks.push([])
    blocks.at(-1)!.push({ verse, number: index + 1 })
  })
  return blocks
}

/** One row per verse keeps translations aligned however far the visitor scrolls. */
function CompareGrid({
  chapters,
  translations,
  layout,
  headings,
  renderVerse,
}: {
  chapters: Verse[][]
  translations: TranslationId[]
  layout: 'auto' | 'columns' | 'rows'
  headings: boolean
  renderVerse: (verse: Verse, number: number, index: number) => React.ReactNode
}) {
  const length = Math.max(...chapters.map((verses) => verses.length))
  const uneven = chapters.some((verses) => verses.length !== length)
  const wide = useMediaQuery(`(min-width: ${translations.length * 20}rem)`)
  const columns = layout === 'columns' || (layout === 'auto' && wide)
  const grid = columns
    ? { gridTemplateColumns: `repeat(${translations.length}, minmax(0, 1fr))` }
    : undefined

  return (
    <div>
      {uneven && (
        <p className="mb-2 text-sm text-muted">
          These translations number some verses differently, so the rows may not line up.
        </p>
      )}
      {columns && (
        <div
          className="sticky top-14 z-10 grid gap-4 bg-page py-2 font-sans text-xs font-bold"
          style={grid}
        >
          {translations.map((translation) => (
            <span key={translation}>{translationName(translation)}</span>
          ))}
        </div>
      )}
      {Array.from({ length }, (_, verseIndex) => (
        <div key={verseIndex}>
          {headings && chapters[0][verseIndex]?.h && (
            <h3 className="mt-6 mb-2 font-sans text-[0.85em] font-semibold">
              {chapters[0][verseIndex].h}
            </h3>
          )}
          <div className="grid gap-x-4 gap-y-2 border-b border-line py-3" style={grid}>
            {chapters.map((verses, index) => (
              <p key={translations[index]} className="text-[0.95em] wrap-break-word">
                {!columns && (
                  <span className="mr-2 font-sans text-xs font-bold text-muted">
                    {translationName(translations[index])}
                  </span>
                )}
                {renderVerse(verses[verseIndex] ?? { t: '' }, verseIndex + 1, index)}
              </p>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
