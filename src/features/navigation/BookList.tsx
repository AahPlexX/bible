/** All 66 books grouped by division, with filters for testament and division. */
import { BOOKS, DIVISIONS, type Division, type Testament } from '../../bible/books'
import { Button } from '../../ui/Button'
import { Choices } from '../../ui/controls'
import { cx } from '../../ui/cx'

export type BookFilter = 'all' | Testament | Division

const TESTAMENTS: { value: BookFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'old', label: 'Old Testament' },
  { value: 'new', label: 'New Testament' },
]

const DIVISION_FILTERS: { value: BookFilter; label: string }[] = DIVISIONS.map((division) => ({
  value: division,
  label: division,
}))

/** A colour per division, like the thumb tabs on a printed Bible. */
const TABS = [
  'border-l-hl-yellow',
  'border-l-hl-green',
  'border-l-hl-blue',
  'border-l-hl-pink',
  'border-l-hl-purple',
]

interface Props {
  filter: BookFilter
  onFilter: (filter: BookFilter) => void
  /** Book to mark as the one being read. */
  current?: string
  onPick: (book: string) => void
}

export function BookList({ filter, onFilter, current, onPick }: Props) {
  return (
    <>
      <div className="space-y-3">
        <Choices label="Testament" value={filter} options={TESTAMENTS} onChange={onFilter} />
        <Choices label="Division" value={filter} options={DIVISION_FILTERS} onChange={onFilter} />
      </div>
      {DIVISIONS.map((division, index) => {
        const books = BOOKS.filter(
          (book) =>
            book.division === division && ['all', book.testament, book.division].includes(filter),
        )
        if (!books.length) return null
        return (
          <section key={division} className="mt-5">
            <h3 tabIndex={-1} className="mb-2 text-xs font-bold text-muted uppercase">
              {division}
            </h3>
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {books.map((book) => (
                <li key={book.id}>
                  <Button
                    className={cx(
                      'h-full w-full justify-start border-l-[6px] py-2 text-left',
                      TABS[index % TABS.length],
                      current === book.id && 'border-2 border-l-[6px] border-accent',
                    )}
                    aria-current={current === book.id ? 'true' : undefined}
                    onClick={() => onPick(book.id)}
                  >
                    {book.name}
                  </Button>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </>
  )
}
