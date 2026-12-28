import { decodeRef } from '../../bible/reference'

/** Counts verses per book and chapter, and picks the chapters where they cluster. */
export function distribute(refs: string[]) {
  const books = new Map<string, { book: string; count: number; chapters: Record<number, number> }>()
  for (const encoded of refs) {
    const ref = decodeRef(encoded)
    if (!ref) continue
    const entry = books.get(ref.book) ?? { book: ref.book, count: 0, chapters: {} }
    entry.count++
    entry.chapters[ref.chapter] = (entry.chapters[ref.chapter] ?? 0) + 1
    books.set(ref.book, entry)
  }
  const densest = [...books.values()]
    .flatMap(({ book, chapters }) =>
      Object.entries(chapters).map(([chapter, count]) => ({
        book,
        chapter: Number(chapter),
        count,
      })),
    )
    .sort((a, b) => b.count - a.count)
    .slice(0, 5)
  return { books: [...books.values()], densest }
}
