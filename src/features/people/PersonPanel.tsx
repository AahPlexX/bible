/** A short profile: family chart, life moments and every passage where they appear. */
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { loadPeople, loadPersonDetail, useResource } from '../../bible/data'
import { decodeRef, formatRef, readerPath } from '../../bible/reference'
import type { Person, PersonDetail } from '../../bible/types'
import { useUi } from '../../state/ui'
import { Button } from '../../ui/Button'
import { Status } from '../../ui/controls'
import { familyRows } from './family'

const PAGE = 12

export function PersonPanel({ id }: { id: string }) {
  const people = useResource('people', loadPeople)
  const person = people.data?.[id]
  const detail = useResource(person ? `person:${id}` : null, () =>
    loadPersonDetail(id, person!.chunk),
  )
  const name = useRef<HTMLHeadingElement>(null)
  // Opening another person from the family chart remounts this panel; the new name takes focus.
  useEffect(() => {
    if (detail.data) name.current?.focus()
  }, [detail.data])
  if (people.data && !person) return <Status error={new Error('Not found')} />
  const failed = people.error ? people : detail
  if (!person || !detail.data) return <Status error={failed.error} retry={failed.retry} />

  return (
    <div className="space-y-5">
      <header>
        <h2 ref={name} tabIndex={-1} className="font-book text-2xl font-semibold">
          {person.name}
        </h2>
        <p className="text-sm text-muted">
          {[
            person.aka && `Also called ${person.aka.join(', ')}`,
            person.gender === 'Female' ? 'Woman' : person.gender === 'Male' ? 'Man' : '',
            `${detail.data.refs.length} verses`,
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
      </header>
      {detail.data.bio && (
        <details>
          <summary className="min-h-9 font-semibold">Who they were</summary>
          <p className="whitespace-pre-line">{detail.data.bio}</p>
        </details>
      )}
      <FamilyChart id={id} people={people.data!} />
      {detail.data.events.length > 0 && <Moments events={detail.data.events} />}
      <Appearances refs={detail.data.refs} />
    </div>
  )
}

function FamilyChart({ id, people }: { id: string; people: Record<string, Person> }) {
  const rows = familyRows(id, people)
  if (rows.length === 1 && rows[0].ids.length === 1) return null

  return (
    <section aria-label="Family chart">
      <h3 className="mb-2 font-semibold">Family</h3>
      {rows.map((row, index) => (
        <div key={row.label}>
          {index > 0 && <div aria-hidden="true" className="mx-auto h-4 w-0.5 bg-muted" />}
          <div className="rounded-xl border border-line p-2" role="group" aria-label={row.label}>
            <p className="mb-1 text-center text-xs font-bold text-muted uppercase">{row.label}</p>
            <ul className="flex flex-wrap justify-center gap-2">
              {row.ids.map((other) => (
                <li key={other}>
                  <Button
                    variant={other === id ? 'solid' : 'soft'}
                    aria-current={other === id || undefined}
                    className="flex-col gap-0 py-1"
                    onClick={() => useUi.getState().openPanel({ type: 'person', id: other })}
                  >
                    {people[other].name}
                    {row.roles[other] && (
                      <span className="text-[0.7rem] font-normal opacity-80">
                        {row.roles[other]}
                      </span>
                    )}
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ))}
    </section>
  )
}

function Moments({ events }: { events: PersonDetail['events'] }) {
  return (
    <section>
      <h3 className="mb-1 font-semibold">Key moments</h3>
      <ol className="ml-1 border-l-2 border-line">
        {events.map((event) => {
          const ref = decodeRef(event.ref ?? '')
          return (
            <li key={`${event.title}${event.ref}`} className="py-1 pl-3">
              {ref ? (
                <Link
                  className="flex min-h-11 items-center justify-between gap-2"
                  to={readerPath(ref)}
                >
                  <span>{event.title}</span>
                  <span className="shrink-0 text-sm text-accent underline">{formatRef(ref)}</span>
                </Link>
              ) : (
                event.title
              )}
            </li>
          )
        })}
      </ol>
    </section>
  )
}

function Appearances({ refs }: { refs: string[] }) {
  const [shown, setShown] = useState(PAGE)
  return (
    <section>
      <h3 className="mb-1 font-semibold">Their story, in order</h3>
      <ol className="grid grid-cols-2 gap-x-3">
        {refs.slice(0, shown).map((encoded) => {
          const ref = decodeRef(encoded)!
          return (
            <li key={encoded}>
              <Link
                className="flex min-h-11 items-center text-sm text-accent underline"
                to={readerPath(ref)}
              >
                {formatRef(ref)}
              </Link>
            </li>
          )
        })}
      </ol>
      {shown < refs.length && (
        <Button variant="ghost" onClick={() => setShown(shown + 60)}>
          Show more ({refs.length - shown} left)
        </Button>
      )}
    </section>
  )
}
