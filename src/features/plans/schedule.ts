/** Turns a start date and reading frequency into calendar dates for plan days. */

const WEEKDAYS: Record<number, number[]> = {
  1: [0],
  2: [1, 4],
  3: [1, 3, 5],
  4: [1, 2, 4, 5],
  5: [1, 2, 3, 4, 5],
  6: [1, 2, 3, 4, 5, 6],
  7: [0, 1, 2, 3, 4, 5, 6],
}

export function toIsoDate(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** The calendar date of reading number `index` (0-based) counting from `start`. */
export function dateOfReading(start: string, daysPerWeek: number, index: number): string {
  const date = new Date(`${start}T12:00:00`)
  const allowed = WEEKDAYS[daysPerWeek]
  let remaining = index
  for (;;) {
    if (allowed.includes(date.getDay())) {
      if (remaining === 0) return toIsoDate(date)
      remaining--
    }
    date.setDate(date.getDate() + 1)
  }
}

/**
 * A new start date such that the next unread portion falls today (or on the next
 * reading day), keeping everything after it in step.
 */
export function rescheduledStart(daysPerWeek: number, nextIndex: number, today: string): string {
  const date = new Date(`${today}T12:00:00`)
  // Walk backwards until `nextIndex` reading days precede today.
  const allowed = WEEKDAYS[daysPerWeek]
  let preceding = 0
  while (preceding < nextIndex) {
    date.setDate(date.getDate() - 1)
    if (allowed.includes(date.getDay())) preceding++
  }
  return toIsoDate(date)
}
