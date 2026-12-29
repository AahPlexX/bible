import { plainText, loadPassage } from '../../bible/passage'
import { useResource } from '../../bible/data'
import { encodeRef, type Ref } from '../../bible/reference'
import { useSettings } from '../../state/settings'
import { Status } from '../../ui/controls'

/** The words of a reference in the visitor's translation. */
export function Excerpt({ passage, clamp }: { passage: Ref; clamp?: boolean }) {
  const { translation } = useSettings()
  const { data, error, retry } = useResource(`${translation}:${encodeRef(passage)}`, () =>
    loadPassage(translation, passage),
  )
  if (!data) return <Status error={error} retry={retry} />
  return <span className={clamp ? 'line-clamp-3' : undefined}>{plainText(data)}</span>
}
