import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { loadCrossReferences, useResource } from '../../bible/data'
import { decodeRef, formatRef, readerPath, type Ref } from '../../bible/reference'
import { ButtonLink, IconButton } from '../../ui/Button'
import { Empty, Status } from '../../ui/controls'
import { Excerpt } from './Excerpt'

/** Steps through the passages linked to one verse without leaving the page. */
export function References({ verse }: { verse: Ref }) {
  const { data, error } = useResource(`xrefs:${verse.book}`, () => loadCrossReferences(verse.book))
  const [index, setIndex] = useState(0)
  if (!data) return <Status error={error} />

  const links = (data[`${verse.chapter}:${verse.verse}`] ?? []).flatMap(
    (link) => decodeRef(link) ?? [],
  )
  const link = links[index]
  if (!link) return <Empty>No cross-references for {formatRef(verse)}.</Empty>

  const step = (delta: number) => setIndex((index + delta + links.length) % links.length)

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <IconButton label="Previous reference" onClick={() => step(-1)}>
          <ChevronLeft aria-hidden="true" className="size-5" />
        </IconButton>
        <p className="text-center" aria-live="polite">
          <strong className="block">{formatRef(link)}</strong>
          <span className="text-xs text-muted">
            {index + 1} of {links.length}
          </span>
        </p>
        <IconButton label="Next reference" onClick={() => step(1)}>
          <ChevronRight aria-hidden="true" className="size-5" />
        </IconButton>
      </div>
      <blockquote className="font-book leading-relaxed">
        <Excerpt passage={link} />
      </blockquote>
      <ButtonLink to={readerPath(link)} className="w-full">
        Open in reader
      </ButtonLink>
    </div>
  )
}
