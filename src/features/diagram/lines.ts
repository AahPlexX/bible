/** Editing operations for a phrase diagram. */
import type { DiagramLine } from '../../state/records'

/** A first guess at phrases: break after punctuation and at poetry line ends. */
export function initialLines(text: string): DiagramLine[] {
  return text
    .split(/(?<=[,;:.!?]["”’]?)\s+|\n/)
    .filter(Boolean)
    .map((phrase) => ({ text: phrase, indent: 0 }))
}

/** Breaks a line before the given word. */
export function splitLine(lines: DiagramLine[], index: number, word: number): DiagramLine[] {
  const words = lines[index].text.split(' ')
  if (word <= 0 || word >= words.length) return lines
  return [
    ...lines.slice(0, index),
    { ...lines[index], text: words.slice(0, word).join(' ') },
    { text: words.slice(word).join(' '), indent: lines[index].indent },
    ...lines.slice(index + 1),
  ]
}

export function joinWithPrevious(lines: DiagramLine[], index: number): DiagramLine[] {
  if (index <= 0) return lines
  const previous = lines[index - 1]
  return [
    ...lines.slice(0, index - 1),
    { ...previous, text: `${previous.text} ${lines[index].text}` },
    ...lines.slice(index + 1),
  ]
}

export function indentLine(lines: DiagramLine[], index: number, step: 1 | -1): DiagramLine[] {
  return lines.map((line, position) =>
    position === index ? { ...line, indent: Math.min(8, Math.max(0, line.indent + step)) } : line,
  )
}
