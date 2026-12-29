/** Optional, unscored review at the end of a chapter. Nothing is recorded. */
import { useState } from 'react'
import {
  loadBook,
  loadPeople,
  loadPeopleInBook,
  loadPlaces,
  loadSpeakers,
  useResource,
} from '../../bible/data'
import { useSettings } from '../../state/settings'
import { useUi } from '../../state/ui'
import { Button } from '../../ui/Button'
import { Empty, Status } from '../../ui/controls'
import { verseElementId } from '../reader/verseId'
import { buildQuestions, type Question } from './questions'

export function CheckIn({ book, chapter }: { book: string; chapter: number }) {
  const [open, setOpen] = useState(false)
  const focus = useUi((state) => state.focus)
  if (focus) return null
  if (!open)
    return (
      <div className="no-print my-4 text-center font-sans">
        <Button variant="ghost" onClick={() => setOpen(true)}>
          Check your understanding
        </Button>
      </div>
    )
  return <Questions book={book} chapter={chapter} onClose={() => setOpen(false)} />
}

function Questions({
  book,
  chapter,
  onClose,
}: {
  book: string
  chapter: number
  onClose: () => void
}) {
  const { translation } = useSettings()
  const { data, error, retry } = useResource(
    `checkin:${translation}:${book}:${chapter}`,
    async () => {
      const [text, speakers, mentions, index, places] = await Promise.all([
        loadBook(translation, book),
        loadSpeakers(book),
        loadPeopleInBook(book),
        loadPeople(),
        loadPlaces(),
      ])
      const people = Object.fromEntries(
        Object.entries(mentions).map(([key, ids]) => [
          key,
          ids.filter((id) => !id.startsWith('god_')).map((id) => index[id].name),
        ]),
      )
      return buildQuestions({ book, chapter, text, speakers, people, places })
    },
  )

  return (
    <section
      className="no-print card my-6 space-y-5 font-sans text-base leading-normal"
      aria-label="Check your understanding"
    >
      {!data ? (
        <Status error={error} retry={retry} />
      ) : !data.length ? (
        <Empty>There are no questions for this chapter.</Empty>
      ) : (
        data.map((question) => (
          <Ask key={question.prompt} question={question} book={book} chapter={chapter} />
        ))
      )}
      <Button variant="ghost" onClick={onClose}>
        Close
      </Button>
    </section>
  )
}

function Ask({ question, book, chapter }: { question: Question; book: string; chapter: number }) {
  const [picked, setPicked] = useState<number>()
  const correct = picked === question.answer
  const show = () =>
    document
      .getElementById(verseElementId(book, chapter, question.verse))
      ?.scrollIntoView({ block: 'center' })

  return (
    <fieldset>
      <legend className="mb-2 font-semibold">{question.prompt}</legend>
      <div className="grid gap-2">
        {question.options.map((option, index) => (
          <Button
            key={option}
            variant={picked === index ? 'solid' : 'soft'}
            aria-pressed={picked === index}
            className="h-auto justify-start py-2 text-left"
            onClick={() => setPicked(index)}
          >
            {option}
          </Button>
        ))}
      </div>
      <p role="status" className="mt-2 text-sm">
        {picked !== undefined && (
          <>
            {correct ? 'Yes.' : 'Not quite. Have another look.'}{' '}
            <button type="button" className="min-h-9 text-accent underline" onClick={show}>
              See verse {question.verse}
            </button>
          </>
        )}
      </p>
    </fieldset>
  )
}
