import { formatRef } from '../../bible/reference'
import { useLibrary, useRecords } from '../../state/library'
import { updateSettings, useSettings } from '../../state/settings'
import { Button } from '../../ui/Button'
import { Toggle } from '../../ui/controls'
import { recordRef } from '../annotate/Highlights'
import type { Shareable } from './publish'

const title = (item: Shareable) =>
  item.kind === 'collection' ? item.name : `Note on ${formatRef(recordRef(item))}`

export function PrivacySection() {
  const { shareProgress, resurface } = useSettings()
  const notes = useRecords('note')
  const collections = useRecords('collection')
  const groups = useRecords('group')
  const prayers = useRecords('prayer').length
  const shared = ([...notes, ...collections] as Shareable[]).filter((item) => item.visibility)
  const questions = useRecords('question').length

  return (
    <section className="card space-y-3" aria-labelledby="privacy-heading">
      <h2 id="privacy-heading" className="text-lg font-semibold">
        Privacy
      </h2>
      <p className="text-sm text-muted">
        Everything you read and write is private and stays on this device unless you link your own
        devices or choose to share a specific item. Your prayer journal
        {prayers ? ` (${prayers})` : ''} cannot be shared at all.
      </p>
      <Toggle
        label="New groups may see my reading checkmarks"
        checked={shareProgress}
        onChange={(value) => updateSettings({ shareProgress: value })}
      />
      <Toggle
        label="Offer to show past reflections"
        checked={resurface}
        onChange={(value) => updateSettings({ resurface: value })}
      />
      <div>
        <h3 className="font-semibold">Shared items</h3>
        {!shared.length && <p className="text-sm text-muted">Nothing is shared.</p>}
        <ul className="divide-y divide-line">
          {shared.map((item) => {
            const visibility = item.visibility!
            const group =
              visibility.to === 'group'
                ? groups.find((candidate) => candidate.id === visibility.groupId)
                : undefined
            return (
              <li key={item.id} className="flex items-center gap-2 py-2 text-sm">
                <span className="flex-1">
                  {title(item)}
                  <span className="block text-muted">
                    {visibility.to === 'link'
                      ? 'Shareable by link'
                      : `Group: ${group?.name ?? 'left'}`}
                  </span>
                </span>
                <Button
                  aria-label={`Make private: ${title(item)}`}
                  onClick={() => useLibrary.getState().save({ ...item, visibility: undefined })}
                >
                  Make private
                </Button>
              </li>
            )
          })}
        </ul>
        {questions > 0 && (
          <p className="text-sm text-muted">
            Questions and answers you post in a group are visible to that group.
          </p>
        )}
        <p className="text-sm text-muted">
          A link or file already sent keeps its contents. Making an item private stops further
          sharing.
        </p>
      </div>
    </section>
  )
}
