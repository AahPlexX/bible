import { useState } from 'react'
import { ChevronLeft, ChevronRight, Columns2 } from 'lucide-react'
import { loadCrossReferences, loadEchoes, useResource } from '../../bible/data'
import { decodeRef, formatRef, readerPath, type Ref } from '../../bible/reference'
import { useUi } from '../../state/ui'
import { Button, ButtonLink, IconButton } from '../../ui/Button'
import { Empty, Status } from '../../ui/controls'
import { Excerpt } from './Excerpt'

/** Steps through the passages linked to one verse without leaving the page. */
export function References({ verse }: { verse: Ref }) {
  const { data, error, retry } = useResource(`xrefs:${verse.book}`, () =>
    loadCrossReferences(verse.book),
  )
  const [index, setIndex] = useState(0)
  if (!data) return <Status error={error} retry={retry} />

  const links = (data[`${verse.chapter}:${verse.verse}`] ?? []).flatMap(
    (link) => decodeRef(link) ?? [],
  )
  const link = links[index]
  const step = (delta: number) => setIndex((index + delta + links.length) % links.length)

  return (
    <div className="space-y-3">
      <CompareEcho verse={verse} />
      {!link ? (
        <Empty>No cross-references for {formatRef(verse)}.</Empty>
      ) : (
        <>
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
        </>
      )}
    </div>
  )
}

/** Offered when the verse quotes, echoes or is quoted by the other Testament. */
function CompareEcho({ verse }: { verse: Ref }) {
  const { data } = useResource(`echoes:${verse.book}`, () => loadEchoes(verse.book))
  const echoes = data?.[`${verse.chapter}:${verse.verse}`]
  if (!echoes) return null
  const kind = echoes.some(([, type]) => type === 'quote') ? 'quotation' : 'echo'

  return (
    <Button
      className="w-full"
      onClick={() => useUi.getState().openPanel({ type: 'echo', ref: verse })}
    >
      <Columns2 aria-hidden="true" className="size-4" /> Compare the {kind} side by side
    </Button>
  )
}
