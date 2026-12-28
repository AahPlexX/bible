/** Shows content split into the physical pages it will print on. */
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { paginate } from './paginate'

export const PAPERS = {
  a4: { label: 'A4', css: 'A4', width: 210, height: 297 },
  letter: { label: 'US Letter', css: 'letter', width: 215.9, height: 279.4 },
} as const

export type Paper = keyof typeof PAPERS

const MARGIN_MM = 18
const PX_PER_MM = 96 / 25.4

export interface PrintBlock {
  key: string
  content: ReactNode
  /** Headings stay on the same page as what follows them. */
  keepWithNext?: boolean
}

interface Props {
  blocks: PrintBlock[]
  paper: Paper
  /** Leave a blank column for handwriting. */
  wideMargin?: boolean
}

export function PagedPreview({ blocks, paper, wideMargin }: Props) {
  const { width, height, css } = PAPERS[paper]
  const contentWidth = (width - MARGIN_MM * 2) * (wideMargin ? 0.65 : 1)
  // A little slack absorbs rounding differences between screen and printer.
  const contentHeight = (height - MARGIN_MM * 2) * PX_PER_MM - 8
  const measure = useRef<HTMLDivElement>(null)
  const frame = useRef<HTMLDivElement>(null)
  const [pages, setPages] = useState<number[][]>([])
  const [scale, setScale] = useState(1)
  const [fontsReady, setFontsReady] = useState(false)

  useEffect(() => {
    void document.fonts.ready.then(() => setFontsReady(true))
  }, [])

  useLayoutEffect(() => {
    const heights = [...measure.current!.children].map(
      (child) => child.getBoundingClientRect().height,
    )
    const next = paginate(
      heights,
      contentHeight,
      blocks.map((block) => Boolean(block.keepWithNext)),
    )
    setPages((current) => (JSON.stringify(current) === JSON.stringify(next) ? current : next))
  }, [blocks, contentWidth, contentHeight, fontsReady])

  useLayoutEffect(() => {
    const fit = () => setScale(Math.min(1, frame.current!.clientWidth / (width * PX_PER_MM)))
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [width])

  const typography = 'font-book text-[12pt] leading-relaxed'

  return (
    <div ref={frame} role="region" aria-label="Print preview">
      <style>{`@page { size: ${css}; margin: 0 }`}</style>
      <div aria-hidden="true" className="no-print invisible absolute top-0 -left-[9999px]">
        <div ref={measure} className={typography} style={{ width: `${contentWidth}mm` }}>
          {blocks.map((block) => (
            <div key={block.key} className="flow-root">
              {block.content}
            </div>
          ))}
        </div>
      </div>
      {pages.map((page, index) => (
        <div key={index}>
          <p className="no-print mt-4 mb-1 text-center text-sm text-muted">
            Page {index + 1} of {pages.length}
          </p>
          <div
            className="print-page mx-auto border border-line bg-white text-black shadow-sm print:border-0 print:shadow-none"
            style={{
              width: `${width}mm`,
              height: `${height}mm`,
              padding: `${MARGIN_MM}mm`,
              zoom: scale,
            }}
          >
            <div className={typography} style={{ width: `${contentWidth}mm` }}>
              {page.map(
                (position) =>
                  blocks[position] && (
                    <div key={blocks[position].key} className="flow-root">
                      {blocks[position].content}
                    </div>
                  ),
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
