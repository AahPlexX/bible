import { useEffect, useRef, useState, type TouchEvent } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Navigate, useNavigate, useParams } from 'react-router'
import {
  adjacentChapter,
  decodeRef,
  encodeRef,
  formatRef,
  readerPath,
  type Ref,
} from '../../bible/reference'
import { useSettings } from '../../state/settings'
import { useTrail, useUi } from '../../state/ui'
import { ButtonLink } from '../../ui/Button'
import { savePosition } from '../sync/position'
import { ResumeBanner } from '../sync/ResumeBanner'
import { ChapterView, verseElementId } from './ChapterView'
import { usePhraseSelection } from './phraseSelection'
import { ReaderHeader } from './ReaderHeader'
import { SelectionBar } from './SelectionBar'

export function ReaderRoute() {
  const { book = '', chapter = '', verse } = useParams()
  const target = decodeRef([book, chapter, verse].filter(Boolean).join('.'))
  if (!target) return <Navigate to="/" replace />
  // A new passage starts a fresh reading flow.
  return <Reader key={encodeRef(target)} target={target} />
}

const FONTS = { book: 'font-book', clean: 'font-sans', legible: 'font-legible' }

/** Infinite reading is capped so a long session does not grow the page without bound. */
const MAX_CHAPTERS = 12

function Reader({ target }: { target: Ref }) {
  const settings = useSettings()
  const navigate = useNavigate()
  const [stream, setStream] = useState<Ref[]>([{ book: target.book, chapter: target.chapter }])
  const sentinel = useRef<HTMLDivElement>(null)
  const swipe = useRef<{ x: number; y: number }>(null)
  usePhraseSelection()
  const focus = useUi((state) => state.focus)

  const previous = adjacentChapter(target, -1)
  const last = stream[stream.length - 1]
  const next = adjacentChapter(last, 1)

  useEffect(() => {
    useTrail.getState().visit(target)
    useUi.getState().setLocation(target)
    useUi.getState().select(null)
    useUi.getState().openPanel(null)
    savePosition(target)
    window.scrollTo(0, 0)
    // The route key guarantees one mount per target.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Header and saved position follow whichever chapter is at the top of the screen.
  useEffect(() => {
    let timer: number
    const onScroll = () => {
      const sections = [...document.querySelectorAll<HTMLElement>('[data-chapter]')]
      const top = sections.findLast((section) => section.getBoundingClientRect().top < 160)
      const ref = decodeRef((top ?? sections[0])?.dataset.chapter ?? '')
      const { location, setLocation } = useUi.getState()
      if (!ref || (location?.book === ref.book && location.chapter === ref.chapter)) return
      setLocation(ref)
      window.clearTimeout(timer)
      timer = window.setTimeout(() => {
        savePosition(ref)
        useTrail.getState().visit(ref)
      }, 1500)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.clearTimeout(timer)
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
    if (!target.verse) return
    document
      .getElementById(verseElementId(target.book, target.chapter, target.verse))
      ?.scrollIntoView({ block: 'center' })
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
      <article
        className={`${FONTS[settings.font]} mx-auto w-full px-4 pb-40 sm:px-6`}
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
    </>
  )
}
