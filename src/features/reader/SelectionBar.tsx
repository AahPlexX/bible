import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  Bookmark,
  Brain,
  Copy,
  CopyPlus,
  Ellipsis,
  GitBranch,
  HandHeart,
  HelpCircle,
  Highlighter,
  Image,
  Languages,
  Link2,
  Mic,
  Play,
  Presentation,
  Printer,
  StickyNote,
  X,
} from 'lucide-react'
import { useNavigate } from 'react-router'
import { encodeRef, formatRef, readerPath, type Ref } from '../../bible/reference'
import { useLibrary, useRecords } from '../../state/library'
import { HIGHLIGHT_COLORS, type HighlightColor } from '../../state/constants'
import { useSettings } from '../../state/settings'
import { useUi } from '../../state/ui'
import { Button, IconButton } from '../../ui/Button'
import { Peek } from '../../ui/controls'
import { cx } from '../../ui/cx'
import { scrollAbove } from '../../ui/Sheet'
import { toggleBookmark } from '../annotate/bookmarks'
import { usePlayer } from '../audio/player'
import { newCard } from '../memorize/schedule'
import { useTabs } from '../tabs/store'
import { clearSpan } from './clearSpan'
import { verseElementId } from './verseId'
import { HIGHLIGHT_CLASS } from './VerseText'

export function SelectionBar() {
  const selection = useUi((state) => state.selection)
  const { select, openPanel, openDialog, notify } = useUi.getState()
  const { translation } = useSettings()
  const highlights = useRecords('highlight')
  const navigate = useNavigate()
  const [more, setMore] = useState(false)
  const bar = useRef<HTMLDivElement>(null)
  // The last verse selected stays above the bar, including when More grows it.
  useEffect(() => {
    const verse =
      selection &&
      document.getElementById(verseElementId(selection.book, selection.chapter, selection.to))
    if (verse && bar.current) scrollAbove(verse, bar.current.getBoundingClientRect().top)
  }, [selection, more])
  if (!selection) return null

  const { book, chapter, from, to, phrase } = selection
  const ref: Ref = { book, chapter, verse: from, end: to > from ? to : undefined }
  const first: Ref = { book, chapter, verse: from }
  const overlapping = highlights.filter(
    (item) => item.book === book && item.chapter === chapter && item.from <= to && item.to >= from,
  )

  /** Clears the selected verses from overlapping highlights, keeping the parts outside them. */
  const clear = (targets = overlapping) => {
    const { save, remove } = useLibrary.getState()
    const { keep, drop } = clearSpan(targets, from, to)
    for (const draft of keep) save(draft)
    remove(...drop)
  }

  const highlight = (color: HighlightColor, label: string) => {
    // Marking words leaves a whole-verse highlight behind them in place.
    clear(
      phrase
        ? overlapping.filter(
            ({ phrase: other }) =>
              other?.translation === phrase.translation &&
              other.start < phrase.end &&
              other.end > phrase.start,
          )
        : overlapping,
    )
    useLibrary.getState().save({ kind: 'highlight', book, chapter, from, to, color, label, phrase })
    window.getSelection()?.removeAllRanges()
    select(null)
  }

  /** Runs an action that finishes with the selection. */
  const done = (run: () => void) => () => {
    run()
    select(null)
  }
  const page = (path: string) => () => navigate(`${path}?ref=${encodeRef(ref)}`)

  const action = (label: string, icon: ReactNode, run: () => void) => (
    <Button variant="ghost" className="flex-col gap-0.5 px-1 py-1 text-xs" onClick={run}>
      {icon}
      {label}
    </Button>
  )
  const size = 'size-5'

  return (
    <div
      ref={bar}
      role="region"
      aria-label="Actions for the selected passage"
      className="no-print fixed right-[calc(var(--panel-width,0rem)+0.5rem)] bottom-[calc(var(--nav-height)+var(--player-height,0px)+0.5rem)] left-2 z-30 mx-auto max-h-[60dvh] max-w-2xl overflow-y-auto rounded-2xl border border-line bg-surface p-2 shadow-2xl docked:left-[6.5rem]"
    >
      <div className="flex items-center justify-between gap-2 pl-2">
        <p className="text-sm font-semibold" aria-live="polite">
          {formatRef(ref)}
          {phrase && <span className="font-normal text-muted"> · selected words</span>}
        </p>
        <div className="flex items-center">
          <Peek
            label="Highlight"
            trigger={
              <Button variant="ghost">
                <Highlighter aria-hidden="true" className="size-4" /> Highlight
              </Button>
            }
          >
            <HighlightMenu onPick={highlight} />
            {overlapping.length > 0 && (
              <Button className="mt-2 w-full" onClick={done(() => clear())}>
                Remove highlight
              </Button>
            )}
          </Peek>
          <IconButton label="Clear selection" onClick={() => select(null)}>
            <X aria-hidden="true" className="size-4" />
          </IconButton>
        </div>
      </div>
      <div className="grid grid-cols-6 gap-1 max-[360px]:grid-cols-3">
        {action('Note', <StickyNote aria-hidden="true" className={size} />, () =>
          openPanel({ type: 'note', ref }),
        )}
        {action(
          'Bookmark',
          <Bookmark aria-hidden="true" className={size} />,
          done(() => notify(toggleBookmark(first))),
        )}
        {action(
          'Listen',
          <Play aria-hidden="true" className={size} />,
          done(() => usePlayer.getState().play({ book, chapter, verse: from })),
        )}
        {action('Words', <Languages aria-hidden="true" className={size} />, () =>
          openPanel({ type: 'words', ref: first }),
        )}
        {action('Copy', <Copy aria-hidden="true" className={size} />, () => openDialog('copy'))}
        <Button
          variant="ghost"
          className="flex-col gap-0.5 px-1 py-1 text-xs"
          aria-expanded={more}
          onClick={() => setMore(!more)}
        >
          <Ellipsis aria-hidden="true" className={size} />
          More
        </Button>
      </div>
      {more && (
        <div className="mt-1 grid grid-cols-4 gap-1 border-t border-line pt-1 max-[360px]:grid-cols-3 sm:grid-cols-6">
          {action('References', <Link2 aria-hidden="true" className={size} />, () =>
            openPanel({ type: 'references', ref: first }),
          )}
          {action('Image', <Image aria-hidden="true" className={size} />, page('/card'))}
          {action(
            'Memorize',
            <Brain aria-hidden="true" className={size} />,
            done(() => {
              const card = newCard(encodeRef(ref), translation)
              const existing = useLibrary.getState().records[card.id!]
              // A verse already in memory keeps its review schedule; a removed one starts afresh.
              if (existing && !existing.deleted) notify('Already in your memory verses')
              else {
                useLibrary.getState().save(card)
                notify('Added to your memory verses')
              }
            }),
          )}
          {action('Dictate', <Mic aria-hidden="true" className={size} />, () =>
            openPanel({ type: 'note', ref, dictate: true }),
          )}
          {action('Pray', <HandHeart aria-hidden="true" className={size} />, page('/prayer'))}
          {action('Ask group', <HelpCircle aria-hidden="true" className={size} />, () =>
            openPanel({ type: 'ask', ref: first }),
          )}
          {action('Diagram', <GitBranch aria-hidden="true" className={size} />, page('/diagram'))}
          {action(
            'Present',
            <Presentation aria-hidden="true" className={size} />,
            page('/present'),
          )}
          {action('Print', <Printer aria-hidden="true" className={size} />, page('/print'))}
          {action(
            'New tab',
            <CopyPlus aria-hidden="true" className={size} />,
            done(() => {
              useTabs.getState().open(first)
              navigate(readerPath(first))
            }),
          )}
        </div>
      )}
    </div>
  )
}

