import { useState } from 'react'
import { Printer } from 'lucide-react'
import { useSearchParams } from 'react-router'
import { getBook } from '../../bible/books'
import { loadBook, translationName, useResource } from '../../bible/data'
import { decodeRef, formatRef } from '../../bible/reference'
import { useRecords } from '../../state/library'
import { useSettings } from '../../state/settings'
import { Button } from '../../ui/Button'
import { Status, Toggle } from '../../ui/controls'

export function PrintPage() {
  const [params] = useSearchParams()
  const initial = decodeRef(params.get('ref') ?? '') ?? { book: 'JHN', chapter: 1 }
  const { translation } = useSettings()
  const { data, error } = useResource(`${translation}:${initial.book}`, () =>
    loadBook(translation, initial.book),
  )
  const notes = useRecords('note')
  const [first, setFirst] = useState(initial.chapter)
  const [last, setLast] = useState(initial.chapter)
  const [from, setFrom] = useState(initial.verse ?? 1)
  const [to, setTo] = useState(initial.verse ? (initial.end ?? initial.verse) : 999)
  const [options, setOptions] = useState({
    headings: true,
    numbers: true,
    notes: false,
    margin: false,
  })
  const info = getBook(initial.book)

  const chapters = Array.from(
    { length: Math.max(1, last - first + 1) },
    (_, index) => first + index,
  )
  const toggle = (key: keyof typeof options) => (value: boolean) =>
    setOptions({ ...options, [key]: value })
  const number = (label: string, value: number, set: (value: number) => void, max: number) => (
    <label>
      <span className="text-sm text-muted">{label}</span>
      <input
        type="number"
        className="field"
        min={1}
        max={max}
        value={Math.min(value, max)}
        onChange={(event) => set(Math.min(max, Math.max(1, Number(event.target.value))))}
      />
    </label>
  )
  const verseCount = (chapter: number) => data?.[chapter - 1]?.length ?? 1

  return (
    <div className="page print:max-w-none print:p-0">
      <div className="no-print card mb-6">
        <h1 className="page-title">Print {info.name}</h1>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {number(
            'From chapter',
            first,
            (value) => (setFirst(value), setLast(Math.max(value, last))),
            info.chapters,
          )}
          {number('From verse', from, setFrom, verseCount(first))}
          {number('To chapter', last, (value) => setLast(Math.max(value, first)), info.chapters)}
          {number('To verse', to, setTo, verseCount(last))}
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
        </div>
        <Button variant="solid" className="w-full" disabled={!data} onClick={() => window.print()}>
          <Printer aria-hidden="true" className="size-4" /> Print or save as PDF
        </Button>
        <p className="mt-2 text-sm text-muted">
          To keep a portable copy, choose “Save as PDF” in your device’s print window. The preview
          below is what prints.
        </p>
      </div>
      {!data ? (
        <Status error={error} />
      ) : (
        <article
          aria-label="Print preview"
          className={`border border-line bg-surface p-6 font-book text-[12pt] leading-relaxed print:border-0 print:p-0 ${options.margin ? 'pr-[35%] print:pr-[35%]' : ''}`}
        >
          {chapters.map((chapter) => (
            <section key={chapter}>
              <h2 className="mt-4 mb-2 break-after-avoid text-xl font-semibold">
                {formatRef({ book: info.id, chapter })}
              </h2>
              {(data[chapter - 1] ?? []).map((verse, index) => {
                const value = index + 1
                if ((chapter === first && value < from) || (chapter === last && value > to))
                  return null
                const attached = notes.filter(
                  (note) => note.book === info.id && note.chapter === chapter && note.to === value,
                )
                return (
                  <span key={value}>
                    {options.headings && verse.h && (
                      <span className="mt-3 block break-after-avoid font-sans text-[0.9em] font-semibold">
                        {verse.h}
                      </span>
                    )}
                    {options.numbers && <sup className="mr-0.5 font-sans">{value}</sup>}
                    <span className={verse.q ? 'block pl-6 whitespace-pre-line' : undefined}>
                      {verse.t}{' '}
                    </span>
                    {options.notes &&
                      attached.map((note) => (
                        <span
                          key={note.id}
                          className="my-2 block border-l-4 border-line pl-3 font-sans text-[0.85em] whitespace-pre-wrap"
                        >
                          {note.text}
                        </span>
                      ))}
                  </span>
                )
              })}
            </section>
          ))}
          <p className="mt-6 font-sans text-xs">{translationName(translation)}</p>
        </article>
      )}
    </div>
  )
}
