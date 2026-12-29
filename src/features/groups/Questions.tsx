/** Questions pinned to a verse, answered from clearly labelled points of view. */
import { useState } from 'react'
import { decodeRef, encodeRef, formatRef, type Ref } from '../../bible/reference'
import { newId, useLibrary, useRecords } from '../../state/library'
import type { RecordOf } from '../../state/records'
import { useSettings } from '../../state/settings'
import { useUi } from '../../state/ui'
import { Button, ButtonLink } from '../../ui/Button'
import { Empty } from '../../ui/controls'
import { DisplayNameField } from './DisplayNameField'

const VIEWPOINTS = ['My reading', 'Historical background', 'Another view', 'From experience']

export function QuestionThread({ question }: { question: RecordOf<'question'> }) {
  const answers = useRecords('answer')
    .filter((answer) => answer.questionId === question.id)
    .sort((a, b) => a.updatedAt - b.updatedAt)
  const viewpoints = [...new Set(answers.map((answer) => answer.viewpoint))]
  const ref = decodeRef(question.ref)
  // A question from a member that names a verse this app cannot read is not shown.
  if (!ref) return null

  const keep = (answer: RecordOf<'answer'>) => {
    useLibrary.getState().save({
      kind: 'note',
      book: ref.book,
      chapter: ref.chapter,
      from: ref.verse ?? 1,
      to: ref.end ?? ref.verse ?? 1,
      text: `${question.text}\n\n${answer.viewpoint} (${answer.author}): ${answer.text}`,
      history: [],
    })
    useUi.getState().notify('Saved to your private notes')
  }

  return (
    <article className="card space-y-3">
      <p className="text-sm text-muted">
        {question.author} asked about {formatRef(ref)}
      </p>
      <p className="font-semibold wrap-break-word">{question.text}</p>
      {viewpoints.map((viewpoint) => (
        <section key={viewpoint} aria-label={viewpoint}>
          <h3 className="text-xs font-bold text-muted uppercase">{viewpoint}</h3>
          {answers
            .filter((answer) => answer.viewpoint === viewpoint)
            .map((answer) => (
              <div key={answer.id} className="my-1 border-l-2 border-line pl-3">
                <p className="wrap-break-word whitespace-pre-wrap">{answer.text}</p>
                <p className="flex items-center gap-2 text-sm text-muted">
                  {answer.author}
                  <Button variant="ghost" onClick={() => keep(answer)}>
                    Save to my notes
                  </Button>
                </p>
              </div>
            ))}
        </section>
      ))}
      <AnswerForm question={question} />
    </article>
  )
}

function AnswerForm({ question }: { question: RecordOf<'question'> }) {
  const { displayName } = useSettings()
  const [text, setText] = useState('')
  const [viewpoint, setViewpoint] = useState(VIEWPOINTS[0])

  const post = () => {
    useLibrary.getState().save({
      id: `answer:${newId()}`,
      kind: 'answer',
      groupId: question.groupId,
      questionId: question.id,
      author: displayName,
      viewpoint,
      text: text.trim(),
    })
    setText('')
  }

  return (
    <form className="space-y-2" onSubmit={(event) => (event.preventDefault(), post())}>
      <label className="block">
        <span className="sr-only">Your answer</span>
        <textarea
          className="field"
          rows={2}
          placeholder="Offer an answer"
          value={text}
          maxLength={4000}
          onChange={(event) => setText(event.target.value)}
        />
      </label>
      <div className="flex gap-2">
        <label className="flex-1">
          <span className="sr-only">Viewpoint</span>
          <select
            className="field"
            value={viewpoint}
            onChange={(event) => setViewpoint(event.target.value)}
          >
            {VIEWPOINTS.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </label>
        <Button type="submit" disabled={!text.trim() || !displayName.trim()}>
          Answer
        </Button>
      </div>
    </form>
  )
}

export function AskPanel({ verse }: { verse: Ref }) {
  const groups = useRecords('group')
  const encoded = encodeRef({ book: verse.book, chapter: verse.chapter, verse: verse.verse })
  const questions = useRecords('question').filter((question) => question.ref === encoded)
  const { displayName } = useSettings()
  const [groupId, setGroupId] = useState('')
  const [text, setText] = useState('')
  const group = groupId || groups[0]?.id

  if (!groups.length)
    return (
      <Empty>
        Questions live inside a reading group.
        <ButtonLink className="mt-3" to="/groups">
          Start or join a group
        </ButtonLink>
      </Empty>
    )

  const ask = () => {
    useLibrary.getState().save({
      id: `question:${newId()}`,
      kind: 'question',
      groupId: group,
      ref: encoded,
      author: displayName,
      text: text.trim(),
    })
    setText('')
  }

  return (
    <div className="space-y-4">
      {questions.map((question) => (
        <QuestionThread key={question.id} question={question} />
      ))}
      <form className="space-y-2" onSubmit={(event) => (event.preventDefault(), ask())}>
        {!displayName.trim() && <DisplayNameField />}
        <label className="block">
          <span className="text-sm text-muted">Ask about {formatRef(verse)}</span>
          <textarea
            className="field"
            rows={3}
            value={text}
            maxLength={4000}
            onChange={(event) => setText(event.target.value)}
          />
        </label>
        <label className="block">
          <span className="text-sm text-muted">In group</span>
          <select
            className="field"
            value={group}
            onChange={(event) => setGroupId(event.target.value)}
          >
            {groups.map((option) => (
              <option key={option.id} value={option.id}>
                {option.name}
              </option>
            ))}
          </select>
        </label>
        <Button type="submit" variant="solid" disabled={!text.trim() || !displayName.trim()}>
          Ask the group
        </Button>
      </form>
    </div>
  )
}
