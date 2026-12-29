import { useRef, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { bookIndex } from '../../bible/books'
import { PROMPTS } from '../../content/prompts'
import { useLibrary, useRecords } from '../../state/library'
import { updateSettings } from '../../state/settings'
import { useUi } from '../../state/ui'
import { Button } from '../../ui/Button'

/** Optional question and private journal box at the end of a chapter. */
export function Reflection({ book, chapter }: { book: string; chapter: number }) {
  const [open, setOpen] = useState(false)
  const [index, setIndex] = useState((bookIndex(book) * 7 + chapter) % PROMPTS.length)
  const prompt = PROMPTS[index]
  const saved = useRecords('note').find(
    (note) => note.book === book && note.chapter === chapter && note.prompt === prompt.text,
  )
  const [draft, setDraft] = useState<string | null>(null)
  const confirmation = useRef<HTMLParagraphElement>(null)
  const focus = useUi((state) => state.focus)
  const value = draft ?? saved?.text ?? ''

  if (focus) return null

  if (!open)
    return (
      <div className="no-print my-6 text-center font-sans">
        <Button onClick={() => setOpen(true)}>Reflect on this chapter</Button>
      </div>
    )

  const write = () => {
    useLibrary.getState().save({
      id: saved?.id,
      kind: 'note',
      book,
      chapter,
      // Verse 0 marks the whole chapter, so the note is not labelled as verse 1.
      from: 0,
      to: 0,
      prompt: prompt.text,
      text: value.trim(),
      history: [],
    })
    setDraft(null)
  }

  // Unsaved writing becomes a note first, so changing question or hiding prompts cannot drop it.
  const keep = () => {
    if (draft?.trim()) write()
    setDraft(null)
  }

  return (
    <form
      className="no-print card my-6 space-y-3 font-sans text-base leading-normal"
      onSubmit={(event) => {
        event.preventDefault()
        write()
        // The save button disables once saved, so focus moves to the confirmation first.
        confirmation.current?.focus()
      }}
    >
      <p className="text-xs font-bold text-muted uppercase">{prompt.angle}</p>
      <label className="block">
        <span className="font-book text-lg">{prompt.text}</span>
        <textarea
          className="field mt-2 min-h-28"
          value={value}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Only you can see this."
        />
      </label>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant="solid" disabled={!value.trim() || draft === null}>
          Save to notes
        </Button>
        <Button
          onClick={() => {
            keep()
            setIndex((index + 1) % PROMPTS.length)
          }}
        >
          <RefreshCw aria-hidden="true" className="size-4" /> Another angle
        </Button>
        <Button variant="ghost" onClick={() => setOpen(false)}>
          Hide
        </Button>
        <Button
          variant="ghost"
          onClick={() => {
            keep()
            updateSettings({ prompts: false })
          }}
        >
          Don’t show prompts
        </Button>
        <p
          ref={confirmation}
          role="status"
          tabIndex={-1}
          className="self-center text-sm text-muted"
        >
          {saved && draft === null && 'Saved to notes'}
        </p>
      </div>
    </form>
  )
}
