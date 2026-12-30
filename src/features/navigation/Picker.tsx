import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowLeft } from 'lucide-react'
import { useNavigate } from 'react-router'
import { getBook } from '../../bible/books'
import { loadBook, useResource } from '../../bible/data'
import { formatRef, readerPath, type Ref } from '../../bible/reference'
import { useSettings } from '../../state/settings'
import { useUi } from '../../state/ui'
import { Button } from '../../ui/Button'
import { Status } from '../../ui/controls'
import { Sheet } from '../../ui/Sheet'
import { useTabs } from '../tabs/store'
import { BookList, type BookFilter } from './BookList'

/** Division → book → chapter → optional verse. */
export function Picker() {
  const location = useUi((state) => state.location)
  const [filter, setFilter] = useState<BookFilter>('all')
  // The home page opens the picker with a book already chosen.
  const [bookId, setBookId] = useState(() => useUi.getState().pickerBook)
  const [chapter, setChapter] = useState<number | undefined>(() =>
    bookId && getBook(bookId).chapters === 1 ? 1 : undefined,
  )
  const navigate = useNavigate()
  const close = () => useUi.getState().openDialog(null)

  const go = (ref: Ref) => {
    close()
    // The open tab takes the new name now; the reader only records it after its deferred render.
    useTabs.getState().track(ref)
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

  const steps = useRef<HTMLDivElement>(null)
  const step = `${bookId}/${chapter}`
  const shown = useRef(step)
  // The pressed control is gone; focus moves to the new step's heading or first item.
  useEffect(() => {
    if (shown.current === step) return
    shown.current = step
    steps.current?.querySelector<HTMLElement>('h3, button')?.focus()
  }, [step])

  return (
    <Sheet title={title} onClose={close}>
      {book && (
        <Button variant="ghost" className="mb-3" onClick={back}>
          <ArrowLeft aria-hidden="true" className="size-4" /> Back
        </Button>
      )}
      <div ref={steps}>
        {!book && (
          <BookList
            filter={filter}
            onFilter={setFilter}
            current={location?.book}
            onPick={chooseBook}
          />
        )}
        {book && !chapter && (
          <NumberGrid label="Chapter" count={book.chapters} onPick={setChapter} />
        )}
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
      </div>
    </Sheet>
  )
}

function VerseGrid(props: { book: string; chapter: number; onPick: (verse: number) => void }) {
  const { translation } = useSettings()
  const { data, error, retry } = useResource(`${translation}:${props.book}`, () =>
    loadBook(translation, props.book),
  )
  if (!data) return <Status error={error} retry={retry} />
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
      <h3 tabIndex={-1} className="mb-2 text-xs font-bold text-muted uppercase">
        {label}
      </h3>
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
