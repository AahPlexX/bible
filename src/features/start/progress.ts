/** Pathway steps are remembered the same way reading-plan days are. */
import { decodeRef, readerPath } from '../../bible/reference'
import { findPathway, type Pathway } from '../../content/pathways'
import { useLibrary } from '../../state/library'

export const pathId = (pathway: string) => `path:${pathway}`

export function markStep(pathway: string, step: number) {
  useLibrary.getState().save({
    id: `planDone:${pathId(pathway)}:${step}`,
    kind: 'planDone',
    planId: pathId(pathway),
    day: step,
  })
}

export const stepPath = (pathway: Pathway, step: number) =>
  `${readerPath(decodeRef(pathway.steps[step].ref)!)}?path=${pathway.id}&step=${step}`

export function readPathParams(params: URLSearchParams) {
  const pathway = findPathway(params.get('path') ?? '')
  const step = Number(params.get('step'))
  return pathway && pathway.steps[step] ? { pathway, step } : undefined
}
