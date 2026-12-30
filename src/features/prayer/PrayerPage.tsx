/** A private prayer journal, kept apart from study notes. */
import { useRef, useState } from 'react'
import { Sparkles, Trash2 } from 'lucide-react'
import { useSearchParams } from 'react-router'
import { decodeRef, encodeRef, formatRef, parseReference, readerPath } from '../../bible/reference'
import { useLibrary, useRecords } from '../../state/library'
import { PRAYER_KINDS } from '../../state/constants'
import { type RecordOf } from '../../state/records'
import { useUi } from '../../state/ui'
import { Button, ButtonLink, IconButton } from '../../ui/Button'
import { Choices, Empty } from '../../ui/controls'
import { appendSpoken, Dictation } from '../../ui/Dictation'
import { useDraft } from '../../ui/useDraft'
import { Excerpt } from '../study/Excerpt'

type Category = (typeof PRAYER_KINDS)[number]

const LABELS: Record<Category, string> = {
  prayer: 'Prayer',
  intention: 'Intention',
  gratitude: 'Gratitude',
}

export function PrayerPage() {
  const [params] = useSearchParams()
  const attached = decodeRef(params.get('ref') ?? '')
  const entries = useRecords('prayer').sort(
    (a, b) => (b.createdAt ?? b.updatedAt) - (a.createdAt ?? a.updatedAt),
  )

  return (
    <div className="page space-y-4">
      <h1 className="page-title">Prayer journal</h1>
      <NewEntry attached={attached && encodeRef(attached)} />
      {!entries.length && <Empty>What you write here stays on your device.</Empty>}
      {entries.map((entry) => (
        <Entry key={entry.id} entry={entry} />
      ))}
    </div>
  )
}

function NewEntry({ attached }: { attached?: string }) {
  const [category, setCategory] = useState<Category>('prayer')
  // Kept for this tab, so leaving the page or following a link does not lose the entry.
  const [text, setDraft] = useDraft('prayer', '')
  const [refsJson, setRefsJson] = useDraft('prayer-refs', '[]')
  const refs: string[] = JSON.parse(refsJson)
  const setRefs = (next: string[]) => setRefsJson(JSON.stringify(next))
  // Dictated phrases can arrive before a re-render, so each one appends to the latest text.
  const latest = useRef(text)
  const setText = (next: string) => {
    latest.current = next
    setDraft(next)
  }
  // A passage arriving in the URL joins the entry once; removing it afterwards sticks.
  const [seen, setSeen] = useState<string>()
  if (attached !== seen) {
    setSeen(attached)
    if (attached && !refs.includes(attached)) setRefs([...refs, attached])
  }

  const save = () => {
    if (!text.trim()) return useUi.getState().notify('Write your entry first.')
    useLibrary.getState().save({ kind: 'prayer', category, text: text.trim(), refs, followUps: [] })
    // Setting the blank values both resets the form and clears the kept draft.
    setText('')
    setRefs([])
    useUi.getState().notify('Kept in your journal')
  }

  return (
    <form className="card space-y-3" onSubmit={(event) => (event.preventDefault(), save())}>
      <Choices
        label="Kind of entry"
        value={category}
        onChange={setCategory}
        options={PRAYER_KINDS.map((value) => ({ value, label: LABELS[value] }))}
      />
      <label className="block">
        <span className="sr-only">Your entry</span>
        <textarea
          className="field min-h-28"
          placeholder="Write what is on your heart"
          value={text}
          maxLength={20_000}
          onChange={(event) => setText(event.target.value)}
        />
      </label>
      <Dictation onText={(spoken) => setText(appendSpoken(latest.current, spoken))} />
      <AttachPassage refs={refs} onChange={setRefs} />
      <Button type="submit" variant="solid">
        Keep this entry
      </Button>
    </form>
  )
}

