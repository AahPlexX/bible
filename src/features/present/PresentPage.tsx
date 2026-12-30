/** Large, quiet slides for a room. */
import { useCallback, useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, ListOrdered, Maximize, Minus, Plus, X } from 'lucide-react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import { useResource } from '../../bible/data'
import { decodeRef, encodeRef, formatRef, parseReference } from '../../bible/reference'
import { useLibrary } from '../../state/library'
import { useSettings } from '../../state/settings'
import { IconButton, Button } from '../../ui/Button'
import { Empty, Peek, Status } from '../../ui/controls'
import { buildSlides, queueFromLesson, type QueueItem } from './slides'

/** Pairings chosen for legibility in bright and darkened rooms. */
const ROOMS = {
  bright: { label: 'Bright room', background: '#ffffff', ink: '#000000' },
  dim: { label: 'Dimmed room', background: '#000000', ink: '#f5f5f5' },
  bold: { label: 'High visibility', background: '#001a4d', ink: '#ffe600' },
}
type Room = keyof typeof ROOMS

function useInitialQueue(): QueueItem[] {
  const [params] = useSearchParams()
  return useState<QueueItem[]>(() => {
    const lessonId = params.get('lesson')
    // A lesson link that no longer resolves presents nothing, not an unrelated default passage.
    if (lessonId !== null) {
      const lesson = useLibrary.getState().records[lessonId]
      return lesson?.kind === 'lesson' ? queueFromLesson(lesson) : []
    }
    const ref = decodeRef(params.get('ref') ?? '')
    return [{ ref: ref ? encodeRef(ref) : 'JHN.3.16' }]
  })[0]
}

