import { useMemo, useState } from 'react'
import { Printer } from 'lucide-react'
import { useSearchParams } from 'react-router'
import { getBook } from '../../bible/books'
import { loadBook, translationName, useResource } from '../../bible/data'
import { decodeRef, formatRef } from '../../bible/reference'
import type { BookText, Verse } from '../../bible/types'
import { useRecords } from '../../state/library'
import type { RecordOf } from '../../state/records'
import { useSettings } from '../../state/settings'
import { Button } from '../../ui/Button'
import { Choices, Status, Toggle } from '../../ui/controls'
import { PagedPreview, PAPERS, type Paper, type PrintBlock } from './PagedPreview'
import { chunkText, groupVerses } from './paginate'

interface Options {
  headings: boolean
  numbers: boolean
  notes: boolean
  margin: boolean
}

interface Range {
  first: number
  last: number
  from: number
  to: number
}

export function PrintPage() {
  const [params] = useSearchParams()
  const initial = decodeRef(params.get('ref') ?? '') ?? { book: 'JHN', chapter: 1 }
  const { translation } = useSettings()
  const { data, error, retry } = useResource(`${translation}:${initial.book}`, () =>
    loadBook(translation, initial.book),
  )
  const notes = useRecords('note')
  const [range, setRange] = useState<Range>({
    first: initial.chapter,
    last: initial.chapter,
    from: initial.verse ?? 1,
    to: initial.verse ? (initial.end ?? initial.verse) : 999,
  })
  const [options, setOptions] = useState<Options>({
    headings: true,
    numbers: true,
    notes: false,
    margin: false,
  })
  const [paper, setPaper] = useState<Paper>('a4')
  const info = getBook(initial.book)
  const { first, last, from, to } = range

  const blocks = useMemo(() => {
    if (!data) return []
    const attached = options.notes ? notes.filter((note) => note.book === initial.book) : []
    const passage = passageBlocks(data, initial.book, range, options, attached)
    // The translation name never ends up alone on a last sheet.
    const end = passage.at(-1)
    if (end) end.keepWithNext = true
    return [
      ...passage,
      {
        key: 'translation',
        content: <p className="mt-6 font-sans text-xs">{translationName(translation)}</p>,
      },
    ]
  }, [data, notes, range, options, translation, initial.book])

  const update = (change: Partial<Range>) =>
    setRange((current) => {
      const next = { ...current, ...change }
      // A new chapter may have fewer verses than the start verse kept from the old one.
      return {
        ...next,
        from: change.first !== undefined ? Math.min(next.from, verseCount(next.first)) : next.from,
        last: Math.max(next.first, next.last),
      }
    })
  const toggle = (key: keyof Options) => (value: boolean) =>
    setOptions({ ...options, [key]: value })
  const verseCount = (chapter: number) => data?.[chapter - 1]?.length ?? 1
  const number = (label: string, value: number, key: keyof Range, max: number) => (
    <label>
      <span className="text-sm text-muted">{label}</span>
      <input
        type="number"
        className="field"
        min={1}
        max={max}
        value={Math.min(value, max)}
        onChange={(event) =>
          update({ [key]: Math.min(max, Math.max(1, Number(event.target.value))) })
        }
      />
    </label>
  )

  return (
    <div className="page print:m-0 print:max-w-none print:p-0">
      <div className="no-print card mb-6">
        <h1 className="page-title">Print {info.name}</h1>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {number('From chapter', first, 'first', info.chapters)}
          {number('From verse', from, 'from', verseCount(first))}
          {number('To chapter', last, 'last', info.chapters)}
          {number('To verse', to, 'to', verseCount(last))}
        </div>
        <div className="my-3">
          <Toggle
            label="Section headings"
            checked={options.headings}
            onChange={toggle('headings')}
          />
          <Toggle label="Verse numbers" checked={options.numbers} onChange={toggle('numbers')} />
          <Toggle label="My notes" checked={options.notes} onChange={toggle('notes')} />
          <Toggle
            label="Wide margin for handwriting"
            checked={options.margin}
            onChange={toggle('margin')}
          />
          <Choices
            label="Paper"
            value={paper}
            onChange={setPaper}
            options={(Object.keys(PAPERS) as Paper[]).map((id) => ({
              value: id,
              label: PAPERS[id].label,
            }))}
          />
        </div>
        <Button variant="solid" className="w-full" disabled={!data} onClick={() => window.print()}>
          <Printer aria-hidden="true" className="size-4" /> Print or save as PDF
        </Button>
        <p className="mt-2 text-sm text-muted">
          To keep a portable copy, choose “Save as PDF” in your device’s print window.
        </p>
      </div>
      {!data ? (
        <Status error={error} retry={retry} />
      ) : (
        <PagedPreview blocks={blocks} paper={paper} wideMargin={options.margin} />
      )}
    </div>
  )
}

function passageBlocks(
  data: BookText,
  book: string,
  { first, last, from, to }: Range,
  options: Options,
  notes: RecordOf<'note'>[],
) {
  const blocks: PrintBlock[] = []
  for (let chapter = first; chapter <= last; chapter++) {
    blocks.push({
      key: `${chapter}`,
      content: <h2 className="pt-3 pb-2 text-xl font-semibold">{formatRef({ book, chapter })}</h2>,
      keepWithNext: true,
    })
    const verses = (data[chapter - 1] ?? [])
      .map((verse, index) => ({ ...verse, number: index + 1 }))
      .filter(({ number }) => !(chapter === first && number < from))
      .filter(({ number }) => !(chapter === last && number > to))
    for (const group of groupVerses(verses)) {
      blocks.push({
        key: `${chapter}:${group[0].number}`,
        content: <Paragraph verses={group} options={options} />,
      })
      const attached = notes.filter(
        (note) => note.chapter === chapter && group.some((verse) => verse.number === note.to),
      )
      blocks.push(...attached.flatMap(noteBlocks))
    }
  }
  return blocks
}

function noteBlocks(note: RecordOf<'note'>): PrintBlock[] {
  return chunkText(note.text).map((piece, index) => ({
    key: `${note.id}:${index}`,
    content: (
      <p className="border-l-4 border-neutral-400 pl-3 font-sans text-[0.85em] whitespace-pre-wrap">
        {piece || '\u00a0'}
      </p>
    ),
  }))
}

function Paragraph({
  verses,
  options,
}: {
  verses: (Verse & { number: number })[]
  options: Options
}) {
  return (
    <div className="pb-2">
      {options.headings && verses[0].h && (
        <h3 className="pt-2 font-sans text-[0.9em] font-semibold">{verses[0].h}</h3>
      )}
      <p>
        {verses.map((verse) => (
          <span
            key={verse.number}
            className={verse.q ? 'block pl-6 whitespace-pre-line' : undefined}
          >
            {options.numbers && <sup className="mr-0.5 font-sans">{verse.number}</sup>}
            {verse.t}{' '}
          </span>
        ))}
      </p>
    </div>
  )
}
