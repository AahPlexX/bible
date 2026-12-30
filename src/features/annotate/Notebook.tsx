import { useState } from 'react'
import { Link } from 'react-router'
import { formatRef, readerPath, refOrder } from '../../bible/reference'
import { useRecords } from '../../state/library'
import { useUi } from '../../state/ui'
import { Button } from '../../ui/Button'
import { Empty } from '../../ui/controls'
import { recordRef } from './Highlights'

export function Notebook() {
  const notes = useRecords('note')
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<'recent' | 'bible'>('recent')
  const needle = query.toLowerCase()
  const shown = notes
    .filter((note) =>
      `${note.text} ${note.prompt ?? ''} ${formatRef(recordRef(note))}`
        .toLowerCase()
        .includes(needle),
    )
    .sort((a, b) =>
      sort === 'recent'
        ? b.updatedAt - a.updatedAt
        : refOrder(recordRef(a)) - refOrder(recordRef(b)),
    )

  return (
    <>
      <div className="mb-4 flex gap-2">
        <label className="flex-1">
          <span className="sr-only">Search notes</span>
          <input
            type="search"
            className="field"
            placeholder="Search notes"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <label>
          <span className="sr-only">Sort notes</span>
          <select
            className="field"
            value={sort}
            onChange={(event) => setSort(event.target.value as typeof sort)}
          >
            <option value="recent">Newest</option>
            <option value="bible">Bible order</option>
          </select>
        </label>
      </div>
      {!shown.length && (
        <Empty>
          {notes.length
            ? 'No notes to show.'
            : 'No notes yet. Select a verse while reading, then choose Note.'}
        </Empty>
      )}
      <ul className="space-y-3">
        {shown.map((note) => (
          <li key={note.id} className="card">
            <div className="flex items-center justify-between gap-2">
              <Link className="font-semibold underline" to={readerPath(recordRef(note))}>
                {formatRef(recordRef(note))}
              </Link>
              <Button
                variant="ghost"
                aria-label={`Edit note on ${formatRef(recordRef(note))}`}
                onClick={() =>
                  useUi
                    .getState()
                    .openPanel({ type: 'note', ref: recordRef(note), noteId: note.id })
                }
              >
                Edit
              </Button>
            </div>
            {note.prompt && <p className="text-sm text-muted italic">{note.prompt}</p>}
            <p className="mt-1 wrap-break-word whitespace-pre-wrap">{note.text}</p>
            <p className="mt-2 text-xs text-muted">
              {new Date(note.updatedAt).toLocaleDateString()}
            </p>
          </li>
        ))}
      </ul>
    </>
  )
}
