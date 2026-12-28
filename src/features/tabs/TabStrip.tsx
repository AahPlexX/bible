import { Pin, Plus, X } from 'lucide-react'
import { useNavigate } from 'react-router'
import { decodeRef, formatRef, readerPath } from '../../bible/reference'
import { useUi } from '../../state/ui'
import { Button, IconButton } from '../../ui/Button'
import { Peek } from '../../ui/controls'
import { cx } from '../../ui/cx'
import { useTabs, type Tab } from './store'

export const tabName = (tab: Tab) => tab.name ?? formatRef(decodeRef(tab.ref)!)

export function useGoToTab() {
  const navigate = useNavigate()
  return (tab: Tab | undefined) =>
    tab && navigate(readerPath(decodeRef(tab.ref)!), { state: { tab: tab.id } })
}

export function TabStrip() {
  const { tabs, activeId } = useTabs()
  const location = useUi((state) => state.location)
  const goTo = useGoToTab()
  if (tabs.length < 2) return null
  const { activate, close, open } = useTabs.getState()

  return (
    <nav aria-label="Open passages" className="no-print border-b border-line bg-surface">
      <ul className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-2 py-1">
        {tabs.map((tab) => (
          <li
            key={tab.id}
            className={cx(
              'flex shrink-0 items-center rounded-lg border',
              tab.id === activeId ? 'border-accent bg-sunken' : 'border-line',
            )}
          >
            <Button
              variant="ghost"
              aria-current={tab.id === activeId || undefined}
              onClick={() => goTo(activate(tab.id))}
            >
              {tab.pinned && <Pin aria-label="Pinned" role="img" className="size-3" />}
              {tabName(tab)}
            </Button>
            {tab.id === activeId && <TabMenu tab={tab} />}
            {!tab.pinned && (
              <IconButton label={`Close ${tabName(tab)}`} onClick={() => goTo(close(tab.id))}>
                <X aria-hidden="true" className="size-4" />
              </IconButton>
            )}
          </li>
        ))}
        <li>
          <IconButton label="New tab" onClick={() => location && goTo(open(location))}>
            <Plus aria-hidden="true" className="size-5" />
          </IconButton>
        </li>
      </ul>
    </nav>
  )
}

function TabMenu({ tab }: { tab: Tab }) {
  const { move, togglePin, rename } = useTabs.getState()
  return (
    <Peek
      label="Tab options"
      trigger={
        <IconButton label="Tab options">
          <span aria-hidden="true">⋮</span>
        </IconButton>
      }
    >
      <div className="space-y-2">
        <label className="block">
          <span className="text-muted">Tab name</span>
          <input
            className="field"
            defaultValue={tab.name ?? ''}
            placeholder={tabName(tab)}
            maxLength={40}
            onChange={(event) => rename(tab.id, event.target.value)}
          />
        </label>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => togglePin(tab.id)}>{tab.pinned ? 'Unpin' : 'Pin'}</Button>
          <Button onClick={() => move(tab.id, -1)}>Move left</Button>
          <Button onClick={() => move(tab.id, 1)}>Move right</Button>
        </div>
      </div>
    </Peek>
  )
}
