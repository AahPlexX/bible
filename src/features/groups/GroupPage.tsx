import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { decodeRef, formatRef, readerPath } from '../../bible/reference'
import { findPlan } from '../../content/plans'
import { newId, useLibrary, useRecords } from '../../state/library'
import type { RecordOf } from '../../state/records'
import { useSettings } from '../../state/settings'
import { useUi } from '../../state/ui'
import { Button, ButtonLink } from '../../ui/Button'
import { Empty, Toggle } from '../../ui/controls'
import { useLive } from '../live/session'
import { dateOfReading, toIsoDate } from '../plans/schedule'
import { downloadRecords, importFile } from '../sync/backup'
import { groupChannel } from '../sync/channel'
import { deriveCode } from '../sync/pairing'
import { connect, disconnect, useConnections } from '../sync/peer'
import { deviceId } from '../sync/position'
import { DisplayNameField } from './DisplayNameField'
import { encodeInvite } from './invite'
import { QuestionThread } from './Questions'

export function GroupPage() {
  const { id = '' } = useParams()
  const group = useRecords('group').find((item) => item.id === id)
  if (!group || !findPlan(group.planId))
    return (
      <div className="page">
        <h1 className="page-title">Reading group</h1>
        <Empty>You are not in this group.</Empty>
        <ButtonLink className="mt-4" to="/groups">
          Go to groups
        </ButtonLink>
      </div>
    )
  return <Group key={group.id} group={group} />
}

/** The group's channel, holding checkmarks back while this member reads quietly. */
function channelFor(groupId: string) {
  return groupChannel(groupId, (record) => {
    const group = useLibrary.getState().records[groupId]
    return group?.kind === 'group' && Boolean(group.quiet) && record.kind === 'groupProgress'
  })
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
  const [day, setDay] = useState(() => todaysDay(group.startDate, plan.days.length))
  const online = useConnections((state) => state.peers[group.id])
  const failed = useConnections((state) => state.failed[group.id])
  const { displayName } = useSettings()

  useEffect(() => {
    void connect(group.id, group.secret, channelFor(group.id))
    return () => disconnect(group.id)
  }, [group.id, group.secret])

  return (
    <div className="page space-y-4">
      <h1 className="page-title">{group.name}</h1>
      <p role="status" className="text-sm text-muted">
        {plan.name} ·{' '}
        {failed
          ? 'Could not connect to this group. Reload the page to try again.'
          : online
            ? `${online} member${online > 1 ? 's' : ''} online now`
            : 'No one else online right now'}
      </p>
      <GroupActions group={group} firstReading={plan.days[day][0]} />
      {!displayName.trim() && <DisplayNameField />}
      <DayReading group={group} days={plan.days} day={day} onDay={setDay} />
      <VerseQuestions groupId={group.id} />
      <SharedItems groupId={group.id} />
      <Conversation group={group} day={day} />
      <FileExchange group={group} />
    </div>
  )
}

function GroupActions({ group, firstReading }: { group: RecordOf<'group'>; firstReading: string }) {
  const navigate = useNavigate()
  const notify = useUi((state) => state.notify)

  const invite = async () => {
    const link = `${location.origin}${location.pathname}#/join?g=${encodeInvite(group)}`
    try {
      await navigator.clipboard.writeText(link)
      notify('Invite link copied. Send it only to people you want in the group.')
    } catch {
      window.prompt('Copy this invite link', link)
    }
  }

  const readLive = async (hosting: boolean) => {
    useLive.getState().join(await deriveCode(`live:${group.secret}`), hosting)
    navigate(readerPath(decodeRef(firstReading)!))
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button onClick={invite}>Copy invite link</Button>
      <Button onClick={() => void readLive(true)}>Lead a live reading</Button>
      <Button onClick={() => void readLive(false)}>Join the live reading</Button>
    </div>
  )
}

