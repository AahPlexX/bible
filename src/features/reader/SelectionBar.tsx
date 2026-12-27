import type { ReactNode } from 'react'
import {
  Bookmark,
  Brain,
  Copy,
  Highlighter,
  Image,
  Languages,
  Link2,
  Play,
  Printer,
  StickyNote,
  X,
} from 'lucide-react'
import { useNavigate } from 'react-router'
import { encodeRef, formatRef, type Ref } from '../../bible/reference'
import { useLibrary, useRecords } from '../../state/library'
import { HIGHLIGHT_COLORS, type HighlightColor } from '../../state/records'
import { useSettings } from '../../state/settings'
import { useUi } from '../../state/ui'
import { Button, IconButton } from '../../ui/Button'
import { Peek } from '../../ui/controls'
import { cx } from '../../ui/cx'
import { toggleBookmark } from '../annotate/bookmarks'
import { usePlayer } from '../audio/player'
import { newCard } from '../memorize/schedule'
import { HIGHLIGHT_CLASS } from './VerseText'

export function SelectionBar() {
  const selection = useUi((state) => state.selection)
  const { select, openPanel, openDialog, notify } = useUi.getState()
  const { translation } = useSettings()
  const highlights = useRecords('highlight')
  const navigate = useNavigate()
  if (!selection) return null

  const { book, chapter, from, to, phrase } = selection
  const ref: Ref = { book, chapter, verse: from, end: to > from ? to : undefined }
  const overlapping = highlights.filter(
    (item) => item.book === book && item.chapter === chapter && item.from <= to && item.to >= from,
  )

  const highlight = (color: HighlightColor, label: string) => {
    const { save, remove } = useLibrary.getState()
    remove(...overlapping.map((item) => item.id))
    save({ kind: 'highlight', book, chapter, from, to, color, label, phrase })
    window.getSelection()?.removeAllRanges()
    select(null)
  }

  const action = (label: string, icon: ReactNode, run: () => void) => (
    <Button variant="ghost" className="flex-col gap-0.5 px-1 py-1 text-xs" onClick={run}>
      {icon}
      {label}
    </Button>
  )

  return (
    <div
      role="region"
      aria-label="Actions for the selected passage"
      className="no-print fixed right-[calc(var(--panel-width,0rem)+0.5rem)] bottom-[calc(var(--nav-height)+0.5rem)] left-2 z-30 mx-auto max-w-2xl rounded-2xl border border-line bg-surface p-2 shadow-2xl"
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
              <Button
                className="mt-2 w-full"
                onClick={() => {
                  useLibrary.getState().remove(...overlapping.map((item) => item.id))
                  select(null)
                }}
              >
                Remove highlight
              </Button>
            )}
          </Peek>
          <IconButton label="Clear selection" onClick={() => select(null)}>
            <X aria-hidden="true" className="size-4" />
          </IconButton>
        </div>
      </div>
      <div className="grid grid-cols-5 gap-1 sm:flex sm:justify-center">
        {action('Note', <StickyNote aria-hidden="true" className="size-5" />, () =>
          openPanel({ type: 'note', ref }),
        )}
        {action('Bookmark', <Bookmark aria-hidden="true" className="size-5" />, () => {
          notify(toggleBookmark({ book, chapter, verse: from }))
          select(null)
        })}
        {action('Listen', <Play aria-hidden="true" className="size-5" />, () => {
          usePlayer.getState().play({ book, chapter, verse: from })
          select(null)
        })}
        {action('Words', <Languages aria-hidden="true" className="size-5" />, () =>
          openPanel({ type: 'words', ref: { book, chapter, verse: from } }),
        )}
        {action('References', <Link2 aria-hidden="true" className="size-5" />, () =>
          openPanel({ type: 'references', ref: { book, chapter, verse: from } }),
        )}
        {action('Copy', <Copy aria-hidden="true" className="size-5" />, () => openDialog('copy'))}
        {action('Image', <Image aria-hidden="true" className="size-5" />, () =>
          navigate(`/card?ref=${encodeRef(ref)}`),
        )}
        {action('Memorize', <Brain aria-hidden="true" className="size-5" />, () => {
          useLibrary.getState().save(newCard(encodeRef(ref), translation))
          notify('Added to your memory verses')
          select(null)
        })}
        {action('Print', <Printer aria-hidden="true" className="size-5" />, () =>
          navigate(`/print?ref=${encodeRef(ref)}`),
        )}
      </div>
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
