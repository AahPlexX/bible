/** A calm map of where the visitor has been. No streaks, scores or percentages. */
import { useMemo, useState } from 'react'
import { Compass } from 'lucide-react'
import { useNavigate } from 'react-router'
import { BOOKS, DIVISIONS } from '../../bible/books'
import { formatRef, readerPath, type Ref } from '../../bible/reference'
import { useRecords } from '../../state/library'
import { Button } from '../../ui/Button'
import { cx } from '../../ui/cx'

export function CoveragePage() {
  const visits = useRecords('visit')
  const visited = useMemo(() => new Set(visits.map((visit) => visit.ref)), [visits])
  const [open, setOpen] = useState<string>()
  const navigate = useNavigate()
  const read = (ref: Ref) => navigate(readerPath(ref))
  const booksSeen = BOOKS.filter((book) =>
    Array.from({ length: book.chapters }, (_, index) => `${book.id}.${index + 1}`).some((ref) =>
      visited.has(ref),
    ),
  ).length

  const surprise = () => {
    const unexplored = BOOKS.flatMap((book) =>
      Array.from({ length: book.chapters }, (_, index) => ({ book: book.id, chapter: index + 1 })),
    ).filter((ref) => !visited.has(`${ref.book}.${ref.chapter}`))
    const pick = unexplored[Math.floor(Math.random() * unexplored.length)]
    if (pick) read(pick)
  }

  return (
    <div className="page">
      <h1 className="page-title">Where you’ve been</h1>
      <p className="mb-3 text-sm text-muted">
        {booksSeen
          ? `You have spent time in ${booksSeen} of the 66 books. The rest is there whenever you are curious.`
          : 'Chapters you spend a little time in will appear here. Only you can see this.'}
      </p>
      <Button variant="solid" onClick={surprise}>
        <Compass aria-hidden="true" className="size-4" /> Take me somewhere new
      </Button>
      {DIVISIONS.map((division) => (
        <section key={division} className="mt-6">
          <h2 className="mb-2 font-semibold">{division}</h2>
          <ul className="space-y-2">
            {BOOKS.filter((book) => book.division === division).map((book) => {
              const chapters = Array.from({ length: book.chapters }, (_, index) => index + 1)
              const count = chapters.filter((chapter) =>
                visited.has(`${book.id}.${chapter}`),
              ).length
              return (
                <li key={book.id}>
                  <button
                    type="button"
                    className="grid min-h-11 w-full grid-cols-[8rem_1fr] items-center gap-2 rounded-lg px-2 text-left text-sm hover:bg-sunken"
                    aria-expanded={open === book.id}
                    aria-label={`${book.name}, ${count} of ${book.chapters} chapters visited`}
                    onClick={() => setOpen(open === book.id ? undefined : book.id)}
                  >
                    <span>{book.name}</span>
                    <span aria-hidden="true" className="flex flex-wrap gap-0.5">
                      {chapters.map((chapter) => (
                        <span
                          key={chapter}
                          className={cx(
                            'size-2 rounded-sm',
                            visited.has(`${book.id}.${chapter}`) ? 'bg-accent' : 'bg-muted/35',
                          )}
                        />
                      ))}
                    </span>
                  </button>
                  {open === book.id && (
                    <ol className="grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-1 py-2">
                      {chapters.map((chapter) => {
                        const seen = visited.has(`${book.id}.${chapter}`)
                        return (
                          <li key={chapter}>
                            <Button
                              variant={seen ? 'solid' : 'soft'}
                              className="w-full px-0"
                              aria-label={`${formatRef({ book: book.id, chapter })}${seen ? ', visited' : ''}`}
                              onClick={() => read({ book: book.id, chapter })}
                            >
                              {chapter}
                            </Button>
                          </li>
                        )
                      })}
                    </ol>
                  )}
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </div>
  )
}
