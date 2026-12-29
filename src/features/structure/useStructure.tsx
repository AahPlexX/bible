import { useMemo, type ReactNode } from 'react'
import type { Verse } from '../../bible/types'
import { STRUCTURES } from '../../content/structures'
import { updateSettings, useSettings } from '../../state/settings'
import { Button } from '../../ui/Button'
import { Peek } from '../../ui/controls'
import { cx } from '../../ui/cx'
import { NONE, type Decorate } from '../reader/decor'
import { findRefrains, parallelVerses } from './analyse'

const FRAMES = ['border-accent', 'border-muted', 'border-ink']

/** A label the visitor can open to read why a section is framed. */
function Note({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Peek
      label={title}
      trigger={
        <button
          type="button"
          className="mr-1 inline-block min-h-6 rounded-full border border-accent px-2 font-sans text-[0.65em] font-semibold text-accent select-none"
        >
          {title}
        </button>
      }
    >
      {children}
    </Peek>
  )
}

export function useStructureDecor(book: string, chapter: number, verses?: Verse[]): Decorate {
  const { structure } = useSettings()
  const refrains = useMemo(() => (verses ? findRefrains(verses) : []), [verses])
  if (!structure || !verses) return NONE

  const movements = STRUCTURES[`${book}.${chapter}`] ?? []
  const parallels = new Set(parallelVerses(verses))

  return (verse) => {
    const index = movements.findIndex((item) => verse >= item.from && verse <= item.to)
    const movement = movements[index]
    return {
      className: cx(
        movement && `border-l-2 pl-1 ${FRAMES[index % FRAMES.length]}`,
        parallels.has(verse) && 'bg-sunken/60',
      ),
      phrases: refrains.filter((item) => item.verses.includes(verse)).map((item) => item.phrase),
      before: (
        <>
          {movement?.from === verse && (
            <Note title={movement.label}>
              <p className="font-semibold">
                Verses {movement.from}
                {movement.to > movement.from && `–${movement.to}`}
              </p>
              <p>{movement.note}</p>
            </Note>
          )}
          {refrains
            .filter((refrain) => refrain.verses[0] === verse)
            .map((refrain) => (
              <Note key={refrain.phrase} title="Refrain">
                <p className="font-semibold">“{refrain.phrase}”</p>
                <p>
                  Repeated in verses {refrain.verses.join(', ')}. Repetition marks what the writer
                  wants you to carry away.
                </p>
              </Note>
            ))}
        </>
      ),
    }
  }
}

/** Says what the overlay found and turns it off in one tap. */
export function StructureNotice({
  book,
  chapter,
  verses,
}: {
  book: string
  chapter: number
  verses: Verse[]
}) {
  const { structure } = useSettings()
  const refrains = useMemo(() => findRefrains(verses).length, [verses])
  if (!structure) return null
  const movements = STRUCTURES[`${book}.${chapter}`]?.length ?? 0
  const parallels = parallelVerses(verses).length
  const found = [
    movements && `${movements} movements`,
    refrains && `${refrains} repeated ${refrains > 1 ? 'phrases' : 'phrase'}`,
    parallels && `${parallels} verses in parallel lines (shaded)`,
  ].filter(Boolean)

  return (
    <div className="no-print card mb-4 flex flex-wrap items-center justify-between gap-2 font-sans text-sm leading-normal">
      <p>
        Literary structure: {found.length ? found.join(', ') : 'no marked pattern in this chapter'}.
      </p>
      <Button onClick={() => updateSettings({ structure: false })}>Return to clean text</Button>
    </div>
  )
}
