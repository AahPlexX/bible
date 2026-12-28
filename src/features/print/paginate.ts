/** Cutting content into blocks that fit on paper, and grouping those blocks into pages. */

/**
 * Groups measured blocks into pages. A block marked to stay with the next one, such
 * as a heading, moves to the new page with it. A block taller than a page gets one
 * to itself.
 */
export function paginate(
  heights: number[],
  pageHeight: number,
  keepWithNext: boolean[] = [],
): number[][] {
  const pages: number[][] = [[]]
  let used = 0
  for (let start = 0; start < heights.length;) {
    let end = start
    let height = heights[start]
    while (keepWithNext[end] && end + 1 < heights.length && height + heights[end + 1] <= pageHeight)
      height += heights[++end]
    if (used + height > pageHeight && pages.at(-1)!.length) {
      pages.push([])
      used = 0
    }
    for (; start <= end; start++) pages.at(-1)!.push(start)
    used += height
  }
  return pages
}

/** Verses per block: small enough to flow across pages, large enough to read as paragraphs. */
const MAX_VERSES = 6

/** Splits verses at paragraph and heading breaks, and whenever a block grows long. */
export function groupVerses<T extends { p?: 1; h?: string }>(verses: T[]): T[][] {
  const groups: T[][] = []
  for (const verse of verses) {
    const current = groups.at(-1)
    if (!current || verse.p || verse.h || current.length >= MAX_VERSES) groups.push([verse])
    else current.push(verse)
  }
  return groups
}

/** Cuts free text at line breaks, then between words, so no single block outgrows a page. */
export function chunkText(text: string, limit = 600): string[] {
  return text.split('\n').flatMap((line) => {
    const pieces = ['']
    for (const word of line.split(' ')) {
      const current = pieces.at(-1)!
      if (current && current.length + word.length >= limit) pieces.push(word)
      else pieces[pieces.length - 1] = current ? `${current} ${word}` : word
    }
    return pieces
  })
}
