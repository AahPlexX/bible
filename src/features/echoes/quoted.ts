/**
 * Where the quoted words sit inside a New Testament verse. A quotation inside speech
 * uses single marks; otherwise double marks, which may open or close in another verse.
 */
export function quotedSpan(text: string): [start: number, end: number] | undefined {
  const nested = text.indexOf('‘')
  if (nested >= 0) {
    // An apostrophe inside a word ("didn’t") is followed by a letter, so it cannot close the quote.
    const close = [...text.matchAll(/’(?!\p{L})/gu)].at(-1)?.index ?? -1
    return [nested + 1, close > nested ? close : text.length]
  }
  const open = text.indexOf('“')
  const close = text.indexOf('”', open + 1)
  if (open < 0 && close < 0) return undefined
  return [open + 1, close < 0 ? text.length : close]
}
