/**
 * Panels and sheets that float over the page. Each is downloaded the first time it is
 * opened, which keeps the first load small; the service worker keeps them for offline use.
 */
import { useUi } from '../state/ui'
import { LazyPart } from './Lazy'

const loadStudyPanel = () =>
  import('../features/study/StudyPanel').then((m) => ({ default: m.StudyPanel }))

const DIALOGS = {
  picker: () => import('../features/navigation/Picker').then((m) => ({ default: m.Picker })),
  display: () =>
    import('../features/display/DisplayPanel').then((m) => ({ default: m.DisplayPanel })),
  trail: () => import('../features/history/TrailDrawer').then((m) => ({ default: m.TrailDrawer })),
  copy: () => import('../features/share/CopyDialog').then((m) => ({ default: m.CopyDialog })),
  tools: () => import('../features/reader/ToolsSheet').then((m) => ({ default: m.ToolsSheet })),
  sound: () => import('../features/audio/SoundSheet').then((m) => ({ default: m.SoundSheet })),
}

export function Overlays() {
  const panel = useUi((state) => state.panel)
  const dialog = useUi((state) => state.dialog)
  return (
    <>
      {panel && <LazyPart load={loadStudyPanel} />}
      {/* Keyed so each dialog has its own load and error state. */}
      {dialog && <LazyPart key={dialog} load={DIALOGS[dialog]} />}
    </>
  )
}
