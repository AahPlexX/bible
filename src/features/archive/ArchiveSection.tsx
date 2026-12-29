import { useState } from 'react'
import { Download } from 'lucide-react'
import { useLibrary } from '../../state/library'
import { useSettings } from '../../state/settings'
import { useUi } from '../../state/ui'
import { Button } from '../../ui/Button'
import { downloadFile, downloadRecords, importFile } from '../sync/backup'
import { ownDevices } from '../sync/channel'
import { CATEGORIES, readableDocument, selectRecords, VerseUnavailable } from './export'

export function ArchiveSection() {
  const { translation } = useSettings()
  const [chosen, setChosen] = useState(() => CATEGORIES.map((category) => category.id))
  const notify = useUi((state) => state.notify)
  const selected = () => selectRecords(useLibrary.getState().records, chosen)

  const toggle = (id: string) =>
    setChosen(chosen.includes(id) ? chosen.filter((other) => other !== id) : [...chosen, id])

  const readable = async () => {
    try {
      const text = await readableDocument(selected(), translation)
      downloadFile(text, 'bible-archive.md', 'text/markdown')
    } catch (error) {
      notify(
        error instanceof VerseUnavailable
          ? 'Some verse text is not available offline. Reconnect and try again.'
          : 'The readable copy could not be made.',
      )
    }
  }

  const restore = async (file?: File) => {
    if (file) await importFile(file, ownDevices)
  }

  return (
    <section className="card space-y-3" aria-labelledby="archive-heading">
      <h2 id="archive-heading" className="text-lg font-semibold">
        Your archive
      </h2>
      <p className="text-sm text-muted">
        Your study belongs to you. Keep these files private: they contain what you wrote.
      </p>
      <fieldset>
        <legend className="mb-1 text-sm text-muted">Include</legend>
        {CATEGORIES.map((category) => (
          <label key={category.id} className="flex min-h-11 items-center gap-3 text-sm">
            <input
              type="checkbox"
              className="size-5 accent-accent"
              checked={chosen.includes(category.id)}
              onChange={() => toggle(category.id)}
            />
            {category.label}
          </label>
        ))}
      </fieldset>
      <div className="flex flex-wrap gap-2">
        <Button variant="solid" disabled={!chosen.length} onClick={readable}>
          <Download aria-hidden="true" className="size-4" /> Readable copy
        </Button>
        <Button
          disabled={!chosen.length}
          onClick={() => downloadRecords(selected(), 'bible-backup.json')}
        >
          Restorable backup
        </Button>
        <label className="inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-line bg-surface px-3 text-sm font-medium has-focus-visible:outline-2 has-focus-visible:outline-accent">
          Restore a backup
          <input
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={(event) => void restore(event.target.files?.[0])}
          />
        </label>
      </div>
      <p className="text-sm text-muted">
        Restoring merges with what is here. Nothing newer is overwritten.
      </p>
    </section>
  )
}
