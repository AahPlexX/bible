import { Button } from '../../ui/Button'
import { useUi } from '../../state/ui'
import { OfflineSection } from '../offline/OfflineSection'
import { SyncSection } from '../sync/SyncSection'

export function SettingsPage() {
  return (
    <div className="page space-y-5">
      <h1 className="page-title">Settings</h1>
      <Button onClick={() => useUi.getState().openDialog('display')}>Text and appearance</Button>
      <SyncSection />
      <OfflineSection />
      <section className="card text-sm text-muted" aria-label="Sources and licences">
        <h2 className="mb-1 text-lg font-semibold text-ink">Sources</h2>
        <p>
          Berean Standard Bible, World English Bible, King James Version and American Standard
          Version (public domain, via eBible.org). Cross-references and place data from
          OpenBible.info (CC BY 4.0). Strong’s lexicon from Open Scriptures (CC BY-SA). Easton’s
          Bible Dictionary (public domain). Map shapes from Natural Earth (public domain).
        </p>
      </section>
    </div>
  )
}
