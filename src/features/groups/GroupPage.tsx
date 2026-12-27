import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { decodeRef, formatRef, readerPath } from '../../bible/reference'
import { findPlan } from '../../content/plans'
import { newId, useLibrary, useRecords } from '../../state/library'
import type { RecordOf } from '../../state/records'
import { useSettings } from '../../state/settings'
import { useUi } from '../../state/ui'
import { Button, ButtonLink } from '../../ui/Button'
import { Empty } from '../../ui/controls'
import { downloadRecords, importFile } from '../sync/backup'
import { groupChannel } from '../sync/channel'
import { connect, useConnections } from '../sync/peer'
import { dateOfReading, toIsoDate } from '../plans/schedule'
import { DisplayNameField } from './GroupsPage'
import { encodeInvite } from './invite'

export function GroupPage() {
  const { id = '' } = useParams()
  const group = useRecords('group').find((item) => item.id === id)
  if (!group || !findPlan(group.planId))
    return (
      <div className="page">
        <Empty>You are not in this group.</Empty>
        <ButtonLink className="mt-4" to="/groups">
          Go to groups
        </ButtonLink>
      </div>
    )
  return <Group key={group.id} group={group} />
}

/** Today's position in a shared schedule that runs every day. */
function todaysDay(start: string, length: number): number {
  const today = toIsoDate(new Date())
  let day = 0
  while (day < length - 1 && dateOfReading(start, 7, day) < today) day++
  return day
}