/** Verses chosen to sit alongside an entry, typed or picked from bookmarks. */
function AttachPassage({ refs, onChange }: { refs: string[]; onChange: (refs: string[]) => void }) {
  const [typed, setTyped] = useState('')
  const bookmarks = [...new Set(useRecords('bookmark').map((bookmark) => bookmark.ref))].filter(
    (ref) => decodeRef(ref),
  )

  const add = (ref: string) => {
    if (!refs.includes(ref)) onChange([...refs, ref])
    setTyped('')
  }
  const addTyped = () => {
    const ref = parseReference(typed)
    if (!ref) return useUi.getState().notify('Enter a reference such as Psalm 34:18.')
    add(encodeRef(ref))
  }

  return (
    <fieldset className="space-y-2">
      <legend className="text-sm text-muted">Verses to sit alongside (optional)</legend>
      {refs.map((encoded) => (
        <div key={encoded} className="flex items-start gap-2 rounded-lg bg-sunken p-2 text-sm">
          <p className="flex-1">
            <strong>{formatRef(decodeRef(encoded)!)}</strong>{' '}
            <Excerpt passage={decodeRef(encoded)!} clamp />
          </p>
          <IconButton
            label={`Remove ${formatRef(decodeRef(encoded)!)}`}
            onClick={() => onChange(refs.filter((ref) => ref !== encoded))}
          >
            <Trash2 aria-hidden="true" className="size-4" />
          </IconButton>
        </div>
      ))}
      <div className="flex flex-wrap gap-2">
        <label className="min-w-40 flex-1">
          <span className="sr-only">Reference to attach</span>
          <input
            className="field"
            placeholder="e.g. Psalm 34:18"
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== 'Enter') return
              event.preventDefault()
              addTyped()
            }}
          />
        </label>
        <Button onClick={addTyped}>Attach</Button>
        {bookmarks.length > 0 && (
          <label>
            <span className="sr-only">Attach a saved bookmark</span>
            <select className="field" value="" onChange={(event) => add(event.target.value)}>
              <option value="">From bookmarks…</option>
              {bookmarks.map((encoded) => (
                <option key={encoded} value={encoded}>
                  {formatRef(decodeRef(encoded)!)}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
    </fieldset>
  )
}

function Entry({ entry }: { entry: RecordOf<'prayer'> }) {
  const [text, setText] = useState('')
  const [milestone, setMilestone] = useState(false)
  const { save, remove } = useLibrary.getState()
  const written = new Date(entry.createdAt ?? entry.updatedAt).toLocaleDateString()

  const followUp = () => {
    save({
      ...entry,
      followUps: [...entry.followUps, { at: Date.now(), text: text.trim(), milestone }],
    })
    setText('')
    setMilestone(false)
  }

  return (
    <article className="card space-y-2" aria-label={`${LABELS[entry.category]}, ${written}`}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-bold text-muted uppercase">
          {LABELS[entry.category]} · {written}
        </p>
        <IconButton
          label={`Delete entry from ${written}`}
          onClick={() => window.confirm('Delete this entry?') && remove(entry.id)}
        >
          <Trash2 aria-hidden="true" className="size-4" />
        </IconButton>
      </div>
      <p className="wrap-break-word whitespace-pre-wrap">{entry.text}</p>
      {entry.refs.map((encoded) => {
        const ref = decodeRef(encoded)
        return (
          ref && (
            <blockquote key={encoded} className="border-l-2 border-accent pl-3 font-book">
              <Excerpt passage={ref} />
              <ButtonLink variant="ghost" className="font-sans" to={readerPath(ref)}>
                {formatRef(ref)}
              </ButtonLink>
            </blockquote>
          )
        )
      })}
      {entry.followUps.map((item) => (
        <div key={item.at} className="rounded-lg bg-sunken p-2 text-sm">
          <p className="flex items-center gap-1 text-xs font-bold text-muted">
            {item.milestone && <Sparkles aria-hidden="true" className="size-3.5 text-accent" />}
            {item.milestone ? 'Milestone' : 'Follow-up'} · {new Date(item.at).toLocaleDateString()}
          </p>
          <p className="whitespace-pre-wrap">{item.text}</p>
        </div>
      ))}
      <details>
        <summary className="min-h-9 text-sm font-medium">Add a follow-up</summary>
        <form className="space-y-2" onSubmit={(event) => (event.preventDefault(), followUp())}>
          <label className="block">
            <span className="sr-only">Follow-up</span>
            <textarea
              className="field"
              rows={2}
              placeholder="How did it unfold?"
              value={text}
              maxLength={4000}
              onChange={(event) => setText(event.target.value)}
            />
          </label>
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="size-5 accent-accent"
              checked={milestone}
              onChange={(event) => setMilestone(event.target.checked)}
            />
            Mark as a gratitude milestone
          </label>
          <Button type="submit" disabled={!text.trim()}>
            Add
          </Button>
        </form>
      </details>
    </article>
  )
}