function DayReading({
  group,
  days,
  day,
  onDay,
}: {
  group: RecordOf<'group'>
  days: string[][]
  day: number
  onDay: (day: number) => void
}) {
  const { displayName } = useSettings()
  const progress = useRecords('groupProgress').filter((item) => item.groupId === group.id)
  const members = [...new Set(progress.map((item) => item.author))].sort()
  // Keyed by device as well as name, so two members with the same name keep separate checkmarks.
  const mine = `groupProgress:${group.id}:${deviceId()}:${day}`
  const finished = progress.some((item) => item.id === mine)

  const shareCheckmarks = (share: boolean) => {
    // Saving them again is what sends them to members who are connected.
    const own = share ? progress.filter((item) => item.author === displayName) : []
    useLibrary.getState().saveAll([{ ...group, quiet: !share }, ...own])
  }

  const toggleDone = () => {
    const { save, remove } = useLibrary.getState()
    if (finished) return remove(mine)
    save({ id: mine, kind: 'groupProgress', groupId: group.id, author: displayName, day })
  }

  return (
    <section className="card space-y-3" aria-label={`Reading ${day + 1}`}>
      <div className="flex items-center justify-between">
        <Button variant="ghost" disabled={day === 0} onClick={() => onDay(day - 1)}>
          Previous
        </Button>
        <h2 className="font-semibold">
          Reading {day + 1} of {days.length}
        </h2>
        <Button variant="ghost" disabled={day === days.length - 1} onClick={() => onDay(day + 1)}>
          Next
        </Button>
      </div>
      <ul className="flex flex-wrap gap-2">
        {days[day].map((encoded) => (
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
      <Toggle
        label="Show my checkmarks to the group"
        checked={!group.quiet}
        onChange={shareCheckmarks}
      />
      <p className="text-sm text-muted">
        When this is off you read quietly. Checkmarks already sent stay with members.
      </p>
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
  )
}

function VerseQuestions({ groupId }: { groupId: string }) {
  // A question whose verse this app cannot read is left out rather than crashing the page.
  const questions = useRecords('question').filter(
    (item) => item.groupId === groupId && decodeRef(item.ref),
  )
  if (!questions.length) return null
  return (
    <section aria-label="Verse questions" className="space-y-3">
      <h2 className="text-lg font-semibold">Verse questions</h2>
      {questions.map((question) => (
        <QuestionThread key={question.id} question={question} />
      ))}
    </section>
  )
}

function SharedItems({ groupId }: { groupId: string }) {
  const shared = useRecords('shared').filter((item) => item.groupId === groupId)
  if (!shared.length) return null
  return (
    <section aria-label="Shared by members" className="space-y-3">
      <h2 className="text-lg font-semibold">Shared by members</h2>
      {shared.map((item) => {
        const ref = decodeRef(item.ref)
        return (
          <article key={item.id} className="card">
            <p className="text-sm font-semibold">
              {item.author}
              {ref && (
                <Link className="ml-2 text-accent underline" to={readerPath(ref)}>
                  {formatRef(ref)}
                </Link>
              )}
            </p>
            <p className="wrap-break-word whitespace-pre-wrap">{item.text}</p>
          </article>
        )
      })}
    </section>
  )
}

function Conversation({ group, day }: { group: RecordOf<'group'>; day: number }) {
  const comments = useRecords('comment')
    .filter((item) => item.groupId === group.id && item.day === day)
    .sort((a, b) => a.updatedAt - b.updatedAt)

  return (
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
  )
}

/** For members who are never online at the same time. */
function FileExchange({ group }: { group: RecordOf<'group'> }) {
  const navigate = useNavigate()
  const channel = channelFor(group.id)

  const exportUpdates = () =>
    downloadRecords(
      Object.values(useLibrary.getState().records).filter(channel.outgoing),
      'group-updates.json',
    )

  const importUpdates = async (file?: File) => {
    if (file) await importFile(file, channel)
  }

  const leave = () => {
    if (!window.confirm(`Leave “${group.name}”?`)) return
    // Leaving stops the connection, so this device no longer receives or sends group posts.
    disconnect(group.id)
    useLibrary.getState().remove(group.id)
    navigate('/groups')
  }

  return (
    <>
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
    </>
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
