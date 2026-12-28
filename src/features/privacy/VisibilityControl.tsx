import { useLibrary, useRecords } from '../../state/library'
import type { Visibility } from '../../state/records'
import { useUi } from '../../state/ui'
import { Button } from '../../ui/Button'
import { copyBundleLink } from '../bundles/bundle'
import { bundleFor } from '../bundles/fromRecords'
import type { Shareable } from './publish'

const encode = (visibility: Visibility) =>
  !visibility ? '' : visibility.to === 'link' ? 'link' : visibility.groupId

/** Who can see one note or collection. */
export function VisibilityControl({ item }: { item: Shareable }) {
  const groups = useRecords('group')

  const change = (value: string) => {
    const visibility: Visibility = !value
      ? undefined
      : value === 'link'
        ? { to: 'link' }
        : { to: 'group', groupId: value }
    useLibrary.getState().save({ ...item, visibility })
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
          value={encode(item.visibility)}
          onChange={(event) => change(event.target.value)}
        >
          <option value="">Only me</option>
          {groups.map((group) => (
            <option key={group.id} value={group.id}>
              Group: {group.name}
            </option>
          ))}
          <option value="link">Anyone I send a link</option>
        </select>
      </label>
      {item.visibility?.to === 'link' && <Button onClick={copyLink}>Copy link</Button>}
    </div>
  )
}
