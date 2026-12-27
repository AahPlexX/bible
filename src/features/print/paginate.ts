/** Groups measured blocks into pages; a block taller than a page gets one to itself. */
export function paginate(heights: number[], pageHeight: number): number[][] {
  const pages: number[][] = [[]]
  let used = 0
  heights.forEach((height, index) => {
    if (used + height > pageHeight && pages.at(-1)!.length) {
      pages.push([])
      used = 0
    }
    pages.at(-1)!.push(index)
    used += height
  })
  return pages
}
