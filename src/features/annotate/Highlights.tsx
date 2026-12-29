import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { Link } from 'react-router'
import { formatRef, readerPath, refOrder, type Ref } from '../../bible/reference'
import { removeWithUndo, useLibrary, useRecords } from '../../state/library'
import { HIGHLIGHT_COLORS, type HighlightColor } from '../../state/constants'
import { type RecordOf } from '../../state/records'
import { IconButton } from '../../ui/Button'
import { Empty } from '../../ui/controls'
import { cx } from '../../ui/cx'
import { HIGHLIGHT_CLASS } from '../reader/VerseText'
import { Excerpt } from '../study/Excerpt'

export const recordRef = (item: {
  book: string
  chapter: number
  from: number
  to: number
}): Ref => ({
  book: item.book,
  chapter: item.chapter,
  verse: item.from,
  end: item.to > item.from ? item.to : undefined,
})

export function Highlights() {
  const highlights = useRecords('highlight')
  const [color, setColor] = useState('')
  const [label, setLabel] = useState('')
  const labels = [...new Set(highlights.map((item) => item.label).filter(Boolean))].sort()
  const shown = highlights
    .filter((item) => (!color || item.color === color) && (!label || item.label === label))
    .sort((a, b) => refOrder(recordRef(a)) - refOrder(recordRef(b)))

  const recolor = (item: RecordOf<'highlight'>, next: HighlightColor) =>
    useLibrary.getState().save({ ...item, color: next })

  return (
    <>
      <div className="mb-4 flex gap-2">
        <label className="flex-1">
          <span className="sr-only">Filter by colour</span>
          <select
            className="field capitalize"
            value={color}
            onChange={(event) => setColor(event.target.value)}
          >
            <option value="">All colours</option>
            {HIGHLIGHT_COLORS.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </label>
        <label className="flex-1">
          <span className="sr-only">Filter by theme label</span>
          <select
            className="field"
            value={label}
            onChange={(event) => setLabel(event.target.value)}
          >
            <option value="">All themes</option>
            {labels.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </label>
      </div>
      {!shown.length && <Empty>Select a verse while reading, then choose Highlight.</Empty>}
      <ul className="space-y-3">
        {shown.map((item) => (
          <li key={item.id} className="card">
            <div className="flex items-center justify-between gap-2">
              <Link className="font-semibold underline" to={readerPath(recordRef(item))}>
                {formatRef(recordRef(item))}
              </Link>
              <IconButton
                label={`Remove highlight on ${formatRef(recordRef(item))}`}
                onClick={() => removeWithUndo('Highlight removed', item.id)}
              >
                <Trash2 aria-hidden="true" className="size-4" />
              </IconButton>
            </div>
            {item.label && <p className="text-sm text-muted">{item.label}</p>}
            <p className={cx('my-2 rounded px-2 py-1 font-book', HIGHLIGHT_CLASS[item.color])}>
              <Excerpt passage={recordRef(item)} clamp />
            </p>
            <div className="flex gap-2" role="group" aria-label="Change colour">
              {HIGHLIGHT_COLORS.map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-label={option}
                  aria-pressed={option === item.color}
                  className={cx(
                    'size-9 rounded-full border-2 border-line aria-pressed:border-ink',
                    HIGHLIGHT_CLASS[option],
                  )}
                  onClick={() => recolor(item, option)}
                />
              ))}
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}
