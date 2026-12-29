import { useLibrary, useRecords } from '../../state/library'
import type { Visibility } from '../../state/records'
import { useUi } from '../../state/ui'
import { Button } from '../../ui/Button'
import { copyBundleLink } from '../bundles/bundle'
import { bundleFor } from '../bundles/fromRecords'
import { fitsGroup, type Shareable } from './publish'

const encode = (visibility: Visibility) =>
  !visibility ? '' : visibility.to === 'link' ? 'link' : visibility.groupId

/** Who can see one note or collection. */
export function VisibilityControl({ item }: { item: Shareable }) {
  const groups = useRecords('group')
  const visibility = item.visibility
  // A group this device has left still shows, so the choice is not displayed as "Only me".
  const leftGroup =
    visibility?.to === 'group' && !groups.some((group) => group.id === visibility.groupId)
      ? visibility.groupId
      : undefined

  const change = (value: string) => {
    const { records, save } = useLibrary.getState()
    const group = groups.find((candidate) => candidate.id === value)
    if (group && !fitsGroup(item, records))
      return useUi.getState().notify('This is too long to share with a group.')
    // Copies sent to a group cannot be recalled, so the visitor confirms first.
    if (
      value &&
      !window.confirm(
        group
          ? `Share with “${group.name}”? Members keep copies that cannot be recalled.`
          : 'Anyone you send a link to can see this. Copies already sent cannot be recalled.',
      )
    )
      return
    const next: Visibility = !value
      ? undefined
      : value === 'link'
        ? { to: 'link' }
        : { to: 'group', groupId: value }
    save({ ...item, visibility: next })
  }

  const copyLink = async () => {
    const bundle = bundleFor(useLibrary.getState().records, item)
    useUi.getState().notify(await copyBundleLink(bundle))
  }

  return (
    <div className="flex flex-wrap items-end gap-2">
      <label className="min-w-40 flex-1">
        <span className="text-sm text-muted">Who can see this</span>
        <select
          className="field"
          value={encode(visibility)}
          onChange={(event) => change(event.target.value)}
        >
          <option value="">Only me</option>
          {groups.map((group) => (
            <option key={group.id} value={group.id}>
              Group: {group.name}
            </option>
          ))}
          {leftGroup && <option value={leftGroup}>Group you left</option>}
          <option value="link">Anyone I send a link</option>
        </select>
      </label>
      {visibility?.to === 'link' && <Button onClick={copyLink}>Copy link</Button>}
    </div>
  )
}
