import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { useResource, type TranslationId, translationName } from '../../bible/data'
import { loadPassage, plainText } from '../../bible/passage'
import { decodeRef, formatRef } from '../../bible/reference'
import { removeWithUndo, useLibrary, useRecords } from '../../state/library'
import type { RecordOf } from '../../state/records'
import { Button, ButtonLink, IconButton } from '../../ui/Button'
import { Choices, Empty, Status } from '../../ui/controls'
import { bare, hiddenWords, phrases, STAGES } from './recall'
import { RATINGS, review, type Rating } from './schedule'

export function MemorizePage() {
  // A card whose verse cannot be read is left out, as an unreadable bookmark is.
  const cards = useRecords('memory')
    .filter((card) => decodeRef(card.ref))
    .sort((a, b) => a.due - b.due)
  const [openId, setOpenId] = useState<string>()
  // Read once so that the list does not reorder while the visitor practises.
  const [now] = useState(Date.now)
  const open = cards.find((card) => card.id === openId)

  return (
    <div className="page">
      <h1 className="page-title">Memorize</h1>
      {open ? (
        <Practice key={open.id} card={open} onDone={() => setOpenId(undefined)} />
      ) : (
        <>
          {!cards.length && (
            <Empty>
              Select a verse while reading, then choose Memorize.
              <ButtonLink className="mt-3 w-full" to="/read">
                Go to reading
              </ButtonLink>
            </Empty>
          )}
          <ul className="space-y-2">
            {cards.map((card) => (
              <li key={card.id} className="card flex items-center gap-2 py-3">
                <div className="flex-1">
                  <p className="font-semibold">{formatRef(decodeRef(card.ref)!)}</p>
                  <p className="text-sm text-muted">
                    {card.due <= now
                      ? 'Due now'
                      : `Review ${new Date(card.due).toLocaleDateString()}`}
                  </p>
                </div>
                <Button
                  variant={card.due <= now ? 'solid' : 'soft'}
                  aria-label={`Practise ${formatRef(decodeRef(card.ref)!)}`}
                  onClick={() => setOpenId(card.id)}
                >
                  Practise
                </Button>
                <IconButton
                  label={`Remove memory verse ${formatRef(decodeRef(card.ref)!)}`}
                  onClick={() => removeWithUndo('Memory verse removed', card.id)}
                >
                  <Trash2 aria-hidden="true" className="size-4" />
                </IconButton>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}

type Mode = 'hide' | 'arrange'

function Practice({ card, onDone }: { card: RecordOf<'memory'>; onDone: () => void }) {
  const ref = decodeRef(card.ref)!
  const { data, error, retry } = useResource(card.id, () =>
    loadPassage(card.translation as TranslationId, ref),
  )
  const [mode, setMode] = useState<Mode>('hide')
  if (!data)
    return (
      <div className="space-y-4">
        <Status error={error} retry={retry} />
        <Button variant="ghost" onClick={onDone}>
          Back to list
        </Button>
      </div>
    )
  const text = plainText(data)

  const rate = (rating: Rating) => {
    useLibrary.getState().save(review(card, rating))
    onDone()
  }

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold">
        {formatRef(ref)}{' '}
        <span className="text-sm text-muted">
          {translationName(card.translation as TranslationId)}
        </span>
      </h2>
      <Choices
        label="Exercise"
        hideLabel
        value={mode}
        onChange={setMode}
        options={[
          { value: 'hide', label: 'Hidden words' },
          { value: 'arrange', label: 'Arrange phrases' },
        ]}
      />
      {mode === 'hide' ? <HiddenWords card={card} text={text} /> : <Arrange text={text} />}
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-muted">
          How well did you remember it?
        </legend>
        <div className="grid grid-cols-4 gap-2">
          {RATINGS.map((rating) => (
            <Button key={rating.id} onClick={() => rate(rating.id)}>
              {rating.label}
            </Button>
          ))}
        </div>
      </fieldset>
      <Button variant="ghost" onClick={onDone}>
        Back to list
      </Button>
    </div>
  )
}

function HiddenWords({ card, text }: { card: RecordOf<'memory'>; text: string }) {
  const [revealed, setRevealed] = useState(new Set<number>())
  const [hints, setHints] = useState(false)
  const [typed, setTyped] = useState('')
  const words = text.split(' ')
  const hidden = hiddenWords(words.length, card.stage)
  const next = words.findIndex((_, index) => hidden.has(index) && !revealed.has(index))

  const setStage = (stage: number) => {
    setRevealed(new Set())
    useLibrary.getState().save({ ...card, stage })
  }

  const type = (value: string) => {
    if (next >= 0 && bare(value) === bare(words[next])) {
      setRevealed(new Set(revealed).add(next))
      setTyped('')
    } else setTyped(value)
  }

  return (
    <>
      <p className="card font-book text-xl leading-loose">
        {words.map((word, index) =>
          hidden.has(index) && !revealed.has(index) ? (
            <button
              key={index}
              type="button"
              aria-label={`Reveal hidden word ${index + 1}`}
              className="mx-0.5 rounded border-b-2 border-accent bg-sunken px-1"
              onClick={() => setRevealed(new Set(revealed).add(index))}
            >
              <span aria-hidden="true">
                <span>{hints ? word[0] : <span className="invisible">{word[0]}</span>}</span>
                <span className="invisible">{word.slice(1)}</span>
              </span>
            </button>
          ) : (
            <span key={index}>{word} </span>
          ),
        )}
      </p>
      {next >= 0 && (
        <label className="block">
          <span className="text-sm text-muted">Type the next hidden word</span>
          <input
            className="field"
            value={typed}
            autoComplete="off"
            autoCapitalize="off"
            onChange={(event) => type(event.target.value)}
          />
        </label>
      )}
      <div className="flex flex-wrap gap-2">
        <Button
          aria-disabled={card.stage === 0}
          onClick={() => card.stage > 0 && setStage(card.stage - 1)}
        >
          Easier
        </Button>
        <Button
          variant="solid"
          aria-disabled={card.stage === STAGES.length - 1}
          onClick={() => card.stage < STAGES.length - 1 && setStage(card.stage + 1)}
        >
          Hide more
        </Button>
        <Button aria-pressed={hints} onClick={() => setHints(!hints)}>
          First letters
        </Button>
        <p className="self-center text-sm text-muted" role="status">
          {STAGES[card.stage]}
        </p>
      </div>
    </>
  )
}

function Arrange({ text }: { text: string }) {
  const parts = phrases(text)
  const shuffled = parts
    .map((_, index) => index)
    .sort((a, b) => ((a * 7 + 3) % 11) - ((b * 7 + 3) % 11))
  const [placed, setPlaced] = useState(0)
  const [wrong, setWrong] = useState(false)

  const pick = (index: number) => {
    // Identical phrases are interchangeable.
    if (parts[index] !== parts[placed]) return setWrong(true)
    setWrong(false)
    setPlaced(placed + 1)
  }

  return (
    <>
      <p className="card min-h-24 font-book text-xl">{parts.slice(0, placed).join(' ')}</p>
      <p role="status" className="min-h-5 text-sm text-muted">
        {placed === parts.length ? 'Complete!' : wrong ? 'Not that one yet. Try another.' : ''}
      </p>
      <div className="flex flex-wrap gap-2">
        {shuffled
          .filter((index) => index >= placed)
          .map((index) => (
            <Button key={index} className="h-auto py-2 text-left" onClick={() => pick(index)}>
              {parts[index]}
            </Button>
          ))}
      </div>
    </>
  )
}
