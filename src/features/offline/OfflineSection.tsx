import { useEffect, useState } from 'react'
import { Check, Download, Trash2 } from 'lucide-react'
import { useRecords } from '../../state/library'
import { useSettings } from '../../state/settings'
import { useUi } from '../../state/ui'
import { Button, IconButton } from '../../ui/Button'
import { useAllPlans } from '../plans/allPlans'
import { isSaved, PACKS, planPack, removePack, savePack, type Pack } from './packs'

export function OfflineSection() {
  const plans = useRecords('plan')
  const { translation } = useSettings()
  const active = useAllPlans().filter((plan) => plans.some((record) => record.planId === plan.id))
  const packs = [...PACKS, ...active.map((plan) => planPack(plan, translation))]
  const voices = window.speechSynthesis?.getVoices().filter((voice) => voice.localService).length

  return (
    <section className="card" aria-labelledby="offline-heading">
      <h2 id="offline-heading" className="text-lg font-semibold">
        Read without a connection
      </h2>
      <p className="mb-3 text-sm text-muted">
        Chapters you open are kept automatically. Save more before you travel. Highlights and notes
        always work offline.
      </p>
      {!('caches' in window) ? (
        <p>This browser cannot save content for offline use.</p>
      ) : (
        <ul className="divide-y divide-line">
          {packs.map((pack) => (
            <PackRow key={`${pack.id}:${pack.files.length}:${pack.files[0]}`} pack={pack} />
          ))}
        </ul>
      )}
      <p className="mt-3 text-sm text-muted">
        Audio: narration uses your device’s voices.{' '}
        {voices
          ? `${voices} voices here work offline, so any saved chapter can be read aloud.`
          : 'No offline voice was detected. Add one in your device’s speech settings.'}
      </p>
    </section>
  )
}

function PackRow({ pack }: { pack: Pack }) {
  const [saved, setSaved] = useState(false)
  const [done, setDone] = useState<number>()

  useEffect(() => {
    void isSaved(pack).then(setSaved)
  }, [pack])

  const save = async () => {
    setDone(0)
    try {
      await savePack(pack, setDone)
      setSaved(true)
    } catch {
      useUi.getState().notify('The download stopped. Check your connection and try again.')
    }
    setDone(undefined)
  }

  return (
    <li className="flex items-center gap-3 py-3">
      <div className="min-w-0 flex-1">
        <p className="font-medium">{pack.name}</p>
        <p className="text-sm text-muted">{pack.detail}</p>
        {done !== undefined && (
          <progress
            className="h-2 w-full accent-accent"
            max={pack.files.length}
            value={done}
            aria-label={`Saving ${pack.name}`}
          />
        )}
      </div>
      {saved ? (
        <>
          <span className="flex items-center gap-1 text-sm text-muted">
            <Check aria-hidden="true" className="size-4" /> Saved
          </span>
          <IconButton
            label={`Remove ${pack.name}`}
            onClick={() => void removePack(pack).then(() => setSaved(false))}
          >
            <Trash2 aria-hidden="true" className="size-4" />
          </IconButton>
        </>
      ) : (
        <Button onClick={save} disabled={done !== undefined} aria-label={`Save ${pack.name}`}>
          <Download aria-hidden="true" className="size-4" /> Save
        </Button>
      )}
    </li>
  )
}
