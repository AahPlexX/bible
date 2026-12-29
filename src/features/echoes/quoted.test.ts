import { expect, it } from 'vitest'
import { quotedSpan } from './quoted'

it('ends a nested quotation at its closing mark, not at an apostrophe later in the verse', () => {
  const text = '“‘Go and tell John what you see.’ The disciples didn’t understand.”'
  expect(text.slice(...quotedSpan(text)!)).toBe('Go and tell John what you see.')
})
