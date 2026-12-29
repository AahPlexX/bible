/** Today's seasonal reading and personal dates. Nothing here touches reading plans. */
import { useEffect, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { decodeRef, encodeRef, formatRef, parseReference, readerPath } from '../../bible/reference'
import { SEASONS, seasonOn, todaysPassage, type Season } from '../../content/seasons'
import { removeWithUndo, useLibrary, useRecords } from '../../state/library'
import { useUi } from '../../state/ui'
import { Button, ButtonLink, IconButton } from '../../ui/Button'
import { Excerpt } from '../study/Excerpt'

const shortDate = (date: Date) =>
  date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })

export function SeasonsPage() {
  const [today, setToday] = useState(() => new Date())
  // Checked each minute, so a page left open follows midnight.
  useEffect(() => {
    const timer = window.setInterval(() => setToday(new Date()), 60_000)
    return () => window.clearInterval(timer)
  }, [])
  const current = seasonOn(today)

  return (
    <div className="page space-y-6">
      <h1 className="page-title">Seasons</h1>
      {current ? (
        <Today season={current} today={today} />
      ) : (
        <p className="card">
          No season is running today. Browse any of them below whenever you like.
        </p>
      )}
      <section aria-label="All seasons" className="space-y-2">
        {SEASONS.map((season) => {
          const [from, to] = season.span(today.getFullYear())
          return (
            <details key={season.id} className="card">
              <summary className="min-h-9">
                <span className="font-semibold">{season.name}</span>
                <span className="ml-2 text-sm text-muted">
                  {shortDate(from)} – {shortDate(to)}
                </span>
              </summary>
              <p className="my-2 text-sm text-muted">{season.about}</p>
              <ul className="flex flex-wrap gap-2">
                {season.passages.map((encoded) => {
                  const ref = decodeRef(encoded)!
                  return (
                    <li key={encoded}>
                      <ButtonLink to={readerPath(ref)}>{formatRef(ref)}</ButtonLink>
                    </li>
                  )
                })}
              </ul>
            </details>
          )
        })}
      </section>
      <Milestones />
    </div>
  )
}

function Today({ season, today }: { season: Season; today: Date }) {
  const ref = decodeRef(todaysPassage(season, today))!
  return (
    <section className="card border-accent" aria-label="Today’s seasonal reading">
      <p className="text-xs font-bold text-muted uppercase">{season.name} · today</p>
      <h2 className="text-lg font-semibold">{formatRef(ref)}</h2>
      <p className="my-2 font-book">
        <Excerpt passage={ref} />
      </p>
      <ButtonLink variant="solid" to={readerPath(ref)}>
        Read it
      </ButtonLink>
    </section>
  )
}

function Milestones() {
  const milestones = useRecords('milestone')
    .filter((item) => decodeRef(item.ref))
    .sort((a, b) => a.month - b.month || a.day - b.day)
  const [name, setName] = useState('')
  const [date, setDate] = useState('')
  const [passage, setPassage] = useState('')

  const add = () => {
    const ref = parseReference(passage)
    if (!ref) return useUi.getState().notify('Enter a reference such as Psalm 23 or John 11:25.')
    const [, month, day] = date.split('-').map(Number)
    useLibrary
      .getState()
      .save({ kind: 'milestone', name: name.trim(), month, day, ref: encodeRef(ref) })
    setName('')
    setDate('')
    setPassage('')
  }

  return (
    <section aria-label="My dates" className="space-y-3">
      <h2 className="text-lg font-semibold">My dates</h2>
      <p className="text-sm text-muted">
        Anniversaries and days of remembrance. Each returns every year with the passage you choose.
      </p>
      <ul className="space-y-2">
        {milestones.map((item) => {
          const ref = decodeRef(item.ref)!
          return (
            <li key={item.id} className="card flex items-center gap-2 py-2">
              <span className="flex-1">
                <span className="font-semibold">{item.name}</span>
                <span className="block text-sm text-muted">
                  {shortDate(new Date(2000, item.month - 1, item.day))}
                </span>
              </span>
              <ButtonLink to={readerPath(ref)}>{formatRef(ref)}</ButtonLink>
              <IconButton
                label={`Remove ${item.name}`}
                onClick={() => removeWithUndo(`Removed ${item.name}`, item.id)}
              >
                <Trash2 aria-hidden="true" className="size-4" />
              </IconButton>
            </li>
          )
        })}
      </ul>
      <form
        className="card grid gap-2 sm:grid-cols-2"
        onSubmit={(event) => (event.preventDefault(), add())}
      >
        <label>
          <span className="text-sm text-muted">What is it?</span>
          <input
            className="field"
            value={name}
            maxLength={100}
            required
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <label>
          <span className="text-sm text-muted">Date</span>
          <input
            className="field"
            type="date"
            value={date}
            required
            onChange={(event) => setDate(event.target.value)}
          />
        </label>
        <label className="sm:col-span-2">
          <span className="text-sm text-muted">Passage</span>
          <input
            className="field"
            placeholder="e.g. Psalm 23"
            value={passage}
            required
            onChange={(event) => setPassage(event.target.value)}
          />
        </label>
        <Button type="submit" className="sm:col-span-2">
          Add date
        </Button>
      </form>
    </section>
  )
}
