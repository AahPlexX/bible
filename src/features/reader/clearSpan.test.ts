import { describe, expect, it } from 'vitest'
import type { RecordOf } from '../../state/records'
import { clearSpan } from './clearSpan'

const yellow = (from: number, to: number): RecordOf<'highlight'> => ({
  id: 'h',
  kind: 'highlight',
  book: 'JHN',
  chapter: 3,
  from,
  to,
  color: 'yellow',
  label: 'Promises',
  updatedAt: 1,
})

describe('clearing a span from highlights', () => {
  it('keeps the parts either side of the span, in the same colour and label', () => {
    const { keep, drop } = clearSpan([yellow(1, 5)], 3, 3)
    expect(keep).toEqual([yellow(1, 2), { ...yellow(4, 5), id: undefined }])
    expect(drop).toEqual([])
  })

  it('keeps the id on the part that survives alone', () => {
    expect(clearSpan([yellow(4, 6)], 2, 5).keep[0]).toMatchObject({ id: 'h', from: 6, to: 6 })
    expect(clearSpan([yellow(1, 2)], 2, 5).keep[0]).toMatchObject({ id: 'h', from: 1, to: 1 })
  })

  it('drops a highlight the span covers completely', () => {
    expect(clearSpan([yellow(2, 3)], 1, 5)).toEqual({ keep: [], drop: ['h'] })
  })
})
