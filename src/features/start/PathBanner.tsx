/** The signpost shown while following a pathway. */
import { ArrowRight } from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router'
import { getBook } from '../../bible/books'
import { decodeRef } from '../../bible/reference'
import { OVERVIEWS } from '../../content/overviews'
import { Button } from '../../ui/Button'
import { markStep, readPathParams, stepPath } from './progress'

export function PathBanner() {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const current = readPathParams(params)
  if (!current) return null
  const { pathway, step } = current
  const book = decodeRef(pathway.steps[step].ref)!.book
  // Introduce a book the first time the route reaches it.
  const unfamiliar = !pathway.steps.slice(0, step).some((item) => item.ref.startsWith(`${book}.`))
  const last = step === pathway.steps.length - 1

  const advance = () => {
    markStep(pathway.id, step)
    navigate(last ? '/start' : stepPath(pathway, step + 1))
  }

  return (
    <aside
      aria-label="Pathway"
      className="no-print card mx-auto mt-3 w-[min(42rem,calc(100%-1rem))] border-accent text-sm"
    >
      <p className="text-xs font-bold text-muted uppercase">
        {pathway.name} · step {step + 1} of {pathway.steps.length}
      </p>
      <p className="font-semibold">{pathway.steps[step].why}</p>
      {unfamiliar && (
        <p className="mt-1">
          <strong>About {getBook(book).name}:</strong> {OVERVIEWS[book].summary}{' '}
          <span className="text-muted">{OVERVIEWS[book].style}</span>
        </p>
      )}
      <div className="mt-2 flex flex-wrap gap-2">
        <Button variant="solid" onClick={advance}>
          {last ? 'Finish' : 'Done, next step'} <ArrowRight aria-hidden="true" className="size-4" />
        </Button>
        <Button variant="ghost" onClick={() => setParams({}, { replace: true })}>
          Explore on my own
        </Button>
      </div>
    </aside>
  )
}
