import { useState } from 'react'
import { formatRef, type Ref } from '../../bible/reference'
import { formatPassage, loadPassage, type FormatOptions } from '../../bible/passage'
import { useResource } from '../../bible/data'
import { useSettings } from '../../state/settings'
import { useUi } from '../../state/ui'
import { Button } from '../../ui/Button'
import { Status, Toggle } from '../../ui/controls'
import { Sheet } from '../../ui/Sheet'

export function CopyDialog() {
  const selection = useUi((state) => state.selection)
  const { openDialog, notify, select } = useUi.getState()
  const { translation } = useSettings()
  const [options, setOptions] = useState<FormatOptions>({
    numbers: false,
    headings: false,
    citation: true,
  })
  const ref: Ref | undefined = selection
    ? {
        book: selection.book,
        chapter: selection.chapter,
        verse: selection.from,
        end: selection.to > selection.from ? selection.to : undefined,
      }
    : undefined
  const { data, error, retry } = useResource(ref ? `${translation}:${formatRef(ref)}` : null, () =>
    loadPassage(translation, ref!),
  )
  if (!ref) return null
  const text = data && formatPassage(data, ref, translation, options)
  const toggle = (key: keyof FormatOptions) => (value: boolean) =>
    setOptions({ ...options, [key]: value })

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text!)
      notify('Copied. Ready to paste.')
      openDialog(null)
      select(null)
    } catch {
      notify('Copying was blocked. Select the preview text and copy it instead.')
    }
  }

  return (
    <Sheet title={`Copy ${formatRef(ref)}`} onClose={() => openDialog(null)}>
      <Toggle label="Verse numbers" checked={options.numbers} onChange={toggle('numbers')} />
      <Toggle label="Section titles" checked={options.headings} onChange={toggle('headings')} />
      <Toggle label="Citation" checked={options.citation} onChange={toggle('citation')} />
      {text === undefined ? (
        <Status error={error} retry={retry} />
      ) : (
        <pre className="my-3 max-h-48 overflow-auto rounded-lg bg-sunken p-3 font-sans text-sm whitespace-pre-wrap select-all">
          {text}
        </pre>
      )}
      <Button variant="solid" className="w-full" disabled={!text} onClick={copy}>
        Copy passage
      </Button>
    </Sheet>
  )
}
