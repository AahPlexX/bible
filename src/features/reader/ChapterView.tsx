import { useEffect, useRef, type MouseEvent } from 'react'
import { Bookmark, Link2, StickyNote } from 'lucide-react'
import { translationName, type TranslationId } from '../../bible/data'
import { getBook } from '../../bible/books'
import { encodeRef, formatRef, isInRef, decodeRef, type Ref } from '../../bible/reference'
import type { Verse } from '../../bible/types'
import { useRecords } from '../../state/library'
import { useSettings } from '../../state/settings'
import { useUi } from '../../state/ui'
import { Status } from '../../ui/controls'
import { cx } from '../../ui/cx'
import { useMediaQuery } from '../../ui/useMediaQuery'
import { usePlayer } from '../audio/player'
import { Reflection } from '../reflect/Reflection'
import { useChapterData } from './useChapterData'
import { HIGHLIGHT_CLASS, VerseText } from './VerseText'

export const verseElementId = (book: string, chapter: number, verse: number) =>
  `v-${book}-${chapter}-${verse}`

const MARGIN_BUTTON =
  'print:hidden inline-flex size-6 items-center justify-center rounded align-middle text-muted hover:text-accent'

interface Props {
  book: string
  chapter: number
  /** Verse span the visitor arrived for. */
  target?: Ref
  onReady?: () => void
}

export function ChapterView({ book, chapter, target, onReady }: Props) {
  const settings = useSettings()
  const translations = [...new Set([settings.translation, ...settings.compare])]
  const { chapters, references, places, error } = useChapterData(book, chapter, translations)
  const highlights = useRecords('highlight')
  const notes = useRecords('note')
  const bookmarks = useRecords('bookmark')
  const selection = useUi((state) => state.selection)
  const { select, openPanel } = useUi.getState()
  const speaking = usePlayer((state) =>
    state.ref?.book === book && state.ref.chapter === chapter ? state.ref.verse : undefined,
  )
  const follow = usePlayer((state) => state.follow)
  const section = useRef<HTMLElement>(null)
  const ready = Boolean(chapters)

  useEffect(() => {
    if (ready) onReady?.()
    // Only the first successful load should move the page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready])

  useEffect(() => {
    if (!speaking || !follow) return
    document
      .getElementById(verseElementId(book, chapter, speaking))
      ?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [speaking, follow, book, chapter])

  const here = { book, chapter }
  const inChapter = <T extends { book: string; chapter: number }>(items: T[]) =>
    items.filter((item) => item.book === book && item.chapter === chapter)
  const chapterHighlights = inChapter(highlights)
  const chapterNotes = inChapter(notes)

  const selected = selection?.book === book && selection.chapter === chapter ? selection : undefined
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
    const marked = bookmarks.some((bookmark) => {
      const ref = decodeRef(bookmark.ref)
      return ref?.book === book && ref.chapter === chapter && ref.verse === number
    })
    const key = `${chapter}:${number}`

    return (
      <span
        id={primary ? verseElementId(book, chapter, number) : undefined}
        onClick={onVerseClick(number)}
        className={cx(
          'scroll-mt-28 rounded',
          Boolean(verse.q) && 'block whitespace-pre-line',
          Boolean(verse.q) && (verse.q! > 1 ? 'pl-10' : 'pl-5'),
          wholeVerse && HIGHLIGHT_CLASS[wholeVerse.color],
          isSelected(number) && 'underline decoration-accent decoration-2 underline-offset-8',
          speaking === number && 'bg-accent/15 outline-2 outline-accent/40',
          target && isInRef(target, number) && !selected && 'bg-accent/10',
        )}
      >
        <button
          type="button"
          aria-label={`Verse ${number}`}
          aria-pressed={isSelected(number)}
          onClick={() => tapVerse(number)}
          className={cx(
            'mr-1 min-w-4 align-super font-sans text-[0.6em] font-semibold text-muted',
            !settings.verseNumbers && 'sr-only focus:not-sr-only',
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
              places={places?.get(`${book}.${key.replace(':', '.')}`) ?? []}
              wordsSelectable={isSelected(number)}
              markers={settings.markers}
              onWord={(word) => openPanel({ type: 'words', ref: { ...here, verse: number }, word })}
            />
          ) : (
            <span className="text-sm text-muted italic">
              Not included in {translationName(translation)}
            </span>
          )}
        </span>
        {primary && settings.markers && references?.[key] && (
          <button
            type="button"
            className={MARGIN_BUTTON}
            aria-label={`Cross-references for verse ${number}`}
            onClick={() => openPanel({ type: 'references', ref: { ...here, verse: number } })}
          >
            <Link2 aria-hidden="true" className="size-3.5" />
          </button>
        )}
        {primary && note && (
          <button
            type="button"
            className={MARGIN_BUTTON}
            aria-label={`Your note on verse ${number}`}
            onClick={() =>
              openPanel({ type: 'note', ref: { ...here, verse: note.from }, noteId: note.id })
            }
          >
            <StickyNote aria-hidden="true" className="size-4" />
          </button>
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
      <h2 className="mt-8 mb-6 text-center font-book text-[1.6em] font-semibold">
        {getBook(book).chapters === 1 ? title : `${title}`}
      </h2>
      {!chapters ? (
        <Status error={error} />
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
      {chapters && settings.prompts && <Reflection book={book} chapter={chapter} />}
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
  const wide = useMediaQuery(`(min-width: ${translations.length * 20}rem)`)
  const columns = layout === 'columns' || (layout === 'auto' && wide)
  const grid = columns
    ? { gridTemplateColumns: `repeat(${translations.length}, minmax(0, 1fr))` }
    : undefined

  return (
    <div>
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
          <div className={cx('grid gap-x-4 gap-y-2 border-b border-line py-3')} style={grid}>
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
