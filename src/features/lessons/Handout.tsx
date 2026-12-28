import { useState } from 'react'
import { Printer, Share2 } from 'lucide-react'
import { translationName, useResource } from '../../bible/data'
import { loadPassage, plainText } from '../../bible/passage'
import { decodeRef, formatRef } from '../../bible/reference'
import type { RecordOf } from '../../state/records'
import { useSettings } from '../../state/settings'
import { useUi } from '../../state/ui'
import { Button } from '../../ui/Button'
import { Choices, Status } from '../../ui/controls'
import { PagedPreview, PAPERS, type Paper } from '../print/PagedPreview'

/** A tidy, printable version of a lesson. */
export function Handout({ lesson }: { lesson: RecordOf<'lesson'> }) {
  const { translation } = useSettings()
  const [paper, setPaper] = useState<Paper>('a4')
  const passages = useResource(`${translation}:${lesson.id}:${lesson.updatedAt}`, () =>
    Promise.all(
      lesson.blocks.map(async (block) => {
        const ref = decodeRef(block.ref ?? '')
        if (!ref) return ''
        return `${formatRef(ref)} — ${plainText(await loadPassage(translation, ref))}`
      }),
    ),
  )
  if (!passages.data) return <Status error={passages.error} />

  const asText = [
    lesson.title,
    ...lesson.blocks.map((block, index) =>
      [passages.data![index], block.text].filter(Boolean).join('\n'),
    ),
    translationName(translation),
  ].join('\n\n')

  const share = async () => {
    if (navigator.share) {
      await navigator.share({ title: lesson.title, text: asText }).catch(() => undefined)
      return
    }
    await navigator.clipboard.writeText(asText)
    useUi.getState().notify('Handout copied')
  }

  const blocks = [
    {
      key: 'title',
      content: <h2 className="pb-3 text-2xl font-semibold">{lesson.title}</h2>,
    },
    ...lesson.blocks.map((block, index) => ({
      key: block.id,
      content:
        block.type === 'heading' ? (
          <h3 className="pt-3 pb-1 text-lg font-semibold">{block.text}</h3>
        ) : (
          <div className="pb-2 whitespace-pre-wrap">
            {passages.data![index] && <p>{passages.data![index]}</p>}
            <p className={block.type === 'question' ? 'font-sans font-semibold' : 'font-sans'}>
              {block.type === 'point' && '• '}
              {block.text}
            </p>
            {block.type === 'question' && <div className="h-10 border-b border-neutral-400" />}
          </div>
        ),
    })),
    {
      key: 'translation',
      content: <p className="pt-4 font-sans text-xs">{translationName(translation)}</p>,
    },
  ]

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
