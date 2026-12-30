import { useEffect, useRef } from 'react'
import { Minimize2 } from 'lucide-react'
import { Outlet, useLocation } from 'react-router'
import { PlayerBar } from '../features/audio/PlayerBar'
import { useUi } from '../state/ui'
import { Button } from '../ui/Button'
import { cx } from '../ui/cx'
import { LazySecondPane, RouteProgress } from './Lazy'
import { Navigation } from './Navigation'
import { Overlays } from './Overlays'
import { pageTitle } from './pageTitle'
import { WhatsNew } from './WhatsNew'

/** Height of the second pane on narrow screens, and its width on wide ones. */
const SPLIT = {
  narrow: '[--pane-height:30dvh] docked:[--pane-width:30vw]',
  even: '[--pane-height:45dvh] docked:[--pane-width:45vw]',
  wide: '[--pane-height:65dvh] docked:[--pane-width:60vw]',
}

export function AppShell() {
  const focus = useUi((state) => state.focus)
  const recalled = useUi((state) => state.recalled)
  const dialog = useUi((state) => state.dialog)
  const panel = useUi((state) => state.panel)
  const second = useUi((state) => state.second)
  const split = useUi((state) => state.split)
  const { pathname } = useLocation()
  const reading = pathname.startsWith('/read')
  const pane = reading ? second : null
  // On wide screens the text makes room for the side panel instead of hiding under it.
  const beside =
    (panel !== null && panel.type !== 'echo') || dialog === 'display' || dialog === 'sound'

  // Name the page for tabs, history and screen readers. Arriving on a different page also
  // moves focus to it; stepping between chapters does not, so Next can be pressed again.
  const section = pathname.split('/')[1] ?? ''
  const previousSection = useRef(section)
  useEffect(() => {
    document.title = pageTitle(pathname)
    if (previousSection.current === section) return
    previousSection.current = section
    const active = document.activeElement
    if (!active || !document.getElementById('main')?.contains(active))
      document.getElementById('main')?.focus({ preventScroll: true })
  }, [pathname, section])

  // Leaving a page closes whatever was floating over it.
  useEffect(() => {
    const { openDialog, openPanel, select, setFocus, setPace, setStill } = useUi.getState()
    openDialog(null)
    openPanel(null)
    select(null)
    if (!pathname.startsWith('/read')) {
      setFocus(false)
      setPace(false)
      setStill(false)
    }
  }, [pathname])

  return (
    <div
      className={cx(
        'flex min-h-dvh flex-col',
        pane
          ? cx(
              SPLIT[split],
              'print:pr-0 docked:pr-(--pane-width) docked:[--pane-height:0px] docked:[--panel-width:var(--pane-width)]',
            )
          : beside &&
              'print:pr-0 docked:pr-[min(26rem,45vw)] docked:[--panel-width:min(26rem,45vw)]',
        focus
          ? '[--nav-height:0rem]'
          : '[--nav-height:calc(4rem+env(safe-area-inset-bottom))] print:pl-0 docked:pl-24 docked:[--nav-height:0rem]',
      )}
    >
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-accent p-3 text-on-accent focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
        onClick={(event) => {
          event.preventDefault()
          document.getElementById('main')?.focus()
        }}
      >
        Skip to content
      </a>
      <RouteProgress />
      {!focus && <Navigation />}
      <main
        id="main"
        tabIndex={-1}
        className="flex-1 pb-[calc(var(--nav-height)+var(--pane-height,0px)+1rem)] print:pb-0"
      >
        <Outlet />
      </main>
      <div
        className={cx(
          'no-print sticky bottom-[calc(var(--nav-height)+var(--pane-height,0px))] z-20',
          focus && !recalled && 'hidden',
        )}
      >
        <PlayerBar />
      </div>
      {pane && <LazySecondPane passage={pane} />}
      {focus && <FocusExit />}
      <Overlays />
      <WhatsNew />
      <Toast />
    </div>
  )
}

/** Controls stay out of the way until the pointer moves or the screen edge is tapped. */
function FocusExit() {
  const visible = useUi((state) => state.recalled)

  useEffect(() => {
    let timer = 0
    // Going inert would drop keyboard focus inside the header, so only keyboard focus keeps it up.
    const hide = () => {
      const active = document.activeElement
      if (!(active?.closest('header') && active.matches(':focus-visible')))
        useUi.getState().setRecalled(false)
    }
    const show = () => {
      useUi.getState().setRecalled(true)
      window.clearTimeout(timer)
      timer = window.setTimeout(hide, 3000)
    }
    const onPointerDown = (event: PointerEvent) => {
      if (event.clientY < 80 || event.clientY > window.innerHeight - 80) show()
    }
    const onKey = (event: KeyboardEvent) => {
      // Escape that closed a panel or popover is not also a request to leave.
      if (event.key === 'Escape' && !event.defaultPrevented) useUi.getState().setFocus(false)
      else show()
    }
    show()
    window.addEventListener('mousemove', show)
    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKey)
    return () => {
      window.clearTimeout(timer)
      useUi.getState().setRecalled(false)
      window.removeEventListener('mousemove', show)
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKey)
    }
  }, [])

  return (
    <div
      className={cx(
        'no-print fixed right-3 bottom-[calc(var(--player-height,0px)+0.75rem)] z-30 transition-opacity focus-within:opacity-100',
        // Hidden controls must not take taps meant for the text beneath them.
        visible ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0',
      )}
    >
      <Button onClick={() => useUi.getState().setFocus(false)}>
        <Minimize2 aria-hidden="true" className="size-4" /> Show controls
      </Button>
    </div>
  )
}

function Toast() {
  const toast = useUi((state) => state.toast)
  const undo = useUi((state) => state.undo)
  const storageError = useUi((state) => state.storageError)

  useEffect(() => {
    if (!toast) return
    // Longer when there is something to press.
    const timer = window.setTimeout(() => useUi.getState().notify(''), undo ? 10_000 : 4000)
    return () => window.clearTimeout(timer)
  }, [toast, undo])

  return (
    <div className="no-print pointer-events-none fixed inset-x-4 top-4 z-[60] flex flex-col items-center gap-2">
      <p
        role="alert"
        className={cx(
          storageError && 'card pointer-events-auto border-accent text-sm font-medium shadow-lg',
        )}
      >
        {storageError === 'write' &&
          'Your last change could not be saved. Free some space, then make a backup from Settings.'}
      </p>
      <div
        role="status"
        className={cx(
          toast &&
            'pointer-events-auto flex items-center gap-3 rounded-full bg-ink px-4 py-2 text-sm text-page shadow-lg',
        )}
      >
        {toast}
        {toast && undo && (
          <button
            type="button"
            className="min-h-8 font-semibold underline underline-offset-2"
            onClick={() => {
              undo()
              useUi.getState().notify('Restored')
            }}
          >
            Undo
          </button>
        )}
      </div>
    </div>
  )
}
