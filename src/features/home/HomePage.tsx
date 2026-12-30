/** The front door: pick up where you left off, go somewhere, or choose a book. */
import { useEffect, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { SECTION_GROUPS } from '../../app/sections'
import { Version } from '../../app/Version'
import { decodeRef, formatRef, parseReference, readerPath } from '../../bible/reference'
import { seasonOn, todaysPassage } from '../../content/seasons'
import { useLibrary, useRecords } from '../../state/library'
import { useUi } from '../../state/ui'
import { Button } from '../../ui/Button'
import { BookList, type BookFilter } from '../navigation/BookList'
import { nextPlanReading } from '../plans/nextReading'
import { MilestoneBanner } from '../seasons/MilestoneBanner'
import { deviceId } from '../sync/position'
import { ResumeBanner } from '../sync/ResumeBanner'

export function HomePage() {
  const [filter, setFilter] = useState<BookFilter>('all')
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 sm:py-10">
      <div className="flex items-center justify-between gap-3">
        <h1 className="page-title">Bible</h1>
        <Version />
      </div>
      <ResumeBanner />
      <MilestoneBanner />
      <div className="grid items-start gap-8 lg:grid-cols-[20rem_1fr]">
        <div className="space-y-3">
          <GoTo />
          <Continue />
          <Today />
        </div>
        <div className="space-y-8">
          <Destinations />
          <section aria-labelledby="books-heading">
            <h2 id="books-heading" className="mb-3 font-book text-xl font-semibold">
              Books
            </h2>
            <BookList
              filter={filter}
              onFilter={setFilter}
              onPick={(book) => useUi.getState().openPicker(book)}
            />
          </section>
        </div>
      </div>
    </div>
  )
}

/** Home and Read are already on the page and in the navigation bar. */
const DESTINATIONS = SECTION_GROUPS.map((group) => ({
  ...group,
  sections: group.sections.filter((section) => !['/', '/read'].includes(section.to)),
}))

/** Everything the app does, in view without opening a menu. */
function Destinations() {
  return (
    <nav aria-label="Everything here" className="space-y-4">
      {DESTINATIONS.map((group) => (
        <section key={group.title}>
          <h2 className="mb-2 font-book text-xl font-semibold">{group.title}</h2>
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 xl:grid-cols-5">
            {group.sections.map(({ to, label, icon: Icon }) => (
              <li key={to}>
                <Link
                  className="flex h-full min-h-18 flex-col items-center justify-center gap-1 rounded-xl border border-line bg-surface p-2 text-center text-sm font-medium hover:bg-sunken"
                  to={to}
                >
                  <Icon aria-hidden="true" className="size-5 text-accent" />
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </nav>
  )
}

/** A typed reference opens it; anything else is searched for. */
function GoTo() {
  const [text, setText] = useState('')
  const navigate = useNavigate()
  const go = () => {
    const ref = parseReference(text)
    navigate(ref ? readerPath(ref) : `/search?q=${encodeURIComponent(text.trim())}`)
  }

  return (
    <form
      role="search"
      className="flex gap-2"
      onSubmit={(event) => {
        event.preventDefault()
        if (text.trim()) go()
        else useUi.getState().notify('Type a reference or a word first.')
      }}
    >
      <label className="min-w-0 flex-1">
        <span className="sr-only">Go to a reference or search</span>
        <input
          type="search"
          className="field"
          placeholder="John 3:16, or a word"
          enterKeyHint="go"
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
      </label>
      <Button type="submit" variant="solid">
        Go
      </Button>
    </form>
  )
}

function Jump({ to, label, title }: { to: string; label: string; title: string }) {
  return (
    <Link className="card flex items-center gap-3 hover:bg-sunken" to={to}>
      <span className="flex-1">
        <span className="block text-sm text-muted">{label}</span>
        <span className="block font-book text-xl font-semibold">{title}</span>
      </span>
      <ArrowRight aria-hidden="true" className="size-5 shrink-0 text-accent" />
    </Link>
  )
}

/** The last place read on this device, or a way in for someone who has not started. */
function Continue() {
  const positions = useRecords('position')
  const ref = decodeRef(positions.find((item) => item.device === deviceId())?.ref ?? '')
  if (!ref) return <Jump to="/start" label="New to the Bible?" title="Find a place to begin" />
  return <Jump to={readerPath(ref)} label="Continue reading" title={formatRef(ref)} />
}

/** What the visitor's plan and the season suggest for today. */
function Today() {
  const records = useLibrary((state) => state.records)
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    // A page left open overnight shows the new day once it is looked at again.
    const refresh = () => {
      if (!document.hidden) setNow(new Date())
    }
    document.addEventListener('visibilitychange', refresh)
    return () => document.removeEventListener('visibilitychange', refresh)
  }, [])
  const portion = nextPlanReading(records)
  const planned = portion && decodeRef(portion.refs[0])
  const season = seasonOn(now)
  const seasonal = season && decodeRef(todaysPassage(season, now))

  return (
    <>
      {portion && planned && (
        <Jump
          to={readerPath(planned)}
          label={portion.name}
          title={portion.refs.map((ref) => formatRef(decodeRef(ref)!)).join(', ')}
        />
      )}
      {season && seasonal && (
        <Jump
          to={readerPath(seasonal)}
          label={`${season.name} · today`}
          title={formatRef(seasonal)}
        />
      )}
    </>
  )
}