export function PresentPage() {
  const { translation } = useSettings()
  const [params] = useSearchParams()
  const lessonId = params.get('lesson')
  const lessonMissing = useLibrary(
    (state) => lessonId !== null && state.records[lessonId]?.kind !== 'lesson',
  )
  const [queue, setQueue] = useState(useInitialQueue())
  const [index, setIndex] = useState(0)
  const [room, setRoom] = useState<Room>('dim')
  const [scale, setScale] = useState(1)
  const navigate = useNavigate()
  const { key } = useLocation()
  const slides = useResource(`${translation}:${JSON.stringify(queue)}`, () =>
    buildSlides(queue, translation),
  )
  const count = slides.data?.length ?? 0
  const slide = slides.data?.[Math.min(index, count - 1)]
  const go = (next: number) => setIndex(Math.min(Math.max(next, 0), count - 1))
  const leave = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen()
    if (key === 'default') navigate('/')
    else navigate(-1)
  }, [key, navigate])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      // A popover that just closed has already used the key.
      if (event.defaultPrevented) return
      if ((event.target as Element).closest('input, select, [role=dialog]')) return
      // A focused button keeps its own Space and Enter behaviour.
      const onButton = Boolean((event.target as Element).closest('button'))
      if (['ArrowRight', 'PageDown'].includes(event.key) || (event.key === ' ' && !onButton))
        setIndex((current) => Math.min(current + 1, count - 1))
      else if (['ArrowLeft', 'PageUp'].includes(event.key))
        setIndex((current) => Math.max(current - 1, 0))
      else if (event.key === 'Escape') leave()
      else return
      event.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [count, leave])

  const { background, ink } = ROOMS[room]
  // Longer verses are set smaller so they stay on one screen.
  const length = slide?.text.length ?? 0
  const fit = scale * (length > 260 ? 0.65 : length > 160 ? 0.8 : 1)

  return (
    <main className="flex min-h-dvh flex-col" style={{ backgroundColor: background, color: ink }}>
      <h1 className="sr-only">Presentation</h1>
      {!slide ? (
        slides.data ? (
          <Empty>
            {lessonMissing
              ? 'This lesson could not be found.'
              : 'Add a passage or heading to show here.'}
          </Empty>
        ) : (
          <Status error={slides.error} retry={slides.retry} />
        )
      ) : (
        // Tapping anywhere advances; the toolbar offers the same for keyboards.
        <div
          className="flex flex-1 cursor-pointer flex-col items-center justify-center gap-6 p-6 sm:p-14"
          onClick={() => go(index + 1)}
        >
          <span
            aria-live="polite"
            className="max-w-[30ch] text-center font-book leading-snug whitespace-pre-line"
            style={{ fontSize: `calc(min(7vw, 9vh) * ${fit})` }}
          >
            {slide.text}
          </span>
          <span className="font-sans text-[max(1rem,2.5vh)] opacity-80">{slide.caption}</span>
        </div>
      )}
      <div
        role="group"
        aria-label="Presentation controls"
        className="flex flex-wrap items-center justify-center gap-1 bg-surface p-1 text-ink"
      >
        {/* aria-disabled keeps focus on the button at either end; go() already clamps. */}
        <IconButton
          label="Previous slide"
          aria-disabled={index <= 0}
          className="aria-disabled:opacity-40"
          onClick={() => go(index - 1)}
        >
          <ChevronLeft aria-hidden="true" className="size-6" />
        </IconButton>
        <span role="status" className="min-w-16 text-center text-sm">
          {count ? Math.min(index + 1, count) : 0} of {count}
        </span>
        <IconButton
          label="Next slide"
          aria-disabled={index >= count - 1}
          className="aria-disabled:opacity-40"
          onClick={() => go(index + 1)}
        >
          <ChevronRight aria-hidden="true" className="size-6" />
        </IconButton>
        <Peek
          label="Queued passages"
          trigger={
            <IconButton label="Queued passages">
              <ListOrdered aria-hidden="true" className="size-5" />
            </IconButton>
          }
        >
          <Queue
            queue={queue}
            onAdd={(item) => setQueue([...queue, item])}
            onJump={(item) => go(slides.data!.findIndex((entry) => entry.item === item))}
          />
        </Peek>
        <IconButton label="Smaller text" onClick={() => setScale(Math.max(0.5, scale - 0.1))}>
          <Minus aria-hidden="true" className="size-5" />
        </IconButton>
        <IconButton label="Larger text" onClick={() => setScale(Math.min(1.8, scale + 0.1))}>
          <Plus aria-hidden="true" className="size-5" />
        </IconButton>
        <label>
          <span className="sr-only">Room lighting</span>
          <select
            className="field"
            value={room}
            onChange={(event) => setRoom(event.target.value as Room)}
          >
            {Object.entries(ROOMS).map(([id, { label }]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </label>
        {document.fullscreenEnabled && (
          <IconButton
            label="Full screen"
            onClick={() =>
              void (document.fullscreenElement
                ? document.exitFullscreen()
                : document.documentElement.requestFullscreen())
            }
          >
            <Maximize aria-hidden="true" className="size-5" />
          </IconButton>
        )}
        <IconButton label="Leave presentation" onClick={leave}>
          <X aria-hidden="true" className="size-5" />
        </IconButton>
      </div>
    </main>
  )
}

function Queue({
  queue,
  onAdd,
  onJump,
}: {
  queue: QueueItem[]
  onAdd: (item: QueueItem) => void
  onJump: (item: number) => void
}) {
  const [typed, setTyped] = useState('')
  const reference = parseReference(typed)
  return (
    <div className="space-y-2">
      <ol>
        {queue.map((item, index) => (
          <li key={index}>
            <Button variant="ghost" className="w-full justify-start" onClick={() => onJump(index)}>
              {'title' in item ? item.title : formatRef(decodeRef(item.ref)!)}
            </Button>
          </li>
        ))}
      </ol>
      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          if (!reference) return
          onAdd({ ref: encodeRef(reference) })
          setTyped('')
          // The Add button disables itself, so keep focus inside the popover.
          event.currentTarget.querySelector('input')?.focus()
        }}
      >
        <label className="flex-1">
          <span className="sr-only">Queue another passage</span>
          <input
            className="field"
            placeholder="Queue a passage"
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
          />
        </label>
        <Button type="submit" disabled={!reference}>
          Add
        </Button>
      </form>
    </div>
  )
}