function Group({ group }: { group: RecordOf<'group'> }) {
  const plan = findPlan(group.planId)!
  const { displayName } = useSettings()
  const [day, setDay] = useState(() => todaysDay(group.startDate, plan.days.length))
  const comments = useRecords('comment')
    .filter((item) => item.groupId === group.id && item.day === day)
    .sort((a, b) => a.updatedAt - b.updatedAt)
  const progress = useRecords('groupProgress').filter((item) => item.groupId === group.id)
  const online = useConnections((state) => state.peers[group.id])
  const navigate = useNavigate()
  const notify = useUi((state) => state.notify)

  useEffect(() => {
    void connect(group.id, group.secret, groupChannel(group.id))
  }, [group.id, group.secret])

  const members = [...new Set(progress.map((item) => item.author))].sort()
  const mine = `groupProgress:${group.id}:${displayName}:${day}`
  const finished = progress.some((item) => item.id === mine)

  const invite = async () => {
    const link = `${location.origin}${location.pathname}#/join?g=${encodeInvite(group)}`
    try {
      await navigator.clipboard.writeText(link)
      notify('Invite link copied. Send it only to people you want in the group.')
    } catch {
      window.prompt('Copy this invite link', link)
    }
  }

  const toggleDone = () => {
    const { save, remove } = useLibrary.getState()
    if (finished) return remove(mine)
    save({ id: mine, kind: 'groupProgress', groupId: group.id, author: displayName, day })
  }

  const leave = () => {
    if (!window.confirm(`Leave “${group.name}”?`)) return
    useLibrary.getState().remove(group.id)
    navigate('/groups')
  }

  const exportUpdates = () =>
    downloadRecords(
      Object.values(useLibrary.getState().records).filter(groupChannel(group.id).outgoing),
      'group-updates.json',
    )

  const importUpdates = async (file?: File) => {
    if (file) notify(`Merged ${await importFile(file, groupChannel(group.id))} items`)
  }

  return (
    <div className="page space-y-4">
      <h1 className="page-title">{group.name}</h1>
      <p role="status" className="text-sm text-muted">
        {plan.name} ·{' '}
        {online
          ? `${online} member${online > 1 ? 's' : ''} online now`
          : 'No one else online right now'}
      </p>
      <Button onClick={invite}>Copy invite link</Button>
      {!displayName.trim() && <DisplayNameField />}

      <section className="card space-y-3" aria-label={`Reading ${day + 1}`}>
        <div className="flex items-center justify-between">
          <Button variant="ghost" disabled={day === 0} onClick={() => setDay(day - 1)}>
            Previous
          </Button>
          <h2 className="font-semibold">
            Reading {day + 1} of {plan.days.length}
          </h2>
          <Button
            variant="ghost"
            disabled={day === plan.days.length - 1}
            onClick={() => setDay(day + 1)}
          >
            Next
          </Button>
        </div>
        <ul className="flex flex-wrap gap-2">
          {plan.days[day].map((encoded) => (
            <li key={encoded}>
              <Link
                className="block rounded-lg border border-line bg-sunken px-3 py-2"
                to={readerPath(decodeRef(encoded)!)}
              >
                {formatRef(decodeRef(encoded)!)}
              </Link>
            </li>
          ))}
        </ul>
        <Button
          variant="solid"
          aria-pressed={finished}
          disabled={!displayName.trim()}
          onClick={toggleDone}
        >
          {finished ? 'You have read this' : 'I’ve read this'}
        </Button>
        {members.length > 0 && (
          <ul className="text-sm text-muted" aria-label="Group progress">
            {members.map((member) => (
              <li key={member}>
                {member}: {progress.filter((item) => item.author === member).length} read
                {progress.some((item) => item.author === member && item.day === day) &&
                  ', including this one'}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-label="Conversation" className="space-y-3">
        <h2 className="text-lg font-semibold">Conversation</h2>
        {comments
          .filter((item) => !item.parentId)
          .map((comment) => (
            <div key={comment.id} className="card space-y-2">
              <Comment comment={comment} />
              <div className="ml-3 space-y-2 border-l-2 border-line pl-3">
                {comments
                  .filter((item) => item.parentId === comment.id)
                  .map((reply) => (
                    <Comment key={reply.id} comment={reply} />
                  ))}
                <CommentForm group={group} day={day} parentId={comment.id} label="Reply" />
              </div>
            </div>
          ))}
        <CommentForm group={group} day={day} label="Share a thought on this reading" />
      </section>

      <div className="flex flex-wrap gap-2 border-t border-line pt-4">
        <Button onClick={exportUpdates}>Export updates</Button>
        <label className="inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-line bg-surface px-3 text-sm font-medium has-focus-visible:outline-2 has-focus-visible:outline-accent">
          Import updates
          <input
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={(event) => void importUpdates(event.target.files?.[0])}
          />
        </label>
        <Button variant="ghost" onClick={leave}>
          Leave group
        </Button>
      </div>
      <p className="text-sm text-muted">
        Members receive each other’s posts when they are online at the same time. Otherwise, send
        the exported file.
      </p>
    </div>
  )
}

function Comment({ comment }: { comment: RecordOf<'comment'> }) {
  return (
    <article>
      <p className="text-sm font-semibold">
        {comment.author}{' '}
        <span className="font-normal text-muted">
          {new Date(comment.updatedAt).toLocaleDateString()}
        </span>
      </p>
      <p className="wrap-break-word whitespace-pre-wrap">{comment.text}</p>
    </article>
  )
}

function CommentForm(props: {
  group: RecordOf<'group'>
  day: number
  parentId?: string
  label: string
}) {
  const { displayName } = useSettings()
  const [text, setText] = useState('')

  const post = () => {
    useLibrary.getState().save({
      id: `comment:${newId()}`,
      kind: 'comment',
      groupId: props.group.id,
      day: props.day,
      author: displayName,
      text: text.trim(),
      parentId: props.parentId,
    })
    setText('')
  }

  return (
    <form className="flex items-end gap-2" onSubmit={(event) => (event.preventDefault(), post())}>
      <label className="flex-1">
        <span className="sr-only">{props.label}</span>
        <textarea
          className="field"
          rows={props.parentId ? 1 : 3}
          placeholder={props.label}
          value={text}
          maxLength={4000}
          onChange={(event) => setText(event.target.value)}
        />
      </label>
      <Button type="submit" disabled={!text.trim() || !displayName.trim()}>
        {props.parentId ? 'Reply' : 'Post'}
      </Button>
    </form>
  )
}
