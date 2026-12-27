import { useState, type ReactNode } from 'react'
import { ArrowLeft } from 'lucide-react'
import { useNavigate } from 'react-router'
import { BOOKS, DIVISIONS, getBook, type Division, type Testament } from '../../bible/books'
import { loadBook, useResource } from '../../bible/data'
import { formatRef, readerPath, type Ref } from '../../bible/reference'
import { useSettings } from '../../state/settings'
import { useUi } from '../../state/ui'
import { Button } from '../../ui/Button'
import { Choices, Status } from '../../ui/controls'
import { cx } from '../../ui/cx'
import { Sheet } from '../../ui/Sheet'

type Filter = 'all' | Testament | Division

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'old', label: 'Old Testament' },
  { value: 'new', label: 'New Testament' },
  ...DIVISIONS.map((division) => ({ value: division, label: division })),
]

/** Division → book → chapter → optional verse. */
export function Picker() {
  const location = useUi((state) => state.location)
  const [filter, setFilter] = useState<Filter>('all')
  const [bookId, setBookId] = useState<string>()
  const [chapter, setChapter] = useState<number>()
  const navigate = useNavigate()
  const close = () => useUi.getState().openDialog(null)

  const go = (ref: Ref) => {
    close()
    navigate(readerPath(ref))
  }

  const book = bookId ? getBook(bookId) : undefined
  const title = !book
    ? 'Choose a book'
    : chapter
      ? formatRef({ book: book.id, chapter })
      : book.name

  const back = () => (chapter && book!.chapters > 1 ? setChapter(undefined) : leaveBook())
  const leaveBook = () => {
    setBookId(undefined)
    setChapter(undefined)
  }

  const chooseBook = (id: string) => {
    setBookId(id)
    if (getBook(id).chapters === 1) setChapter(1)
  }

  return (
    <Sheet title={title} onClose={close}>
      {book && (
        <Button variant="ghost" className="mb-3" onClick={back}>
          <ArrowLeft aria-hidden="true" className="size-4" /> Back
        </Button>
      )}
      {!book && (
        <>
          <Choices
            label="Section"
            hideLabel
            value={filter}
            options={FILTERS}
            onChange={setFilter}
          />
          {DIVISIONS.map((division) => {
            const books = BOOKS.filter(
              (item) =>
                item.division === division &&
                [`all`, item.testament, item.division].includes(filter),
            )
            if (!books.length) return null
            return (
              <section key={division} className="mt-5">
                <h3 className="mb-2 text-xs font-bold text-muted uppercase">{division}</h3>
                <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {books.map((item) => (
                    <li key={item.id}>
                      <Button
                        className={cx(
                          'w-full justify-start',
                          location?.book === item.id && 'border-2 border-accent',
                        )}
                        onClick={() => chooseBook(item.id)}
                      >
                        {item.name}
                      </Button>
                    </li>
                  ))}
                </ul>
              </section>
            )
          })}
        </>
      )}
      {book && !chapter && <NumberGrid label="Chapter" count={book.chapters} onPick={setChapter} />}
      {book && chapter && (
        <>
          <Button
            variant="solid"
            className="mb-4 w-full"
            onClick={() => go({ book: book.id, chapter })}
          >
            Read {formatRef({ book: book.id, chapter })}
          </Button>
          <VerseGrid
            book={book.id}
            chapter={chapter}
            onPick={(verse) => go({ book: book.id, chapter, verse })}
          />
        </>
      )}
    </Sheet>
  )
}

function VerseGrid(props: { book: string; chapter: number; onPick: (verse: number) => void }) {
  const { translation } = useSettings()
  const { data, error } = useResource(`${translation}:${props.book}`, () =>
    loadBook(translation, props.book),
  )
  if (!data) return <Status error={error} />
  return (
    <NumberGrid
      label="Start at verse"
      count={data[props.chapter - 1].length}
      onPick={props.onPick}
    />
  )
}

function NumberGrid({
  label,
  count,
  onPick,
}: {
  label: string
  count: number
  onPick: (value: number) => void
}): ReactNode {
  return (
    <section aria-label={label}>
      <h3 className="mb-2 text-xs font-bold text-muted uppercase">{label}</h3>
      <ol className="grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-2">
        {Array.from({ length: count }, (_, index) => index + 1).map((value) => (
          <li key={value}>
            <Button
              className="w-full px-0"
              aria-label={`${label} ${value}`}
              onClick={() => onPick(value)}
            >
              {value}
            </Button>
          </li>
        ))}
      </ol>
    </section>
  )
}
