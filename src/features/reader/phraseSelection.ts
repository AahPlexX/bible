import { useEffect } from 'react'
import { decodeRef } from '../../bible/reference'
import { useUi, type Selection } from '../../state/ui'

const elementOf = (node: Node) => (node instanceof Element ? node : node.parentElement)

/** Converts the browser's text selection into verse numbers and character offsets. */
function readSelection(): Selection | undefined {
  const selection = window.getSelection()
  if (!selection || selection.isCollapsed || !selection.rangeCount) return undefined
  const range = selection.getRangeAt(0)
  const verseOf = (node: Node) => elementOf(node)?.closest<HTMLElement>('[data-verse]')
  const first = verseOf(range.startContainer)
  const last = verseOf(range.endContainer) ?? first
  const chapter = first?.closest<HTMLElement>('[data-chapter]')
  if (!first || !last || !chapter || last.closest('[data-chapter]') !== chapter) return undefined

  const ref = decodeRef(chapter.dataset.chapter!)!
  const from = Number(first.dataset.verse)
  const to = Number(last.dataset.verse)
  const span = { book: ref.book, chapter: ref.chapter, from, to }
  if (first !== last) return span

  const before = document.createRange()
  before.selectNodeContents(first)
  before.setEnd(range.startContainer, range.startOffset)
  const start = before.toString().length
  const end = start + range.toString().length
  const phrase = { translation: first.dataset.translation!, start, end }
  return { ...span, phrase, words: range.toString().trim() }
}

/** Dragging across the text selects exactly those words for highlighting or copying. */
export function usePhraseSelection() {
  useEffect(() => {
    let timer: number
    const onChange = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => {
        const selection = readSelection()
        if (selection) useUi.getState().select(selection)
      }, 250)
    }
    document.addEventListener('selectionchange', onChange)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('selectionchange', onChange)
    }
  }, [])
}
