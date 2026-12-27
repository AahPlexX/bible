import { useEffect } from 'react'
import { MapPin } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'
import { getBook } from '../../bible/books'
import { decodeRef, formatRef, readerPath } from '../../bible/reference'
import { BOOK_YEARS, ERAS, EVENTS, formatYear } from '../../content/timeline'
import { Button } from '../../ui/Button'

const overlaps = ([from, to]: [number, number], start: number, end: number) =>
  from <= end && to >= start

export function TimelinePage() {
  const [params] = useSearchParams()
  const passage = decodeRef(params.get('ref') ?? '')
  const years = passage && BOOK_YEARS[passage.book]
  const hereEra = years && ERAS.find((era) => years[0] <= era.to)

  const jump = (name: string) => document.getElementById(name)?.scrollIntoView()

  useEffect(() => {
    if (hereEra) jump(hereEra.name)
  }, [hereEra])

  return (
    <div className="page">
      <h1 className="page-title">Timeline</h1>
      <p className="mb-4 text-sm text-muted">All dates are approximate.</p>
      {passage && years && (
        <p className="card mb-4 flex items-center gap-2 border-accent">
          <MapPin aria-hidden="true" className="size-5 shrink-0 text-accent" />
          {formatRef(passage)} belongs to about {formatYear(years[0])}
          {years[1] !== years[0] && ` to ${formatYear(years[1])}`}.
        </p>
      )}
      <nav aria-label="Eras" className="mb-6 flex gap-2 overflow-x-auto pb-2">
        {ERAS.map((era) => (
          <Button key={era.name} className="shrink-0" onClick={() => jump(era.name)}>
            {era.name}
          </Button>
        ))}
      </nav>
      {ERAS.map((era) => {
        const events = EVENTS.filter((event) => event.year >= era.from && event.year <= era.to)
        const books = Object.entries(BOOK_YEARS).filter(([, span]) =>
          overlaps(span, era.from, era.to),
        )
        return (
          <section key={era.name} id={era.name} className="mb-8 scroll-mt-4">
            <h2 className="text-lg font-semibold">{era.name}</h2>
            <p className="text-sm text-muted">
              {formatYear(era.from)} – {formatYear(era.to)}
            </p>
            <ol className="mt-3 ml-2 border-l-2 border-line">
              {events.map((event) => {
                const ref = decodeRef(event.ref ?? '')
                const here = years && overlaps(years, event.year, event.year)
                return (
                  <li key={event.title} className="relative py-2 pl-5">
                    <span
                      aria-hidden="true"
                      className={`absolute top-4 -left-[7px] size-3 rounded-full ${here ? 'bg-accent ring-4 ring-accent/30' : 'bg-muted'}`}
                    />
                    <p className="text-xs font-bold text-muted">{formatYear(event.year)}</p>
                    <p className={here ? 'font-semibold' : undefined}>{event.title}</p>
                    {ref && (
                      <Link
                        className="inline-block py-1 text-sm text-accent underline"
                        to={readerPath(ref)}
                      >
                        Read {formatRef(ref)}
                      </Link>
                    )}
                  </li>
                )
              })}
            </ol>
            {books.length > 0 && (
              <details className="mt-2">
                <summary className="min-h-9 text-sm font-semibold">
                  Writings from this era ({books.length})
                </summary>
                <ul className="flex flex-wrap gap-2 pt-2">
                  {books.map(([book]) => (
                    <li key={book}>
                      <Link
                        className="block rounded-lg border border-line bg-surface px-3 py-2 text-sm"
                        to={readerPath({ book, chapter: 1 })}
                      >
                        {getBook(book).name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </section>
        )
      })}
    </div>
  )
}
