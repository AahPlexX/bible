/** The earlier and later passage side by side. */
import { useEffect, useState } from 'react'
import { getBook } from '../../bible/books'
import { loadEchoes, useResource } from '../../bible/data'
import { loadPassage, plainText, type PassageVerse } from '../../bible/passage'
import { decodeRef, encodeRef, formatRef, readerPath, type Ref } from '../../bible/reference'
import { useSettings } from '../../state/settings'
import { Button, ButtonLink } from '../../ui/Button'
import { Choices, Empty, Status } from '../../ui/controls'
import { cx } from '../../ui/cx'
import { compareWords, type Word } from './diff'

const STEP = 3

export function EchoView({ verse }: { verse: Ref }) {
  const { data, error, retry } = useResource(`echoes:${verse.book}`, () => loadEchoes(verse.book))
  const [choice, setChoice] = useState<string>()
  if (!data) return <Status error={error} retry={retry} />

  // An entry whose reference does not decode is skipped, not allowed to crash the render.
  const echoes = (data[`${verse.chapter}:${verse.verse}`] ?? []).filter(([ref]) => decodeRef(ref))
  if (!echoes.length) return <Empty>No quotation or echo is recorded for this verse.</Empty>
  const [ref, kind] = echoes.find(([candidate]) => candidate === choice) ?? echoes[0]
  const other = decodeRef(ref)!
  const [earlier, later] = getBook(verse.book).testament === 'old' ? [verse, other] : [other, verse]

  return (
    <div className="space-y-4">
      {echoes.length > 1 && (
        <Choices
          label="Linked passages"
          value={ref}
          onChange={setChoice}
          options={echoes.map(([value]) => ({ value, label: formatRef(decodeRef(value)!) }))}
        />
      )}
      <p className="text-sm text-muted">
        {kind === 'quote' ? 'Direct quotation.' : 'Echo: a likely allusion.'} Words both passages
        share are underlined.
      </p>
      <Comparison
        key={`${encodeRef(earlier)}|${encodeRef(later)}`}
        earlier={earlier}
        later={later}
      />
    </div>
  )
}

/** Widens a verse span by a number of verses on each side. */
const widen = (ref: Ref, extra: number): Ref => {
  const from = ref.verse ?? 1
  return { ...ref, verse: Math.max(1, from - extra), end: (ref.end ?? from) + extra }
}

function Comparison({ earlier, later }: { earlier: Ref; later: Ref }) {
  const { translation } = useSettings()
  const [extra, setExtra] = useState({ earlier: 0, later: 0 })
  const {
    data: loaded,
    error,
    retry,
  } = useResource(
    `${translation}:${encodeRef(earlier)}:${encodeRef(later)}:${extra.earlier}:${extra.later}`,
    () =>
      Promise.all([
        loadPassage(translation, widen(earlier, extra.earlier)),
        loadPassage(translation, widen(later, extra.later)),
      ]),
  )
  // Wider passages load under a new key. Keep the last ones on screen meanwhile, so the
  // "More context" button that was pressed stays mounted and keeps keyboard focus.
  const [shown, setShown] = useState(loaded)
  useEffect(() => {
    if (loaded) setShown(loaded)
  }, [loaded])
  const data = loaded ?? (error ? undefined : shown)
  if (!data) return <Status error={error} retry={retry} />

  // Only the linked verses are compared; context is shown plain.
  const core = (verses: PassageVerse[], ref: Ref) =>
    verses.filter((item) => item.number >= ref.verse! && item.number <= (ref.end ?? ref.verse!))
  const [first, second] = compareWords(
    plainText(core(data[0], earlier)),
    plainText(core(data[1], later)),
  )

  return (
    <div className="@container">
      <div className="grid gap-4 @lg:grid-cols-2">
        {(
          [
            ['Earlier', earlier, data[0], first, 'earlier'],
            ['Later', later, data[1], second, 'later'],
          ] as const
        ).map(([label, ref, verses, words, side]) => (
          <section key={label} className="card" aria-label={`${label}: ${formatRef(ref)}`}>
            <p className="text-xs font-bold text-muted uppercase">{label}</p>
            <h3 className="font-semibold">{formatRef(ref)}</h3>
            <div className="my-2 font-book leading-relaxed">
              <Context verses={verses.filter((item) => item.number < ref.verse!)} />
              <p>
                <Highlighted words={words} />
              </p>
              <Context verses={verses.filter((item) => item.number > (ref.end ?? ref.verse!))} />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => setExtra({ ...extra, [side]: extra[side] + STEP })}>
                More context
              </Button>
              <ButtonLink variant="ghost" to={readerPath(ref)}>
                Open
              </ButtonLink>
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}

function Context({ verses }: { verses: PassageVerse[] }) {
  if (!verses.length) return null
  return (
    <p className="text-muted">
      {verses.map((item) => (
        <span key={item.number}>
          <sup className="mr-0.5">{item.number}</sup>
          {item.t}{' '}
        </span>
      ))}
    </p>
  )
}

function Highlighted({ words }: { words: Word[] }) {
  return words.map((word, index) => (
    <span key={index}>
      <span
        className={cx(
          word.shared &&
            'font-semibold underline decoration-accent decoration-2 underline-offset-4',
        )}
      >
        {word.text}
      </span>{' '}
    </span>
  ))
}
