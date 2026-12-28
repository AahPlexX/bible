import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useLibrary, useRecords } from '../../state/library'
import type { RecordOf } from '../../state/records'
import { Button } from '../../ui/Button'
import { Empty } from '../../ui/controls'
import { LessonEditor } from './LessonEditor'

export function LessonsPage() {
  const [params, setParams] = useSearchParams()
  const lessons = useRecords('lesson').sort((a, b) => b.updatedAt - a.updatedAt)
  const lesson = lessons.find((item) => item.id === params.get('id'))
  if (lesson) return <LessonEditor key={lesson.id} lesson={lesson} />

  return (
    <div className="page space-y-4">
      <h1 className="page-title">Lessons</h1>
      <NewLesson onCreate={(id) => setParams({ id })} />
      {!lessons.length && <Empty>Gather passages, notes and questions into an outline.</Empty>}
      <List lessons={lessons} />
    </div>
  )
}

function NewLesson({ onCreate }: { onCreate: (id: string) => void }) {
  const [title, setTitle] = useState('')
  return (
    <form
      className="flex gap-2"
      onSubmit={(event) => {
        event.preventDefault()
        onCreate(useLibrary.getState().save({ kind: 'lesson', title: title.trim(), blocks: [] }))
      }}
    >
      <label className="flex-1">
        <span className="sr-only">Lesson title</span>
        <input
          className="field"
          placeholder="Title of a new lesson or study"
          value={title}
          maxLength={120}
          onChange={(event) => setTitle(event.target.value)}
        />
      </label>
      <Button type="submit" variant="solid" disabled={!title.trim()}>
        Create
      </Button>
    </form>
  )
}

function List({ lessons }: { lessons: RecordOf<'lesson'>[] }) {
  return (
    <ul className="space-y-2">
      {lessons.map((lesson) => (
        <li key={lesson.id}>
          <Link className="card block hover:bg-sunken" to={`/lessons?id=${lesson.id}`}>
            <span className="font-semibold">{lesson.title}</span>
            <span className="block text-sm text-muted">{lesson.blocks.length} items</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
