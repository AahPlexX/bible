import { useState } from 'react'
import { ArrowDown, ArrowLeft, ArrowUp, Presentation, Trash2 } from 'lucide-react'
import { useNavigate } from 'react-router'
import { decodeRef, formatRef } from '../../bible/reference'
import { newId, useLibrary } from '../../state/library'
import type { LessonBlock, RecordOf } from '../../state/records'
import { Button, ButtonLink, IconButton } from '../../ui/Button'
import { Choices, Empty } from '../../ui/controls'
import { Excerpt } from '../study/Excerpt'
import { AddMaterial } from './AddMaterial'
import { moveBlock } from './blocks'
import { Handout } from './Handout'

const LABELS: Record<LessonBlock['type'], string> = {
  heading: 'Heading',
  passage: 'Passage',
  point: 'Talking point',
  question: 'Discussion question',
}

export function LessonEditor({ lesson }: { lesson: RecordOf<'lesson'> }) {
  const [view, setView] = useState<'outline' | 'handout'>('outline')
  const navigate = useNavigate()
  const { save, remove } = useLibrary.getState()
  const update = (blocks: LessonBlock[]) => save({ ...lesson, blocks })
  const add = (blocks: Omit<LessonBlock, 'id'>[]) =>
    update([...lesson.blocks, ...blocks.map((block) => ({ ...block, id: newId() }))])

  return (
    <div className="page space-y-4 print:m-0 print:max-w-none print:p-0">
      <div className="no-print space-y-3">
        <ButtonLink variant="ghost" to="/lessons">
          <ArrowLeft aria-hidden="true" className="size-4" /> All lessons
        </ButtonLink>
        <h1 className="sr-only">{lesson.title}</h1>
        <label className="block">
          <span className="sr-only">Title</span>
          <input
            className="field font-book text-xl font-semibold"
            value={lesson.title}
            maxLength={120}
            onChange={(event) => save({ ...lesson, title: event.target.value })}
          />
        </label>
        <Choices
          label="View"
          hideLabel
          value={view}
          onChange={setView}
          options={[
            { value: 'outline', label: 'Outline' },
            { value: 'handout', label: 'Handout preview' },
          ]}
        />
      </div>
      {view === 'handout' ? (
        <Handout lesson={lesson} />
      ) : (
        <>
          {!lesson.blocks.length && <Empty>Add your first passage, point or question below.</Empty>}
          <ol className="space-y-2" aria-label="Outline">
            {lesson.blocks.map((block, index) => (
              <Block
                key={block.id}
                block={block}
                onChange={(next) =>
                  update(lesson.blocks.map((item) => (item.id === block.id ? next : item)))
                }
                onMove={(step) => update(moveBlock(lesson.blocks, index, step))}
                onRemove={() => {
                  if (block.text.trim() && !window.confirm('Remove this item and its text?')) return
                  update(lesson.blocks.filter((item) => item.id !== block.id))
                }}
                first={index === 0}
                last={index === lesson.blocks.length - 1}
              />
            ))}
          </ol>
          <AddMaterial onAdd={add} />
          <div className="flex flex-wrap gap-2">
            <ButtonLink to={`/present?lesson=${lesson.id}`}>
              <Presentation aria-hidden="true" className="size-4" /> Present
            </ButtonLink>
            <Button
              variant="ghost"
              onClick={() => {
                if (!window.confirm(`Delete “${lesson.title}”?`)) return
                remove(lesson.id)
                navigate('/lessons')
              }}
            >
              Delete lesson
            </Button>
          </div>
        </>
      )}
    </div>
  )
}

function Block({
  block,
  onChange,
  onMove,
  onRemove,
  first,
  last,
}: {
  block: LessonBlock
  onChange: (block: LessonBlock) => void
  onMove: (step: 1 | -1) => void
  onRemove: () => void
  first: boolean
  last: boolean
}) {
  const ref = decodeRef(block.ref ?? '')
  const label = ref ? formatRef(ref) : LABELS[block.type]

  return (
    <li className={block.type === 'heading' ? 'card border-accent' : 'card'}>
      <div className="flex items-center gap-1">
        <p className="flex-1 text-xs font-bold text-muted uppercase">{label}</p>
        {/* aria-disabled keeps focus on the button after the move that disables it. */}
        <IconButton
          label={`Move ${label} up`}
          aria-disabled={first}
          className="aria-disabled:opacity-40"
          onClick={() => !first && onMove(-1)}
        >
          <ArrowUp aria-hidden="true" className="size-4" />
        </IconButton>
        <IconButton
          label={`Move ${label} down`}
          aria-disabled={last}
          className="aria-disabled:opacity-40"
          onClick={() => !last && onMove(1)}
        >
          <ArrowDown aria-hidden="true" className="size-4" />
        </IconButton>
        <IconButton label={`Remove ${label}`} onClick={onRemove}>
          <Trash2 aria-hidden="true" className="size-4" />
        </IconButton>
      </div>
      {ref && (
        <p className="my-1 font-book">
          <Excerpt passage={ref} />
        </p>
      )}
      <label className="block">
        <span className="sr-only">{ref ? `Comment on ${label}` : label}</span>
        <textarea
          className="field"
          rows={block.type === 'heading' || ref ? 1 : 2}
          placeholder={ref ? 'Comment (optional)' : LABELS[block.type]}
          value={block.text}
          maxLength={20_000}
          onChange={(event) => onChange({ ...block, text: event.target.value })}
        />
      </label>
    </li>
  )
}
