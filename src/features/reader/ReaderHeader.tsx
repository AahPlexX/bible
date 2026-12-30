import { ALargeSmall, BookA, BookOpenText, ChevronDown, Search, Undo2, X } from 'lucide-react'
import { useNavigate } from 'react-router'
import { TRANSLATIONS, type TranslationId } from '../../bible/data'
import { decodeRef, formatRef, readerPath, shortRef } from '../../bible/reference'
import { updateSettings, useSettings } from '../../state/settings'
import { useTrail, useUi } from '../../state/ui'
import { Button, ButtonLink, IconButton } from '../../ui/Button'
import { Choices, Peek } from '../../ui/controls'
import { cx } from '../../ui/cx'
import { TabStrip } from '../tabs/TabStrip'

export function ReaderHeader() {
  const location = useUi((state) => state.location)
  const hidden = useUi((state) => state.focus && !state.recalled)
  const focus = useUi((state) => state.focus)
  const { openDialog } = useUi.getState()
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
      <TabStrip />
      <div className="mx-auto flex h-14 max-w-5xl items-center gap-1 px-2 max-[380px]:gap-0">
        <Button
          variant="soft"
          className="min-w-0 text-base font-semibold max-[380px]:px-2 max-[380px]:text-sm"
          aria-label={`${formatRef(chapter)}. Choose another passage`}
          onClick={() => openDialog('picker')}
        >
          <span className="truncate max-[340px]:hidden">{formatRef(chapter)}</span>
          <span className="hidden truncate max-[340px]:inline">{shortRef(chapter)}</span>
          <ChevronDown aria-hidden="true" className="size-4 shrink-0 max-[340px]:hidden" />
        </Button>
        <Peek
          label="Translations"
          trigger={
            <Button variant="ghost" className="max-[380px]:px-1">
              <BookA aria-hidden="true" className="size-4 max-[380px]:hidden" />
              <span className="sr-only">Bible translation: </span>
              <TranslationLabel />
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
              <Undo2 aria-hidden="true" className="size-5" />
            </IconButton>
          )}
          <ButtonLink variant="ghost" to="/search" aria-label="Search" className="max-sm:hidden">
            <Search aria-hidden="true" className="size-5" />
          </ButtonLink>
          <IconButton label="Text and appearance" onClick={() => openDialog('display')}>
            <ALargeSmall aria-hidden="true" className="size-5" />
          </IconButton>
          <IconButton
            label="Chapter tools"
            className="flex-col text-xs max-[380px]:px-1"
            onClick={() => openDialog('tools')}
          >
            <BookOpenText aria-hidden="true" className="size-5" />
            Tools
          </IconButton>
        </div>
      </div>
      <Spotlit />
    </header>
  )
}

/** Says which word is lit up and turns it off. */
function Spotlit() {
  const spotlight = useUi((state) => state.spotlight)
  if (!spotlight) return null
  return (
    <div className="flex items-center justify-center gap-1 pb-1 text-sm">
      <p role="status">“{spotlight}” and its forms are lit up</p>
      <IconButton
        label="Stop lighting up this word"
        onClick={() => useUi.getState().setSpotlight('')}
      >
        <X aria-hidden="true" className="size-4" />
      </IconButton>
    </div>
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
