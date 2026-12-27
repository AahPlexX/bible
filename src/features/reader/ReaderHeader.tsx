import {
  ALargeSmall,
  ArrowLeftRight,
  Bookmark,
  BookOpenText,
  ChevronDown,
  Columns2,
  History,
  Info,
  Maximize2,
  Play,
  Search,
} from 'lucide-react'
import { useNavigate } from 'react-router'
import { TRANSLATIONS, type TranslationId } from '../../bible/data'
import { decodeRef, formatRef, readerPath } from '../../bible/reference'
import { updateSettings, useSettings } from '../../state/settings'
import { useTrail, useUi } from '../../state/ui'
import { Button, ButtonLink, IconButton } from '../../ui/Button'
import { Choices, Peek } from '../../ui/controls'
import { cx } from '../../ui/cx'
import { toggleBookmark } from '../annotate/bookmarks'
import { usePlayer } from '../audio/player'

export function ReaderHeader() {
  const location = useUi((state) => state.location)
  const hidden = useUi((state) => state.focus && !state.recalled)
  const focus = useUi((state) => state.focus)
  const { openDialog, openPanel, setFocus } = useUi.getState()
  const stops = useTrail((state) => state.stops)
  const previous = decodeRef(stops.at(-2) ?? '')
  const navigate = useNavigate()
  if (!location) return null
  const chapter = { book: location.book, chapter: location.chapter }

  return (
    <header
      // In distraction-free reading the toolbar is out of sight and inert until recalled.
      className={cx(
        'no-print top-0 z-20 border-b border-line bg-page/95 backdrop-blur',
        focus ? 'fixed inset-x-0' : 'sticky',
        hidden && 'sr-only',
      )}
      inert={hidden}
    >
      <h1 className="sr-only">Reading {formatRef(chapter)}</h1>
      <div className="mx-auto flex h-14 max-w-5xl items-center gap-1 px-2">
        <Button
          variant="soft"
          className="min-w-0 text-base font-semibold"
          aria-label={`${formatRef(chapter)}. Choose another passage`}
          onClick={() => openDialog('picker')}
        >
          <span className="truncate">{formatRef(chapter)}</span>
          <ChevronDown aria-hidden="true" className="size-4 shrink-0" />
        </Button>
        <Peek
          label="Translations"
          trigger={
            <Button variant="ghost">
              <Columns2 aria-hidden="true" className="size-4" />
              <TranslationLabel />
              <span className="sr-only">translations</span>
            </Button>
          }
        >
          <TranslationMenu />
        </Peek>
        <div className="ml-auto flex">
          {previous && (
            <IconButton
              label={`Return to ${formatRef(previous)}`}
              onClick={() => navigate(readerPath(previous))}
            >
              <ArrowLeftRight aria-hidden="true" className="size-5" />
            </IconButton>
          )}
          <ButtonLink variant="ghost" to="/search" aria-label="Search" className="hidden sm:flex">
            <Search aria-hidden="true" className="size-5" />
          </ButtonLink>
          <IconButton label="Text and appearance" onClick={() => openDialog('display')}>
            <ALargeSmall aria-hidden="true" className="size-5" />
          </IconButton>
          <Peek
            label="Chapter tools"
            trigger={
              <IconButton label="Chapter tools">
                <BookOpenText aria-hidden="true" className="size-5" />
              </IconButton>
            }
          >
            <div className="grid gap-1">
              <Button
                variant="ghost"
                className="justify-start"
                onClick={() => usePlayer.getState().play({ ...chapter, verse: 1 })}
              >
                <Play aria-hidden="true" className="size-4" /> Listen to this chapter
              </Button>
              <Button
                variant="ghost"
                className="justify-start"
                onClick={() => openPanel({ type: 'overview', book: chapter.book })}
              >
                <Info aria-hidden="true" className="size-4" /> About this book
              </Button>
              <Button
                variant="ghost"
                className="justify-start"
                onClick={() => useUi.getState().notify(toggleBookmark(chapter))}
              >
                <Bookmark aria-hidden="true" className="size-4" /> Bookmark this chapter
              </Button>
              <Button variant="ghost" className="justify-start" onClick={() => openDialog('trail')}>
                <History aria-hidden="true" className="size-4" /> Recent passages
              </Button>
              <Button variant="ghost" className="justify-start" onClick={() => setFocus(true)}>
                <Maximize2 aria-hidden="true" className="size-4" /> Distraction-free reading
              </Button>
              <ButtonLink
                variant="ghost"
                className="justify-start"
                to={`/map?ref=${chapter.book}.${chapter.chapter}`}
              >
                Map of this chapter
              </ButtonLink>
              <ButtonLink
                variant="ghost"
                className="justify-start"
                to={`/timeline?ref=${chapter.book}.${chapter.chapter}`}
              >
                Place on the timeline
              </ButtonLink>
              <ButtonLink
                variant="ghost"
                className="justify-start"
                to={`/print?ref=${chapter.book}.${chapter.chapter}`}
              >
                Print this chapter
              </ButtonLink>
            </div>
          </Peek>
        </div>
      </div>
    </header>
  )
}

function TranslationLabel() {
  const { translation, compare } = useSettings()
  return (
    <span className="text-xs font-bold uppercase">
      {translation}
      {compare.length > 0 && ` +${compare.length}`}
    </span>
  )
}

function TranslationMenu() {
  const { translation, compare, compareLayout, continuous } = useSettings()
  const toggle = (id: TranslationId) =>
    updateSettings({
      compare: compare.includes(id) ? compare.filter((other) => other !== id) : [...compare, id],
    })

  return (
    <div className="space-y-4">
      <Choices
        label="Read in"
        value={translation}
        options={TRANSLATIONS.map((item) => ({ value: item.id, label: item.short }))}
        onChange={(id) =>
          updateSettings({ translation: id, compare: compare.filter((other) => other !== id) })
        }
      />
      <fieldset>
        <legend className="mb-1 font-medium text-muted">Compare alongside</legend>
        {TRANSLATIONS.filter((item) => item.id !== translation).map((item) => (
          <label key={item.id} className="flex min-h-11 items-center gap-3">
            <input
              type="checkbox"
              className="size-5 accent-accent"
              checked={compare.includes(item.id)}
              onChange={() => toggle(item.id)}
            />
            {item.name}
          </label>
        ))}
      </fieldset>
      {compare.length > 0 && (
        <Choices
          label="Comparison layout"
          value={compareLayout}
          options={[
            { value: 'auto', label: 'Fit screen' },
            { value: 'columns', label: 'Side by side' },
            { value: 'rows', label: 'Stacked' },
          ]}
          onChange={(value) => updateSettings({ compareLayout: value })}
        />
      )}
      <label className="flex min-h-11 items-center gap-3">
        <input
          type="checkbox"
          className="size-5 accent-accent"
          checked={continuous}
          onChange={() => updateSettings({ continuous: !continuous })}
        />
        Continue into the next chapter while scrolling
      </label>
    </div>
  )
}
