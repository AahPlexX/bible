/** The verse at the top of the reading area: enough to put the page back exactly. */
export interface Anchor {
  book: string
  chapter: number
  verse: number
  /** Distance in pixels from the top of the window to that verse. */
  offset: number
}

const HEADER = 72

export function topVerse(root: ParentNode = document): Anchor | undefined {
  for (const node of root.querySelectorAll<HTMLElement>('[id^="v-"]')) {
    const box = node.getBoundingClientRect()
    if (box.bottom <= HEADER) continue
    const [, book, chapter, verse] = node.id.split('-')
    return { book, chapter: Number(chapter), verse: Number(verse), offset: Math.round(box.top) }
  }
  return undefined
}
