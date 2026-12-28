/** A quiet workspace for laying out how a passage's phrases relate. */
import { useState, type KeyboardEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { translationName, useResource, type TranslationId } from '../../bible/data'
import { loadPassage } from '../../bible/passage'
import { decodeRef, encodeRef, formatRef, type Ref } from '../../bible/reference'
import { useLibrary, useRecords } from '../../state/library'
import { RELATIONS } from '../../state/constants'
import { type DiagramLine } from '../../state/records'
import { useSettings } from '../../state/settings'
import { useUi } from '../../state/ui'
import { Button, ButtonLink } from '../../ui/Button'
import { Empty, Status } from '../../ui/controls'
import { cx } from '../../ui/cx'
import { indentLine, initialLines, joinWithPrevious, splitLine } from './lines'

export function DiagramPage() {
  const [params] = useSearchParams()
  const ref = decodeRef(params.get('ref') ?? '')
  const { translation } = useSettings()
  return ref ? (
    <Loader key={`${encodeRef(ref)}:${translation}`} passage={ref} translation={translation} />
  ) : (
    <Saved />
  )
}

function Saved() {
  const diagrams = useRecords('diagram').sort((a, b) => b.updatedAt - a.updatedAt)
  return (
    <div className="page space-y-4">
      <h1 className="page-title">Thought diagrams</h1>
      {!diagrams.length && <Empty>Select a verse while reading, then choose Diagram.</Empty>}
      <ul className="space-y-2">
        {diagrams.map((diagram) => (
          <li key={diagram.id}>
            <Link className="card block hover:bg-sunken" to={`/diagram?ref=${diagram.ref}`}>
              <span className="font-semibold">{formatRef(decodeRef(diagram.ref)!)}</span>{' '}
              <span className="text-sm text-muted">
                {translationName(diagram.translation as TranslationId)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

const diagramId = (ref: Ref, translation: string) => `diagram:${encodeRef(ref)}:${translation}`

function Loader({ passage, translation }: { passage: Ref; translation: TranslationId }) {
  const saved = useLibrary((state) => state.records[diagramId(passage, translation)])
  const { data, error } = useResource(`${translation}:${encodeRef(passage)}`, () =>
    loadPassage(translation, passage),
  )
  if (!data)
    return (
      <div className="page">
        <Status error={error} />
      </div>
    )
  const fresh = initialLines(data.map((verse) => verse.t).join('\n'))
  const stored = saved?.kind === 'diagram' && !saved.deleted ? saved.lines : undefined
  return <Workspace passage={passage} translation={translation} stored={stored} fresh={fresh} />
}

function Workspace({
  passage,
  translation,
  stored,
  fresh,
}: {
  passage: Ref
  translation: TranslationId
  stored?: DiagramLine[]
  fresh: DiagramLine[]
}) {
  const [lines, setLines] = useState(stored ?? fresh)
  const [selected, setSelected] = useState(0)
  const [splitting, setSplitting] = useState(false)
  const line = lines[Math.min(selected, lines.length - 1)]

  const save = () => {
    useLibrary.getState().save({
      id: diagramId(passage, translation),
      kind: 'diagram',
      ref: encodeRef(passage),
      translation,
      lines,
    })
    useUi.getState().notify('Diagram saved')
  }

  const onKey = (index: number) => (event: KeyboardEvent) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
    event.preventDefault()
    setLines(indentLine(lines, index, event.key === 'ArrowRight' ? 1 : -1))
  }

  const join = () => {
    setLines(joinWithPrevious(lines, selected))
    setSelected(Math.max(0, selected - 1))
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6 pb-64">
      <h1 className="page-title">
        Diagram · {formatRef(passage)}{' '}
        <span className="text-base text-muted">{translationName(translation)}</span>
      </h1>
      <p className="mb-3 text-sm text-muted">
        Choose a phrase, then indent, split, join or label it. Arrow keys also indent.
      </p>
      <ol className="space-y-1" aria-label="Phrases">
        {lines.map((item, index) => (
          <li key={index} style={{ paddingLeft: `${item.indent * 6}%` }}>
            <button
              type="button"
              aria-pressed={index === selected}
              className={cx(
                'flex min-h-11 w-full items-baseline gap-2 rounded-lg border-l-4 px-3 py-1 text-left font-book',
                index === selected ? 'border-accent bg-sunken' : 'border-line',
              )}
              onClick={() => {
                setSelected(index)
                setSplitting(false)
              }}
              onKeyDown={onKey(index)}
            >
              {item.relation && (
                <span className="shrink-0 font-sans text-xs font-bold text-accent uppercase">
                  ↳ {item.relation}
                </span>
              )}
              <span>{item.text}</span>
              <span className="sr-only">, indent level {item.indent}</span>
            </button>
          </li>
        ))}
      </ol>

      <div
        role="toolbar"
        aria-label="Edit the selected phrase"
        className="fixed inset-x-2 bottom-[calc(var(--nav-height)+var(--player-height,0px)+0.5rem)] z-20 mx-auto max-w-2xl space-y-2 rounded-2xl border border-line bg-surface p-2 shadow-2xl docked:left-24"
      >
        {splitting && line ? (
          <div
            className="flex max-h-40 flex-wrap gap-1 overflow-y-auto"
            role="group"
            aria-label="Break the line before which word?"
          >
            {line.text.split(' ').map((word, index) => (
              <Button
                key={index}
                disabled={index === 0}
                onClick={() => {
                  setLines(splitLine(lines, selected, index))
                  setSplitting(false)
                }}
              >
                {word}
              </Button>
            ))}
          </div>
        ) : (
          <div className="flex flex-wrap justify-center gap-1">
            <Button onClick={() => setLines(indentLine(lines, selected, -1))}>Outdent</Button>
            <Button onClick={() => setLines(indentLine(lines, selected, 1))}>Indent</Button>
            <Button disabled={!line?.text.includes(' ')} onClick={() => setSplitting(true)}>
              Split
            </Button>
            <Button disabled={selected === 0} onClick={join}>
              Join up
            </Button>
            <label>
              <span className="sr-only">Relationship to what comes before</span>
              <select
                className="field"
                value={line?.relation ?? ''}
                onChange={(event) =>
                  setLines(
                    lines.map((item, index) =>
                      index === selected
                        ? {
                            ...item,
                            relation: (event.target.value || undefined) as DiagramLine['relation'],
                          }
                        : item,
                    ),
                  )
                }
              >
                <option value="">No label</option>
                {RELATIONS.map((relation) => (
                  <option key={relation}>{relation}</option>
                ))}
              </select>
            </label>
          </div>
        )}
        <div className="flex justify-center gap-1">
          <Button variant="solid" onClick={save}>
            Save diagram
          </Button>
          <Button onClick={() => (setLines(fresh), setSelected(0))}>Start over</Button>
          <ButtonLink variant="ghost" to="/diagram">
            My diagrams
          </ButtonLink>
        </div>
      </div>
    </div>
  )
}
