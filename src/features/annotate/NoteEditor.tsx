import { useState } from 'react'
import { formatRef, type Ref } from '../../bible/reference'
import { useLibrary } from '../../state/library'
import { useUi } from '../../state/ui'
import { Button } from '../../ui/Button'
import { appendSpoken, Dictation } from '../../ui/Dictation'
import { VisibilityControl } from '../privacy/VisibilityControl'
import { Excerpt } from '../study/Excerpt'

export function NoteEditor({
  passage,
  noteId,
  dictate,
}: {
  passage: Ref
  noteId?: string
  dictate?: boolean
}) {
  const existing = useLibrary((state) => (noteId ? state.records[noteId] : undefined))
  const note = existing?.kind === 'note' ? existing : undefined
  const [text, setText] = useState(note?.text ?? '')
  const { openPanel, notify, select } = useUi.getState()

  const close = () => {
    openPanel(null)
    select(null)
  }

  const save = () => {
    useLibrary.getState().save({
      id: note?.id,
      kind: 'note',
      book: passage.book,
      chapter: passage.chapter,
      from: note?.from ?? passage.verse!,
      to: note?.to ?? passage.end ?? passage.verse!,
      prompt: note?.prompt,
      visibility: note?.visibility,
      text: text.trim(),
      history: [],
    })
    notify('Note saved')
    close()
  }

  return (
    <form className="space-y-3" onSubmit={(event) => (event.preventDefault(), save())}>
      <blockquote className="font-book text-sm text-muted">
        <Excerpt passage={passage} clamp />
      </blockquote>
      {note?.prompt && <p className="font-semibold">{note.prompt}</p>}
      <label className="block">
        <span className="sr-only">Your note on {formatRef(passage)}</span>
        <textarea
          className="field min-h-40"
          value={text}
          autoFocus
          maxLength={20_000}
          onChange={(event) => setText(event.target.value)}
          placeholder="Reflections, questions, insights…"
        />
      </label>
      <Dictation
        autoStart={dictate}
        onText={(spoken) => setText((current) => appendSpoken(current, spoken))}
      />
      <div className="flex gap-2">
        <Button type="submit" variant="solid" className="flex-1" disabled={!text.trim()}>
          Save note
        </Button>
        {note && (
          <Button
            onClick={() => {
              useLibrary.getState().remove(note.id)
              notify('Note deleted')
              close()
            }}
          >
            Delete
          </Button>
        )}
      </div>
      {note && <VisibilityControl item={note} />}
    </form>
  )
}
