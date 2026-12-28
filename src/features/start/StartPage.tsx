import { Check } from 'lucide-react'
import { Link } from 'react-router'
import { decodeRef, formatRef } from '../../bible/reference'
import { PATHWAYS } from '../../content/pathways'
import { useRecords } from '../../state/library'
import { ButtonLink } from '../../ui/Button'
import { pathId, stepPath } from './progress'

export function StartPage() {
  const done = useRecords('planDone')

  return (
    <div className="page space-y-4">
      <h1 className="page-title">Start here</h1>
      <p className="text-muted">
        Not sure where to begin? Pick the line that sounds most like you. You can leave a path at
        any time, and whatever you have read stays marked.
      </p>
      {PATHWAYS.map((pathway) => {
        const finished = new Set(
          done.filter((item) => item.planId === pathId(pathway.id)).map((item) => item.day),
        )
        const next = pathway.steps.findIndex((_, step) => !finished.has(step))
        return (
          <section key={pathway.id} className="card" aria-label={pathway.name}>
            <h2 className="text-lg font-semibold">{pathway.name}</h2>
            <p className="text-sm text-muted">{pathway.forWhom}</p>
            <p className="my-2">{pathway.overview}</p>
            <details className="mb-3">
              <summary className="min-h-9 text-sm font-medium">
                {pathway.steps.length} steps{finished.size > 0 && `, ${finished.size} read`}
              </summary>
              <ol>
                {pathway.steps.map((step, index) => (
                  <li key={step.ref}>
                    <Link
                      className="flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm hover:bg-sunken"
                      to={stepPath(pathway, index)}
                    >
                      <span className="w-4">
                        {finished.has(index) && (
                          <Check role="img" aria-label="Read" className="size-4 text-accent" />
                        )}
                      </span>
                      <span className="w-24 shrink-0 font-semibold">
                        {formatRef(decodeRef(step.ref)!)}
                      </span>
                      <span>{step.why}</span>
                    </Link>
                  </li>
                ))}
              </ol>
            </details>
            <ButtonLink variant="solid" to={stepPath(pathway, next === -1 ? 0 : next)}>
              {next === -1 ? 'Walk it again' : finished.size ? 'Continue' : 'Begin'}
            </ButtonLink>
          </section>
        )
      })}
    </div>
  )
}
