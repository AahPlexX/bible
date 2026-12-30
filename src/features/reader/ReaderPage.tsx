import { lazy, Suspense, useEffect, useMemo, useRef, useState, type TouchEvent } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router'
import {
  adjacentChapter,
  decodeRef,
  encodeRef,
  formatRef,
  readerPath,
  type Ref,
} from '../../bible/reference'
import { useSettings, getSettings } from '../../state/settings'
import { useTrail, useUi } from '../../state/ui'
import { ButtonLink } from '../../ui/Button'
import { cx } from '../../ui/cx'
import { useLive } from '../live/session'
import { LiveBar } from '../live/LiveBar'
import { savePosition } from '../sync/position'
import { ResumeBanner } from '../sync/ResumeBanner'
import { MilestoneBanner } from '../seasons/MilestoneBanner'
import { useTabs, type Tab } from '../tabs/store'
import { topVerse } from './anchor'
import { ChapterView } from './ChapterView'
import { usePhraseSelection } from './phraseSelection'
import { ReaderHeader } from './ReaderHeader'
import { ReadHint } from './ReadHint'
import { SelectionBar } from './SelectionBar'
import { verseElementId } from './verseId'
import { useVisitTracking } from '../coverage/visits'

const PathBanner = lazy(() =>
  import('../start/PathBanner').then((m) => ({ default: m.PathBanner })),
)
const PaceGuide = lazy(() => import('../pace/PaceGuide').then((m) => ({ default: m.PaceGuide })))
const StillnessPause = lazy(() =>
  import('../stillness/StillnessPause').then((m) => ({ default: m.StillnessPause })),
)

/** Set when the visitor switches tabs. */
const useTabState = () => (useLocation().state as { tab?: string } | null)?.tab

export function ReaderRoute() {
  const { book = '', chapter = '', verse } = useParams()
  const tab = useTabState()
  const target = decodeRef([book, chapter, verse].filter(Boolean).join('.'))
  if (!target) return <Navigate to="/" replace />
  // A new passage, or another tab, starts a fresh reading flow.
  return <Reader key={`${encodeRef(target)}:${tab}`} target={target} />
}

/** Returning within half an hour counts as the same sitting. */
const SITTING_MS = 30 * 60_000
const PAUSED_AT = 'bible-paused-at'

function startsNewSitting(): boolean {
  const last = Number(sessionStorage.getItem(PAUSED_AT))
  sessionStorage.setItem(PAUSED_AT, String(Date.now()))
  return Date.now() - last > SITTING_MS
}

export const FONTS = { book: 'font-book', clean: 'font-sans', legible: 'font-legible' }

/** Infinite reading is capped so a long session does not grow the page without bound. */
const MAX_CHAPTERS = 12

/** The tab being returned to, when this navigation came from switching tabs. */
function useRestoredTab(): Tab | undefined {
  const id = useTabState()
  const [tab] = useState(() => useTabs.getState().tabs.find((item) => item.id === id))
  return tab
}

