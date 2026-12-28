/** Preview a shared pack before adding it. */
import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { useResource } from '../../bible/data'
import { decodeRef, formatRef, readerPath } from '../../bible/reference'
import { Button, ButtonLink } from '../../ui/Button'
import { Empty, Status, Toggle } from '../../ui/controls'
import { Excerpt } from '../study/Excerpt'
import { decodeBundle } from './bundle'
import { importBundle } from './fromRecords'

export function BundlePage() {
  const [params] = useSearchParams()
  const data = params.get('d') ?? ''
  const bundle = useResource(`bundle:${data}`, async () => (await decodeBundle(data)) ?? null)
  const [asPlan, setAsPlan] = useState(false)
  const navigate = useNavigate()

  if (bundle.data === undefined)
    return (
      <div className="page">
        <Status />
      </div>
    )
  if (bundle.data === null)
    return (
      <div className="page space-y-4">
        <h1 className="page-title">Shared study</h1>
        <Empty>This link is incomplete or damaged. Ask for a new one.</Empty>
        <ButtonLink to="/read">Go to reading</ButtonLink>
      </div>
    )

  const { name, intro, items } = bundle.data
  return (
    <div className="page space-y-4">
      <h1 className="page-title">{name}</h1>
      {intro && <p className="whitespace-pre-wrap">{intro}</p>}
      <ol className="space-y-3">
        {items.map((item, index) => {
          const ref = decodeRef(item.ref)
          if (!ref) return null
          return (
            <li key={index} className="card">
              <ButtonLink variant="ghost" className="-ml-3" to={readerPath(ref)}>
                {formatRef(ref)}
              </ButtonLink>
              <p className="font-book">
                <Excerpt passage={ref} />
              </p>
              {item.note && <p className="mt-2 whitespace-pre-wrap text-muted">{item.note}</p>}
            </li>
          )
        })}
      </ol>
      <Toggle label="Also start it as a reading plan" checked={asPlan} onChange={setAsPlan} />
      <Button
        variant="solid"
        className="w-full"
        onClick={() => {
          importBundle(bundle.data!, asPlan)
          navigate(asPlan ? '/plans' : '/library?tab=bookmarks', { replace: true })
        }}
      >
        Add my own copy
      </Button>
    </div>
  )
}
