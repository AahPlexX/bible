import { useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { loadBook, useResource } from '../../bible/data'
import { decodeRef, formatRef, isInRef, readerPath, type Ref } from '../../bible/reference'
import { TOPICS } from '../../content/topics'
import { useSettings } from '../../state/settings'
import { Button, ButtonLink } from '../../ui/Button'
import { Status } from '../../ui/controls'
import { cx } from '../../ui/cx'
import { Sheet } from '../../ui/Sheet'
import { Excerpt } from '../study/Excerpt'

export function TopicsPage() {
  const { topic: id } = useParams()
  const topic = TOPICS.find((item) => item.id === id)
  const [open, setOpen] = useState<Ref>()

  if (!topic)
    return (
      <div className="page">
        <h1 className="page-title">Topics</h1>
        <ul className="grid gap-3 sm:grid-cols-2">
          {TOPICS.map((item) => (
            <li key={item.id}>
              <Link className="card block h-full hover:bg-sunken" to={`/topics/${item.id}`}>
                <span className="font-book text-lg font-semibold">{item.name}</span>
                <span className="mt-1 block text-sm text-muted">
                  {item.subtopics.map((subtopic) => subtopic.name).join(' · ')}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    )

  return (
    <div className="page">
      <ButtonLink variant="ghost" to="/topics">
        <ArrowLeft aria-hidden="true" className="size-4" /> All topics
      </ButtonLink>
      <h1 className="page-title mt-2">{topic.name}</h1>
      <nav aria-label="Subtopics" className="mb-4 flex flex-wrap gap-2">
        {topic.subtopics.map((subtopic) => (
          <Button
            key={subtopic.name}
            onClick={() => document.getElementById(subtopic.name)?.scrollIntoView()}
          >
            {subtopic.name}
          </Button>
        ))}
      </nav>
      {topic.subtopics.map((subtopic) => (
        <section key={subtopic.name} id={subtopic.name} className="mb-8 scroll-mt-4">
          <h2 className="mb-3 text-lg font-semibold">{subtopic.name}</h2>
          <ul className="space-y-3">
            {subtopic.refs.map((encoded) => {
              const ref = decodeRef(encoded)!
              return (
                <li key={encoded} className="card">
                  <h3 className="font-semibold">{formatRef(ref)}</h3>
                  <div className="my-2 font-book leading-relaxed">
                    <Excerpt passage={ref} />
                  </div>
                  <Button
                    onClick={() => setOpen(ref)}
                    aria-label={`Read in context: ${formatRef(ref)}`}
                  >
                    Read in context
                  </Button>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
      {open && <ContextSheet passage={open} onClose={() => setOpen(undefined)} />}
    </div>
  )
}

/** The whole chapter over the topic list, so closing returns to the same spot. */
function ContextSheet({ passage, onClose }: { passage: Ref; onClose: () => void }) {
  const { translation } = useSettings()
  const { data, error, retry } = useResource(`${translation}:${passage.book}`, () =>
    loadBook(translation, passage.book),
  )

  return (
    <Sheet title={formatRef({ book: passage.book, chapter: passage.chapter })} onClose={onClose}>
      {!data ? (
        <Status error={error} retry={retry} />
      ) : (
        <div className="space-y-2 font-book leading-relaxed">
          {data[passage.chapter - 1].map((verse, index) => (
            <p
              key={index}
              ref={
                passage.verse === index + 1
                  ? (node) => node?.scrollIntoView({ block: 'center' })
                  : undefined
              }
              className={cx('rounded px-1', isInRef(passage, index + 1) && 'bg-hl-yellow')}
            >
              <sup className="mr-1 text-muted">{index + 1}</sup>
              {verse.t}
            </p>
          ))}
        </div>
      )}
      <ButtonLink variant="solid" className="mt-4 w-full" to={readerPath(passage)}>
        Open in reader
      </ButtonLink>
    </Sheet>
  )
}