function Reader({ target }: { target: Ref }) {
  const settings = useSettings()
  const navigate = useNavigate()
  const restored = useRestoredTab()
  const inPathway = useSearchParams()[0].has('path')
  const [stream, setStream] = useState<Ref[]>([{ book: target.book, chapter: target.chapter }])
  const [loaded, setLoaded] = useState(0)
  const article = useRef<HTMLElement>(null)
  const sentinel = useRef<HTMLDivElement>(null)
  const swipe = useRef<{ x: number; y: number }>(null)
  const focus = useUi((state) => state.focus)
  const pace = useUi((state) => state.pace)
  const still = useUi((state) => state.still)
  const [paused, setPaused] = useState(false)
  if (still && !paused) setPaused(true)
  usePhraseSelection()
  useVisitTracking()

  const previous = adjacentChapter(target, -1)
  const last = stream[stream.length - 1]
  // Memoised so that the scroll observer below is not rebuilt on every render.
  const next = useMemo(() => adjacentChapter(last, 1), [last])

  useEffect(() => {
    const ui = useUi.getState()
    useTrail.getState().visit(target)
    ui.setLocation(target)
    ui.select(null)
    ui.openPanel(null)
    ui.setSpeaker('')
    savePosition(target)
    const anchor =
      restored?.verse !== undefined
        ? { ...target, verse: restored.verse, offset: restored.offset ?? 0 }
        : undefined
    useTabs.getState().track(target, anchor)
    if (!restored) window.scrollTo(0, 0)
    const following = useLive.getState().code && !useLive.getState().hosting
    if (getSettings().stillness !== 'off' && !restored && !following && startsNewSitting())
      ui.setStill(true)
    // The route key guarantees one mount per navigation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Header, saved position and tab follow whatever is at the top of the screen.
  useEffect(() => {
    let settle: number
    let remember: number
    const onScroll = () => {
      const sections = [...(article.current?.querySelectorAll<HTMLElement>('[data-chapter]') ?? [])]
      const top = sections.findLast((section) => section.getBoundingClientRect().top < 160)
      const ref = decodeRef((top ?? sections[0])?.dataset.chapter ?? '')
      window.clearTimeout(remember)
      remember = window.setTimeout(() => {
        const anchor = article.current && topVerse(article.current)
        if (anchor) useTabs.getState().track(anchor, anchor)
      }, 150)
      const { location, setLocation } = useUi.getState()
      if (!ref || (location?.book === ref.book && location.chapter === ref.chapter)) return
      setLocation(ref)
      window.clearTimeout(settle)
      settle = window.setTimeout(() => {
        savePosition(ref)
        useTrail.getState().visit(ref)
      }, 1500)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.clearTimeout(settle)
      window.clearTimeout(remember)
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  useEffect(() => {
    const node = sentinel.current
    if (!node || !next || !settings.continuous || stream.length >= MAX_CHAPTERS) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0].isIntersecting) return
        observer.disconnect()
        setStream((current) => [...current, next])
      },
      { rootMargin: '600px' },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [next, settings.continuous, stream.length])

  const scrollToTarget = () => {
    setLoaded((count) => count + 1)
    const verse = restored?.verse ?? target.verse
    if (!verse) return
    const node = document.getElementById(verseElementId(target.book, target.chapter, verse))
    if (restored?.offset !== undefined && node)
      window.scrollBy(0, node.getBoundingClientRect().top - restored.offset)
    else node?.scrollIntoView({ block: 'center' })
  }

  const onTouchEnd = (event: TouchEvent) => {
    const start = swipe.current
    if (!start || !window.getSelection()?.isCollapsed) return
    const { clientX, clientY } = event.changedTouches[0]
    const dx = clientX - start.x
    if (Math.abs(dx) < 90 || Math.abs(clientY - start.y) > 50) return
    // Relative to the chapter on screen, which continuous scrolling may have changed.
    const current = useUi.getState().location ?? target
    const destination = adjacentChapter(current, dx < 0 ? 1 : -1)
    if (destination) navigate(readerPath(destination))
  }

  const comparing = settings.compare.length > 0

  return (
    <>
      <ReaderHeader />
      <ResumeBanner />
      <MilestoneBanner />
      <Suspense fallback={null}>{inPathway && <PathBanner />}</Suspense>
      <LiveBar target={target} loaded={loaded} />
      {!focus && <ReadHint />}
      <article
        ref={article}
        className={cx(
          FONTS[settings.font],
          'mx-auto w-full px-4 pb-40 sm:px-6',
          paused && !still && 'motion-safe:animate-[arrive_0.6s_ease-out]',
        )}
        style={{
          fontSize: `${settings.fontSize / 16}rem`,
          lineHeight: settings.lineHeight,
          maxWidth: `${settings.columnWidth * (comparing ? 1 + settings.compare.length * 0.5 : 1)}ch`,
        }}
        onTouchStart={(event) => {
          const touch = event.touches[0]
          swipe.current = { x: touch.clientX, y: touch.clientY }
        }}
        onTouchEnd={onTouchEnd}
      >
        {previous && !focus && (
          <div className="no-print mt-4 text-center font-sans text-base">
            <ButtonLink variant="ghost" to={readerPath(previous)}>
              <ChevronLeft aria-hidden="true" className="size-4" /> {formatRef(previous)}
            </ButtonLink>
          </div>
        )}
        {stream.map((ref, index) => (
          <ChapterView
            key={encodeRef(ref)}
            book={ref.book}
            chapter={ref.chapter}
            target={index === 0 ? target : undefined}
            onReady={index === 0 ? scrollToTarget : undefined}
          />
        ))}
        <div ref={sentinel} />
        {next && !focus && (
          <nav aria-label="Next chapter" className="no-print my-8 text-center font-sans text-base">
            <ButtonLink to={readerPath(next)}>
              {formatRef(next)} <ChevronRight aria-hidden="true" className="size-4" />
            </ButtonLink>
          </nav>
        )}
      </article>
      <SelectionBar />
      <Suspense fallback={null}>
        {pace && <PaceGuide />}
        {still && <StillnessPause />}
      </Suspense>
    </>
  )
}
