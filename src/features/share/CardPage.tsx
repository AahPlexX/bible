import { useEffect, useRef, useState } from 'react'
import { Download, Share2 } from 'lucide-react'
import { useSearchParams } from 'react-router'
import { translationName, useResource } from '../../bible/data'
import { loadPassage, plainText } from '../../bible/passage'
import { decodeRef, encodeRef, formatRef } from '../../bible/reference'
import { useSettings } from '../../state/settings'
import { useUi } from '../../state/ui'
import { Button } from '../../ui/Button'
import { Choices, Status } from '../../ui/controls'
import { BACKGROUNDS, drawCard, SHAPES, type CardStyle } from './card'

const toOptions = <T extends string>(record: Record<T, { label: string }>) =>
  (Object.keys(record) as T[]).map((value) => ({ value, label: record[value].label }))

export function CardPage() {
  const [params] = useSearchParams()
  const ref = decodeRef(params.get('ref') ?? '') ?? { book: 'JHN', chapter: 3, verse: 16 }
  const { translation } = useSettings()
  const { data, error, retry } = useResource(`${translation}:${encodeRef(ref)}`, () =>
    loadPassage(translation, ref),
  )
  const [style, setStyle] = useState<CardStyle>({
    shape: 'square',
    background: 'dawn',
    frame: 'panel',
    position: 'middle',
    align: 'center',
  })
  const canvas = useRef<HTMLCanvasElement>(null)
  const text = data && `“${plainText(data)}”`
  const citation = `${formatRef(ref)} · ${translationName(translation)}`

  useEffect(() => {
    if (!text) return
    let current = true
    // Canvas silently falls back to another face if the web font is not ready.
    void document.fonts.load("40px 'Literata Variable'").then(() => {
      if (current) drawCard(canvas.current!, text, citation, style)
    })
    return () => {
      current = false
    }
  }, [text, citation, style])

  const update = <K extends keyof CardStyle>(key: K, value: CardStyle[K]) =>
    setStyle((current) => ({ ...current, [key]: value }))

  const toBlob = () =>
    new Promise<Blob>((resolve) => canvas.current!.toBlob((blob) => resolve(blob!), 'image/png'))

  const fileName = `${encodeRef(ref)}.png`

  const download = async () => {
    const url = URL.createObjectURL(await toBlob())
    Object.assign(document.createElement('a'), { href: url, download: fileName }).click()
    URL.revokeObjectURL(url)
  }

  const share = async () => {
    const files = [new File([await toBlob()], fileName, { type: 'image/png' })]
    if (!navigator.canShare?.({ files })) {
      useUi.getState().notify('Sharing images is not available here, so it was saved instead.')
      return download()
    }
    await navigator.share({ files, title: formatRef(ref) }).catch(() => undefined)
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6">
      <h1 className="page-title">Quote card</h1>
      {!text && <Status error={error} retry={retry} />}
      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div>
          <canvas
            ref={canvas}
            role="img"
            aria-label={`Preview: ${text ?? ''} ${citation}`}
            className="mx-auto max-h-[65dvh] max-w-full rounded-xl shadow-lg"
          />
        </div>
        <div className="space-y-4">
          <Choices
            label="Shape"
            value={style.shape}
            options={toOptions(SHAPES)}
            onChange={(value) => update('shape', value)}
          />
          <Choices
            label="Background"
            value={style.background}
            options={toOptions(BACKGROUNDS)}
            onChange={(value) =>
              setStyle((current) => ({ ...current, background: value, photo: undefined }))
            }
          />
          <label className="block">
            <span className="text-sm font-medium text-muted">Or use your own photo</span>
            <input
              type="file"
              accept="image/*"
              className="field"
              onChange={async (event) => {
                const file = event.target.files?.[0]
                try {
                  if (file) update('photo', await createImageBitmap(file))
                } catch {
                  useUi.getState().notify('That image could not be used. Try a JPEG or PNG.')
                }
              }}
            />
          </label>
          <Choices
            label="Frame"
            value={style.frame}
            onChange={(value) => update('frame', value)}
            options={[
              { value: 'none', label: 'None' },
              { value: 'line', label: 'Line' },
              { value: 'panel', label: 'Panel' },
            ]}
          />
          <Choices
            label="Text position"
            value={style.position}
            onChange={(value) => update('position', value)}
            options={[
              { value: 'top', label: 'Top' },
              { value: 'middle', label: 'Middle' },
              { value: 'bottom', label: 'Bottom' },
            ]}
          />
          <Choices
            label="Alignment"
            value={style.align}
            onChange={(value) => update('align', value)}
            options={[
              { value: 'left', label: 'Left' },
              { value: 'center', label: 'Centre' },
            ]}
          />
          <div className="flex gap-2">
            <Button variant="solid" className="flex-1" disabled={!text} onClick={share}>
              <Share2 aria-hidden="true" className="size-4" /> Share
            </Button>
            <Button className="flex-1" disabled={!text} onClick={download}>
              <Download aria-hidden="true" className="size-4" /> Save image
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
