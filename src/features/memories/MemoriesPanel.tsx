/** Then and now: an older note or highlight beside room for a fresh one. */
import { useRef, useState } from 'react'
import { formatRef, type Ref } from '../../bible/reference'
import { useLibrary } from '../../state/library'
import { updateSettings } from '../../state/settings'
import { useUi } from '../../state/ui'
import { Button } from '../../ui/Button'
import { Empty } from '../../ui/controls'
import { cx } from '../../ui/cx'
import { recordRef } from '../annotate/Highlights'
import { HIGHLIGHT_CLASS } from '../reader/VerseText'
import { Excerpt } from '../study/Excerpt'
import { memoriesIn, writtenAt, type Memory } from './memories'

export function MemoriesPanel({ passage }: { passage: Ref }) {
  const records = useLibrary((state) => state.records)
  const [now] = useState(Date.now)
  const memories = memoriesIn(records, passage.book, passage.chapter, now)

  return (
    <div className="space-y-4">
      {!memories.length && <Empty>Nothing older is saved for this chapter.</Empty>}
      {memories.map((memory) => (
        <ThenAndNow key={memory.id} memory={memory} />
      ))}
      <Button
        variant="ghost"
        onClick={() => {
          updateSettings({ resurface: false })
          useUi.getState().openPanel(null)
          useUi.getState().notify('Past reflections are hidden. Turn them on again in Settings.')
        }}
      >
        Hide past reflections
      </Button>
    </div>
  )
}

function ThenAndNow({ memory }: { memory: Memory }) {
  const [text, setText] = useState('')
  const [saved, setSaved] = useState(false)
  const confirmation = useRef<HTMLParagraphElement>(null)
  const ref = recordRef(memory)

  const save = () => {
    useLibrary.getState().save({
      kind: 'note',
      book: memory.book,
      chapter: memory.chapter,
      from: memory.from,
      to: memory.to,
      text: text.trim(),
      history: [],
    })
    setSaved(true)
    // The save button disables once saved, so focus moves to the confirmation first.
    confirmation.current?.focus()
  }

  return (
    <section className="card space-y-2" aria-label={formatRef(ref)}>
      <h3 className="font-semibold">{formatRef(ref)}</h3>
      <p
        className={cx(
          'rounded px-1 font-book text-sm',
          memory.kind === 'highlight' && HIGHLIGHT_CLASS[memory.color],
        )}
      >
        <Excerpt passage={ref} clamp />
      </p>
      <p className="text-xs font-bold text-muted uppercase">
        Then · {new Date(writtenAt(memory)).toLocaleDateString()}
      </p>
      <p className="whitespace-pre-wrap">
        {memory.kind === 'note'
          ? memory.text
          : `You highlighted this${memory.label ? ` as “${memory.label}”` : ''}.`}
      </p>
      <form onSubmit={(event) => (event.preventDefault(), save())}>
        <label>
          <span className="text-xs font-bold text-muted uppercase">Now</span>
          <textarea
            className="field"
            rows={3}
            placeholder="What do you see today?"
            value={text}
            disabled={saved}
            onChange={(event) => setText(event.target.value)}
          />
        </label>
        <Button type="submit" disabled={!text.trim() || saved}>
          Save today’s note
        </Button>
        <p ref={confirmation} role="status" tabIndex={-1}>
          {saved && 'Saved to notes'}
        </p>
      </form>
    </section>
  )
}
