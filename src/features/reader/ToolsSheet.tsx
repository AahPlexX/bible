/** Everything that can be done with the chapter on screen, grouped by intent. */
import type { ReactNode } from 'react'
import {
  AudioLines,
  Bookmark,
  Columns2,
  CopyPlus,
  GitBranch,
  History,
  Info,
  Map,
  Maximize2,
  Play,
  Presentation,
  Printer,
  Ruler,
  Clock,
  Users,
  Wind,
} from 'lucide-react'
import { useNavigate } from 'react-router'
import { adjacentChapter, encodeRef, readerPath } from '../../bible/reference'
import { updateSettings, useSettings } from '../../state/settings'
import { useUi } from '../../state/ui'
import { Button } from '../../ui/Button'
import { Toggle } from '../../ui/controls'
import { Sheet } from '../../ui/Sheet'
import { toggleBookmark } from '../annotate/bookmarks'
import { usePlayer } from '../audio/player'
import { useTabs } from '../tabs/store'

function Action({
  icon: Icon,
  label,
  onClick,
}: {
  icon: typeof Play
  label: string
  onClick: () => void
}) {
  return (
    <Button className="h-auto justify-start py-2 text-left" onClick={onClick}>
      <Icon aria-hidden="true" className="size-4 shrink-0" /> {label}
    </Button>
  )
}

/** A closed group is a native disclosure, so the sheet opens short. */
function Group({
  title,
  closed,
  children,
}: {
  title: string
  closed?: boolean
  children: ReactNode
}) {
  const actions = <div className="grid grid-cols-2 gap-2">{children}</div>
  if (closed)
    return (
      <details>
        <summary className="min-h-11 py-3 text-xs font-bold text-muted uppercase">{title}</summary>
        {actions}
      </details>
    )
  return (
    <section aria-label={title}>
      <h3 className="mb-2 text-xs font-bold text-muted uppercase">{title}</h3>
      {actions}
    </section>
  )
}

export function ToolsSheet() {
  const location = useUi((state) => state.location)
  const { speakers, structure } = useSettings()
  const navigate = useNavigate()
  if (!location) return null
  const chapter = { book: location.book, chapter: location.chapter }
  const code = encodeRef(chapter)
  const { openDialog, openPanel, setFocus, setPace, setStill, setSecond, notify } = useUi.getState()

  /** Closes the sheet, then does the thing. */
  const then = (run: () => void) => () => {
    openDialog(null)
    run()
  }

  return (
    <Sheet title="Chapter tools" onClose={() => openDialog(null)}>
      <div className="space-y-5">
        <Group title="Listen and focus">
          <Action
            icon={Play}
            label="Listen to this chapter"
            onClick={then(() => usePlayer.getState().play({ ...chapter, verse: 1 }))}
          />
          <Action icon={AudioLines} label="Background sound" onClick={() => openDialog('sound')} />
          <Action icon={Ruler} label="Reading guide" onClick={then(() => setPace(true))} />
          <Action icon={Wind} label="Pause before reading" onClick={then(() => setStill(true))} />
          <Action
            icon={Maximize2}
            label="Distraction-free reading"
            onClick={then(() => setFocus(true))}
          />
        </Group>
        <section aria-label="Show in the text">
          <h3 className="text-xs font-bold text-muted uppercase">Show in the text</h3>
          <Toggle
            label="Show who is speaking"
            checked={speakers}
            onChange={(value) => updateSettings({ speakers: value })}
          />
          <Toggle
            label="Literary structure: frames and repeats"
            checked={structure}
            onChange={(value) => updateSettings({ structure: value })}
          />
        </section>
        <Group title="Study" closed>
          <Action
            icon={Info}
            label="About this book"
            onClick={then(() => openPanel({ type: 'overview', book: chapter.book }))}
          />
          <Action
            icon={Map}
            label="Map of this chapter"
            onClick={then(() => navigate(`/map?ref=${code}`))}
          />
          <Action
            icon={Clock}
            label="Place on the timeline"
            onClick={then(() => navigate(`/timeline?ref=${code}`))}
          />
          <Action
            icon={GitBranch}
            label="Diagram this passage"
            onClick={then(() => navigate(`/diagram?ref=${code}`))}
          />
          <Action
            icon={Users}
            label="Family reading"
            onClick={then(() => navigate(`/family?ref=${code}`))}
          />
        </Group>
        <Group title="Workspace">
          <Action
            icon={CopyPlus}
            label="Open in a new tab"
            onClick={then(() => {
              useTabs.getState().open(chapter)
              navigate(readerPath(chapter))
              notify('Opened in a new tab. Choose another passage for it.')
            })}
          />
          <Action
            icon={Columns2}
            label="Open a second pane"
            onClick={then(() => setSecond(adjacentChapter(chapter, 1) ?? chapter))}
          />
          <Action icon={History} label="Recent passages" onClick={() => openDialog('trail')} />
        </Group>
        <Group title="Keep and share" closed>
          <Action
            icon={Bookmark}
            label="Bookmark this chapter"
            onClick={then(() => notify(toggleBookmark(chapter)))}
          />
          <Action
            icon={Presentation}
            label="Present to a room"
            onClick={then(() => navigate(`/present?ref=${code}`))}
          />
          <Action
            icon={Printer}
            label="Print this chapter"
            onClick={then(() => navigate(`/print?ref=${code}`))}
          />
        </Group>
      </div>
    </Sheet>
  )
}
