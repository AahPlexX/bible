import { useState } from 'react'
import { Printer, Share2 } from 'lucide-react'
import { translationName, useResource } from '../../bible/data'
import { loadPassage, plainText, type PassageVerse } from '../../bible/passage'
import { decodeRef, formatRef, type Ref } from '../../bible/reference'
import type { LessonBlock, RecordOf } from '../../state/records'
import { useSettings } from '../../state/settings'
import { useUi } from '../../state/ui'
import { Button } from '../../ui/Button'
import { Choices, Status } from '../../ui/controls'
import { cx } from '../../ui/cx'
import { PagedPreview, PAPERS, type Paper, type PrintBlock } from '../print/PagedPreview'
import { chunkText, groupVerses } from '../print/paginate'

/** A tidy, printable version of a lesson. */
export function Handout({ lesson }: { lesson: RecordOf<'lesson'> }) {
  const { translation } = useSettings()
  const [paper, setPaper] = useState<Paper>('a4')
  const passages = useResource(`${translation}:${lesson.id}:${lesson.updatedAt}`, () =>
    Promise.all(
      lesson.blocks.map(async (block) => {
        const ref = decodeRef(block.ref ?? '')
        return ref ? { ref, verses: await loadPassage(translation, ref) } : undefined
      }),
    ),
  )
  if (!passages.data) return <Status error={passages.error} retry={passages.retry} />

  const share = async () => {
    const asText = [
      lesson.title,
      ...lesson.blocks.map((block, index) => {
        const passage = passages.data![index]
        const quoted = passage && `${formatRef(passage.ref)} — ${plainText(passage.verses)}`
        return [quoted, block.text].filter(Boolean).join('\n')
      }),
      translationName(translation),
    ].join('\n\n')
    if (navigator.share) {
      await navigator.share({ title: lesson.title, text: asText }).catch(() => undefined)
      return
    }
    try {
      await navigator.clipboard.writeText(asText)
      useUi.getState().notify('Handout copied')
    } catch {
      useUi.getState().notify('Copying failed. Try Print or save as PDF instead.')
    }
  }

  const blocks: PrintBlock[] = [
    {
      key: 'title',
      content: <h2 className="pb-3 text-2xl font-semibold">{lesson.title}</h2>,
      keepWithNext: true,
    },
    ...lesson.blocks.flatMap((block, index) => handoutBlocks(block, passages.data![index])),
  ]
  // The translation name never ends up alone on a last sheet.
  blocks[blocks.length - 1].keepWithNext = true
  blocks.push({
    key: 'translation',
    content: <p className="pt-4 font-sans text-xs">{translationName(translation)}</p>,
  })

  return (
    <>
      <div className="no-print flex flex-wrap items-end gap-2">
        <Choices
          label="Paper"
          value={paper}
          onChange={setPaper}
          options={(Object.keys(PAPERS) as Paper[]).map((id) => ({
            value: id,
            label: PAPERS[id].label,
          }))}
        />
        <Button variant="solid" onClick={() => window.print()}>
          <Printer aria-hidden="true" className="size-4" /> Print or save as PDF
        </Button>
        <Button onClick={share}>
          <Share2 aria-hidden="true" className="size-4" /> Share text
        </Button>
      </div>
      <PagedPreview blocks={blocks} paper={paper} />
    </>
  )
}

interface Passage {
  ref: Ref
  verses: PassageVerse[]
}

/** One lesson item as printable blocks: the passage first, then what was written about it. */
function handoutBlocks(block: LessonBlock, passage?: Passage): PrintBlock[] {
  if (block.type === 'heading')
    return [
      {
        key: block.id,
        content: <h3 className="pt-3 pb-1 text-lg font-semibold">{block.text}</h3>,
        keepWithNext: true,
      },
    ]

  const quoted = passage
    ? groupVerses(passage.verses).map((group, index) => ({
        key: `${block.id}:verses:${index}`,
        content: (
          <p className="pb-1">
            {index === 0 && `${formatRef(passage.ref)} — `}
            {plainText(group)}
          </p>
        ),
      }))
    : []
  const written = (block.text ? chunkText(block.text) : []).map((piece, index) => ({
    key: `${block.id}:text:${index}`,
    content: (
      <p
        className={cx(
          'font-sans whitespace-pre-wrap',
          block.type === 'question' && 'font-semibold',
        )}
      >
        {block.type === 'point' && index === 0 && '• '}
        {piece || '\u00a0'}
      </p>
    ),
  }))
  const space = {
    key: `${block.id}:space`,
    content:
      block.type === 'question' ? (
        <div className="mb-2 h-10 border-b border-neutral-400" />
      ) : (
        <div className="h-2" />
      ),
  }
  return [...quoted, ...written, space]
}
