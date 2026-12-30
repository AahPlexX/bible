import { useEffect, useSyncExternalStore, type ComponentType } from 'react'
import { createHashRouter, Navigate, RouterProvider } from 'react-router'
import { decodeRef, readerPath } from '../bible/reference'
import { HomePage } from '../features/home/HomePage'
import { watchShared } from '../features/privacy/publish'
import { ReaderRoute } from '../features/reader/ReaderPage'
import { TodayRedirect } from '../features/reminders/TodayRedirect'
import { watchReminders } from '../features/reminders/watch'
import { deviceId } from '../features/sync/position'
import { recordsOf, useLibrary } from '../state/library'
import { watchOtherTabs } from '../state/otherTabs'
import { useUi } from '../state/ui'
import { Button } from '../ui/Button'
import { Status } from '../ui/controls'
import { AppShell } from './AppShell'
import { useTheme } from './useTheme'

/** Opens wherever this device last was. */
function Resume() {
  const positions = recordsOf(useLibrary.getState().records, 'position')
  const mine = positions.find((position) => position.device === deviceId())
  const ref = decodeRef(mine?.ref ?? '') ?? { book: 'JHN', chapter: 1 }
  return <Navigate to={readerPath(ref)} replace />
}

function Problem() {
  return (
    <div className="page space-y-3">
      <p role="alert">
        This page could not load. If you are offline, it may not be saved on this device yet.
      </p>
      {/* A full load: a #/ link only changes the hash, so stale code would keep running. */}
      <Button onClick={() => window.location.replace(import.meta.env.BASE_URL)}>
        Back to the home page
      </Button>
    </div>
  )
}

/** A route whose code is downloaded the first time it is visited. */
function page<M>(path: string, load: () => Promise<M>, pick: (module: M) => ComponentType) {
  return { path, lazy: async () => ({ Component: pick(await load()) }) }
}

const PAGES = [
  page(
    'search',
    () => import('../features/search/SearchPage'),
    (m) => m.SearchPage,
  ),
  page(
    'topics/:topic?',
    () => import('../features/topics/TopicsPage'),
    (m) => m.TopicsPage,
  ),
  page(
    'library',
    () => import('../features/annotate/LibraryPage'),
    (m) => m.LibraryPage,
  ),
  page(
    'plans',
    () => import('../features/plans/PlansPage'),
    (m) => m.PlansPage,
  ),
  page(
    'memorize',
    () => import('../features/memorize/MemorizePage'),
    (m) => m.MemorizePage,
  ),
  page(
    'groups',
    () => import('../features/groups/GroupsPage'),
    (m) => m.GroupsPage,
  ),
  page(
    'groups/:id',
    () => import('../features/groups/GroupPage'),
    (m) => m.GroupPage,
  ),
  page(
    'join',
    () => import('../features/groups/JoinPage'),
    (m) => m.JoinPage,
  ),
  page(
    'map',
    () => import('../features/maps/MapPage'),
    (m) => m.MapPage,
  ),
  page(
    'timeline',
    () => import('../features/timeline/TimelinePage'),
    (m) => m.TimelinePage,
  ),
  page(
    'card',
    () => import('../features/share/CardPage'),
    (m) => m.CardPage,
  ),
  page(
    'print',
    () => import('../features/print/PrintPage'),
    (m) => m.PrintPage,
  ),
  page(
    'settings',
    () => import('../features/settings/SettingsPage'),
    (m) => m.SettingsPage,
  ),
  page(
    'words',
    () => import('../features/words/WordsPage'),
    (m) => m.WordsPage,
  ),
  page(
    'bundle',
    () => import('../features/bundles/BundlePage'),
    (m) => m.BundlePage,
  ),
  page(
    'lessons',
    () => import('../features/lessons/LessonsPage'),
    (m) => m.LessonsPage,
  ),
  page(
    'diagram',
    () => import('../features/diagram/DiagramPage'),
    (m) => m.DiagramPage,
  ),
  page(
    'family',
    () => import('../features/family/FamilyPage'),
    (m) => m.FamilyPage,
  ),
  page(
    'live',
    () => import('../features/live/LivePage'),
    (m) => m.LivePage,
  ),
  page(
    'prayer',
    () => import('../features/prayer/PrayerPage'),
    (m) => m.PrayerPage,
  ),
  page(
    'seasons',
    () => import('../features/seasons/SeasonsPage'),
    (m) => m.SeasonsPage,
  ),
  page(
    'start',
    () => import('../features/start/StartPage'),
    (m) => m.StartPage,
  ),
  page(
    'coverage',
    () => import('../features/coverage/CoveragePage'),
    (m) => m.CoveragePage,
  ),
]

const router = createHashRouter([
  {
    element: <AppShell />,
    errorElement: <Problem />,
    HydrateFallback: Status,
    children: [
      {
        errorElement: <Problem />,
        children: [
          { index: true, element: <HomePage /> },
          { path: 'read', element: <Resume /> },
          { path: 'read/:book/:chapter/:verse?', element: <ReaderRoute /> },
          { path: 'today', element: <TodayRedirect /> },
          ...PAGES,
          { path: '*', element: <Navigate to="/" replace /> },
        ],
      },
    ],
  },
  // The room presentation fills the screen, without the app around it.
  {
    ...page(
      'present',
      () => import('../features/present/PresentPage'),
      (m) => m.PresentPage,
    ),
    errorElement: <Problem />,
    HydrateFallback: Status,
  },
])

/** Wait for saved data before rendering, so nothing is overwritten by defaults. */
function useHydrated() {
  return useSyncExternalStore(
    (notify) => useLibrary.persist.onFinishHydration(notify),
    () => useLibrary.persist.hasHydrated(),
  )
}

export function App() {
  const hydrated = useHydrated()
  const readFailed = useUi((state) => state.storageError === 'read')
  useTheme(hydrated)

  useEffect(() => {
    if (!hydrated) return
    // Asks the browser to keep saved notes and highlights when space runs low.
    void navigator.storage?.persist?.()
    const pairing = import('../features/sync/pairing').then(({ resumePairing }) => resumePairing())
    pairing.catch(console.error)
    const stopFollowingTabs = watchOtherTabs()
    const stopSharing = watchShared()
    const stopReminding = watchReminders()
    return () => {
      void pairing.then((stop) => stop?.()).catch(() => {})
      stopFollowingTabs()
      stopSharing()
      stopReminding()
    }
  }, [hydrated])

  if (hydrated) return <RouterProvider router={router} />
  if (readFailed)
    return (
      <Status
        error={new Error('Your saved data could not be opened. Allow this site to store data.')}
        retry={() => window.location.reload()}
      />
    )
  return <Status />
}
