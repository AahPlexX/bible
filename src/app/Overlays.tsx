/**
 * Panels and sheets that float over the page. Each is downloaded the first time it is
 * opened, which keeps the first load small; the service worker keeps them for offline use.
 */
import { lazy, Suspense } from 'react'
import { useUi } from '../state/ui'

const StudyPanel = lazy(() =>
  import('../features/study/StudyPanel').then((m) => ({ default: m.StudyPanel })),
)

const DIALOGS = {
  picker: lazy(() => import('../features/navigation/Picker').then((m) => ({ default: m.Picker }))),
  display: lazy(() =>
    import('../features/display/DisplayPanel').then((m) => ({ default: m.DisplayPanel })),
  ),
  trail: lazy(() =>
    import('../features/history/TrailDrawer').then((m) => ({ default: m.TrailDrawer })),
  ),
  copy: lazy(() => import('../features/share/CopyDialog').then((m) => ({ default: m.CopyDialog }))),
  tools: lazy(() =>
    import('../features/reader/ToolsSheet').then((m) => ({ default: m.ToolsSheet })),
  ),
  sound: lazy(() =>
    import('../features/audio/SoundSheet').then((m) => ({ default: m.SoundSheet })),
  ),
}

export function Overlays() {
  const panel = useUi((state) => state.panel)
  const dialog = useUi((state) => state.dialog)
  const Dialog = dialog && DIALOGS[dialog]
  return (
    <>
      <Suspense fallback={null}>{panel && <StudyPanel />}</Suspense>
      <Suspense fallback={null}>{Dialog && <Dialog />}</Suspense>
    </>
  )
}
