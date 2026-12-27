import { useEffect, useSyncExternalStore } from 'react'
import { createHashRouter, Navigate, RouterProvider } from 'react-router'
import { decodeRef, readerPath } from '../bible/reference'
import { recordsOf, useLibrary } from '../state/library'
import { deviceId } from '../features/sync/position'
import { ReaderRoute } from '../features/reader/ReaderPage'
import { Status } from '../ui/controls'
import { ButtonLink } from '../ui/Button'
import { AppShell } from './AppShell'
import { useTheme } from './useTheme'

/** Opens wherever this device last was. */
function Home() {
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
      <ButtonLink to="/" reloadDocument>
        Back to reading
      </ButtonLink>
    </div>
  )
}

const router = createHashRouter([
  {
    element: <AppShell />,
    errorElement: <Problem />,
    HydrateFallback: Status,
    children: [
      {
        errorElement: <Problem />,
        children: [
          { index: true, element: <Home /> },
          { path: 'read/:book/:chapter/:verse?', element: <ReaderRoute /> },
          {
            path: 'search',
            lazy: async () => ({
              Component: (await import('../features/search/SearchPage')).SearchPage,
            }),
          },
          {
            path: 'topics/:topic?',
            lazy: async () => ({
              Component: (await import('../features/topics/TopicsPage')).TopicsPage,
            }),
          },
          {
            path: 'library',
            lazy: async () => ({
              Component: (await import('../features/annotate/LibraryPage')).LibraryPage,
            }),
          },
          {
            path: 'plans',
            lazy: async () => ({
              Component: (await import('../features/plans/PlansPage')).PlansPage,
            }),
          },
          {
            path: 'memorize',
            lazy: async () => ({
              Component: (await import('../features/memorize/MemorizePage')).MemorizePage,
            }),
          },
          {
            path: 'groups',
            lazy: async () => ({
              Component: (await import('../features/groups/GroupsPage')).GroupsPage,
            }),
          },
          {
            path: 'groups/:id',
            lazy: async () => ({
              Component: (await import('../features/groups/GroupPage')).GroupPage,
            }),
          },
          {
            path: 'join',
            lazy: async () => ({
              Component: (await import('../features/groups/JoinPage')).JoinPage,
            }),
          },
          {
            path: 'map',
            lazy: async () => ({ Component: (await import('../features/maps/MapPage')).MapPage }),
          },
          {
            path: 'timeline',
            lazy: async () => ({
              Component: (await import('../features/timeline/TimelinePage')).TimelinePage,
            }),
          },
          {
            path: 'card',
            lazy: async () => ({
              Component: (await import('../features/share/CardPage')).CardPage,
            }),
          },
          {
            path: 'print',
            lazy: async () => ({
              Component: (await import('../features/print/PrintPage')).PrintPage,
            }),
          },
          {
            path: 'settings',
            lazy: async () => ({
              Component: (await import('../features/settings/SettingsPage')).SettingsPage,
            }),
          },
          { path: '*', element: <Navigate to="/" replace /> },
        ],
      },
    ],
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
  useTheme(hydrated)

  useEffect(() => {
    if (!hydrated) return
    void import('../features/sync/pairing').then(({ resumePairing }) => resumePairing())
  }, [hydrated])

  return hydrated ? <RouterProvider router={router} /> : <Status />
}
