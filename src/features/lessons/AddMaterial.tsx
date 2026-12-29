/** Adds blank blocks, typed references, or material already saved in the library. */
import { useState } from 'react'
import { decodeRef, encodeRef, formatRef, parseReference } from '../../bible/reference'
import { GLOSSARY, GLOSSARY_TERMS } from '../../content/glossary'
import { useRecords } from '../../state/library'
import type { LessonBlock } from '../../state/records'
import { useUi } from '../../state/ui'
import { Button } from '../../ui/Button'
import { recordRef } from '../annotate/Highlights'

type NewBlock = Omit<LessonBlock, 'id'>

export function AddMaterial({ onAdd }: { onAdd: (blocks: NewBlock[]) => void }) {
  const [typed, setTyped] = useState('')
  const bookmarks = useRecords('bookmark')
  const collections = useRecords('collection')
  const notes = useRecords('note')

  const addTyped = () => {
    const ref = parseReference(typed)
    if (!ref) return useUi.getState().notify('Enter a reference such as John 15:1-5.')
    onAdd([{ type: 'passage', text: '', ref: encodeRef(ref) }])
    setTyped('')
  }

  const addCollection = (id: string) => {
    const saved = bookmarks
      .filter((bookmark) => bookmark.collectionId === id)
      .sort((a, b) => a.order - b.order)
    const name = collections.find((item) => item.id === id)!.name
    onAdd([
      { type: 'heading', text: name },
      ...saved.map((bookmark) => ({
        type: 'passage' as const,
        ref: bookmark.ref,
        text: bookmark.note ?? '',
      })),
    ])
  }

  const addNote = (id: string) => {
    const note = notes.find((item) => item.id === id)!
    onAdd([{ type: 'passage', ref: encodeRef(recordRef(note)), text: note.text }])
  }

  const picker = (
    label: string,
    options: { value: string; label: string }[],
    onPick: (value: string) => void,
  ) =>
    options.length > 0 && (
      <label>
        <span className="sr-only">{label}</span>
        <select
          className="field"
          value=""
          onChange={(event) => event.target.value && onPick(event.target.value)}
        >
          <option value="">{label}…</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
    )

  return (
    <section className="card space-y-3" aria-label="Add material">
      <div className="flex flex-wrap gap-2">
        {(['heading', 'point', 'question'] as const).map((type) => (
          <Button key={type} onClick={() => onAdd([{ type, text: '' }])}>
            Add {type === 'point' ? 'talking point' : type}
          </Button>
        ))}
      </div>
      <form className="flex gap-2" onSubmit={(event) => (event.preventDefault(), addTyped())}>
        <label className="flex-1">
          <span className="sr-only">Passage to add</span>
          <input
            className="field"
            placeholder="Add a passage, e.g. John 15:1-5"
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
          />
        </label>
        <Button type="submit" disabled={!typed.trim()}>
          Add passage
        </Button>
      </form>
      <div className="grid gap-2 sm:grid-cols-2">
        {picker(
          'From bookmarks',
          [...new Set(bookmarks.map((bookmark) => bookmark.ref))]
            .filter((ref) => decodeRef(ref))
            .map((ref) => ({ value: ref, label: formatRef(decodeRef(ref)!) })),
          (ref) => onAdd([{ type: 'passage', ref, text: '' }]),
        )}
        {picker(
          'A whole collection',
          collections.map((item) => ({ value: item.id, label: item.name })),
          addCollection,
        )}
        {picker(
          'From my notes',
          notes.map((note) => ({
            value: note.id,
            label: `${formatRef(recordRef(note))}: ${note.text.slice(0, 40)}`,
          })),
          addNote,
        )}
        {picker(
          'A glossary note',
          GLOSSARY_TERMS.map((term) => ({ value: term, label: term })),
          (term) => onAdd([{ type: 'point', text: `${term}: ${GLOSSARY[term]}` }]),
        )}
      </div>
    </section>
  )
}
