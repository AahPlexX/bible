import { useEffect, useState } from 'react'
import {
  BookOpen,
  Brain,
  CalendarDays,
  Clock,
  Compass,
  Ellipsis,
  Library,
  Map,
  Minimize2,
  Search,
  Settings,
  Users,
} from 'lucide-react'
import { NavLink, Outlet, useLocation } from 'react-router'
import { useUi } from '../state/ui'
import { Button } from '../ui/Button'
import { cx } from '../ui/cx'
import { PlayerBar } from '../features/audio/PlayerBar'
import { DisplayPanel } from '../features/display/DisplayPanel'
import { TrailDrawer } from '../features/history/TrailDrawer'
import { Picker } from '../features/navigation/Picker'
import { CopyDialog } from '../features/share/CopyDialog'
import { StudyPanel } from '../features/study/StudyPanel'

export const SECTIONS = [
  { to: '/', label: 'Read', icon: BookOpen, primary: true },
  { to: '/search', label: 'Search', icon: Search, primary: true },
  { to: '/topics', label: 'Topics', icon: Compass, primary: true },
  { to: '/library', label: 'Library', icon: Library, primary: true },
  { to: '/plans', label: 'Plans', icon: CalendarDays, primary: false },
  { to: '/memorize', label: 'Memorize', icon: Brain, primary: false },
  { to: '/groups', label: 'Groups', icon: Users, primary: false },
  { to: '/map', label: 'Maps', icon: Map, primary: false },
  { to: '/timeline', label: 'Timeline', icon: Clock, primary: false },
  { to: '/settings', label: 'Settings', icon: Settings, primary: false },
]

export function AppShell() {
  const focus = useUi((state) => state.focus)
  const dialog = useUi((state) => state.dialog)
  const recalled = useUi((state) => state.recalled)
  const panel = useUi((state) => state.panel)
  // On wide screens the text makes room for the side panel instead of hiding under it.
  const beside = panel !== null || dialog === 'display'
  const { pathname } = useLocation()

  // Leaving a page closes whatever was floating over it.
  useEffect(() => {
    const { openDialog, openPanel, select, setFocus } = useUi.getState()
    openDialog(null)
    openPanel(null)
    select(null)
    if (!pathname.startsWith('/read')) setFocus(false)
  }, [pathname])

  return (
    <div
      className={cx(
        'flex min-h-dvh flex-col',
        beside && 'lg:pr-[26rem] lg:[--panel-width:26rem] print:pr-0',
        focus
          ? '[--nav-height:0rem]'
          : '[--nav-height:calc(4rem+env(safe-area-inset-bottom))] lg:pl-24 lg:[--nav-height:0rem] print:pl-0',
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
      {!focus && <Navigation />}
      <main id="main" tabIndex={-1} className="flex-1 pb-[calc(var(--nav-height)+1rem)] print:pb-0">
        <Outlet />
      </main>
      <div
        className={cx('no-print sticky bottom-(--nav-height) z-20', focus && !recalled && 'hidden')}
      >
        <PlayerBar />
      </div>
      {focus && <FocusExit />}
      <StudyPanel />
      {dialog === 'picker' && <Picker />}
      {dialog === 'display' && <DisplayPanel />}
      {dialog === 'trail' && <TrailDrawer />}
      {dialog === 'copy' && <CopyDialog />}
      <Toast />
    </div>
  )
}

const NAV_ITEM =
  'flex min-h-12 min-w-14 flex-col items-center justify-center gap-0.5 rounded-lg px-2 text-[0.7rem] font-medium text-muted aria-[current=page]:text-accent aria-[current=page]:bg-sunken'

function Navigation() {
  const [more, setMore] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => setMore(false), [pathname])
  const reading = pathname.startsWith('/read')

  return (
    <nav
      aria-label="Main"
      className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:inset-y-0 lg:right-auto lg:w-24 lg:overflow-y-auto lg:border-t-0 lg:border-r"
    >
      {more && (
        <ul
          id="more-sections"
          className="grid grid-cols-3 gap-2 border-b border-line bg-surface p-3 lg:hidden"
        >
          {SECTIONS.filter((section) => !section.primary).map((section) => (
            <li key={section.to}>
              <NavLink to={section.to} className={NAV_ITEM}>
                <section.icon aria-hidden="true" className="size-5" />
                {section.label}
              </NavLink>
            </li>
          ))}
        </ul>
      )}
      <ul className="flex h-16 items-center justify-around lg:h-auto lg:flex-col lg:gap-1 lg:py-3">
        {SECTIONS.map((section) => (
          <li key={section.to} className={section.primary ? undefined : 'hidden lg:block'}>
            <NavLink
              to={section.to}
              className={NAV_ITEM}
              aria-current={section.to === '/' && reading ? 'page' : undefined}
              end={section.to === '/'}
            >
              <section.icon aria-hidden="true" className="size-5" />
              {section.label}
            </NavLink>
          </li>
        ))}
        <li className="lg:hidden">
          <button
            type="button"
            className={NAV_ITEM}
            aria-expanded={more}
            aria-controls="more-sections"
            onClick={() => setMore(!more)}
          >
            <Ellipsis aria-hidden="true" className="size-5" />
            More
          </button>
        </li>
      </ul>
    </nav>
  )
}

/** Controls stay out of the way until the pointer moves or the screen edge is tapped. */
function FocusExit() {
  const visible = useUi((state) => state.recalled)

  useEffect(() => {
    let timer = 0
    const show = () => {
      useUi.getState().setRecalled(true)
      window.clearTimeout(timer)
      timer = window.setTimeout(() => useUi.getState().setRecalled(false), 3000)
    }
    const onPointerDown = (event: PointerEvent) => {
      if (event.clientY < 80 || event.clientY > window.innerHeight - 80) show()
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') useUi.getState().setFocus(false)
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
        'no-print fixed right-3 bottom-3 z-30 transition-opacity focus-within:opacity-100',
        visible ? 'opacity-100' : 'opacity-0',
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

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => useUi.getState().notify(''), 4000)
    return () => window.clearTimeout(timer)
  }, [toast])

  return (
    <div
      role="status"
      className="no-print pointer-events-none fixed inset-x-4 top-4 z-[60] flex justify-center"
    >
      {toast && (
        <p className="rounded-full bg-ink px-4 py-2 text-sm text-page shadow-lg">{toast}</p>
      )}
    </div>
  )
}
