import { useUi } from '../../state/ui'
import { Button } from '../../ui/Button'
import { ArchiveSection } from '../archive/ArchiveSection'
import { OfflineSection } from '../offline/OfflineSection'
import { PrivacySection } from '../privacy/PrivacySection'
import { Version } from '../../app/Version'
import { RemindersSection } from '../reminders/RemindersSection'
import { SyncSection } from '../sync/SyncSection'

export function SettingsPage() {
  return (
    <div className="page space-y-5">
      <h1 className="page-title">Settings</h1>
      <Button onClick={() => useUi.getState().openDialog('display')}>Text and appearance</Button>
      <PrivacySection />
      <Version />
      <RemindersSection />
      <SyncSection />
      <ArchiveSection />
      <OfflineSection />
      <section className="card text-sm text-muted" aria-label="Sources and licences">
        <h2 className="mb-1 text-lg font-semibold text-ink">Sources</h2>
        <p>
          Berean Standard Bible, World English Bible, King James Version and American Standard
          Version (public domain, via eBible.org). Cross-references and place data from
          OpenBible.info (CC BY 4.0). Strong’s lexicon from Open Scriptures (CC BY-SA). People and
          family data from Theographic (CC BY-SA 4.0). Speaker data from Glyssen (MIT). Easton’s
          Bible Dictionary (public domain). Map shapes from Natural Earth (public domain).
        </p>
      </section>
    </div>
  )
}