/** Each colour can carry a theme of the visitor's own, remembered from their last use. */
function HighlightMenu({ onPick }: { onPick: (color: HighlightColor, label: string) => void }) {
  const highlights = useRecords('highlight')
  const labelFor = (color: HighlightColor) =>
    highlights
      .filter((item) => item.color === color && item.label)
      .sort((a, b) => b.updatedAt - a.updatedAt)[0]?.label ?? ''

  return (
    <form
      className="space-y-2"
      onSubmit={(event) => event.preventDefault()}
      aria-label="Highlight colours"
    >
      <label className="block">
        <span className="text-muted">Theme label (optional)</span>
        <input name="label" className="field" placeholder="e.g. Promises" maxLength={60} />
      </label>
      <div className="flex justify-between">
        {HIGHLIGHT_COLORS.map((color) => (
          <button
            key={color}
            type="button"
            aria-label={`Highlight ${color}${labelFor(color) ? `, ${labelFor(color)}` : ''}`}
            title={labelFor(color) || color}
            className={cx('size-11 rounded-full border-2 border-line', HIGHLIGHT_CLASS[color])}
            onClick={(event) => {
              const input = event.currentTarget.form!.elements.namedItem('label')
              onPick(color, (input as HTMLInputElement).value.trim() || labelFor(color))
            }}
          />
        ))}
      </div>
    </form>
  )
}
