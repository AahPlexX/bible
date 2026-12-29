/** Who is speaking, verse by verse. */
import { loadSpeakers, useResource } from '../../bible/data'
import { useSettings } from '../../state/settings'
import { useUi } from '../../state/ui'
import { Button } from '../../ui/Button'
import { cx } from '../../ui/cx'
import { NONE, type Decorate } from '../reader/decor'

const TONES = [
  'border-hl-blue',
  'border-hl-green',
  'border-hl-pink',
  'border-hl-purple',
  'border-hl-yellow',
]

const tone = (name: string) =>
  TONES[[...name].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % TONES.length]

export function useSpeakerMap(book: string, enabled: boolean) {
  const { data } = useResource(enabled ? `speakers:${book}` : null, () => loadSpeakers(book))
  return data
}

export function useSpeakerDecor(book: string, chapter: number): Decorate {
  const { speakers: enabled } = useSettings()
  const chosen = useUi((state) => state.speaker)
  const map = useSpeakerMap(book, enabled)
  if (!enabled || !map) return NONE

  const at = (verse: number) => map[`${chapter}:${verse}`] ?? []
  // Dim the other voices only where the chosen speaker appears, or nothing here could clear it.
  const chosenHere = Object.entries(map).some(
    ([key, names]) => key.startsWith(`${chapter}:`) && names.includes(chosen),
  )

  return (verse) => {
    const names = at(verse)
    const label = names.join(' & ')
    const changed = label !== at(verse - 1).join(' & ')
    const following = chosen && names.includes(chosen)
    return {
      className: cx(
        names.length > 0 && `border-l-4 pl-1 ${tone(names[0])}`,
        following && 'bg-hl-yellow',
        chosenHere && !following && 'text-muted',
      ),
      before: changed && (label || verse > 1) && (
        <span className="mr-1 inline-block rounded bg-sunken px-1.5 font-sans text-[0.65em] font-semibold text-muted select-none">
          {label || 'Narrator'}
        </span>
      ),
    }
  }
}

/** Lets the visitor follow one voice through a chapter. */
export function SpeakerFilter({ book, chapter }: { book: string; chapter: number }) {
  const { speakers: enabled } = useSettings()
  const chosen = useUi((state) => state.speaker)
  const map = useSpeakerMap(book, enabled)
  if (!enabled || !map) return null
  const names = [
    ...new Set(
      Object.entries(map)
        .filter(([key]) => key.startsWith(`${chapter}:`))
        .flatMap(([, value]) => value),
    ),
  ]
  if (!names.length) return null

  return (
    <div
      className="no-print mb-4 flex [justify-content:safe_center] gap-2 overflow-x-auto pb-1 font-sans"
      role="group"
      aria-label="Follow a speaker"
    >
      {names.map((name) => (
        <Button
          key={name}
          variant={chosen === name ? 'solid' : 'soft'}
          className="shrink-0"
          aria-pressed={chosen === name}
          onClick={() => useUi.getState().setSpeaker(chosen === name ? '' : name)}
        >
          {name}
        </Button>
      ))}
    </div>
  )
}
