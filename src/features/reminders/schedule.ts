/** When a reminder is due, and the same schedule as a calendar file. */
import { toIsoDate } from '../plans/schedule'

export interface Cadence {
  /** Weekdays, 0 = Sunday. Empty means no reminders. */
  days: number[]
  /** "HH:MM" */
  time: string
  /** Last day of a pause, "YYYY-MM-DD", or empty. */
  pausedUntil: string
}

/** True once today's time has passed on a chosen day that is not paused. */
export function isDue({ days, time, pausedUntil }: Cadence, now: Date): boolean {
  if (!days.includes(now.getDay()) || toIsoDate(now) <= pausedUntil) return false
  const [hours, minutes] = time.split(':').map(Number)
  return now.getHours() * 60 + now.getMinutes() >= hours * 60 + minutes
}

const BYDAY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA']
const compact = (date: Date, time: string) =>
  `${toIsoDate(date).replaceAll('-', '')}T${time.replace(':', '')}00`

/**
 * A repeating event with an alarm. The fixed UID means importing a newer file
 * updates the event instead of adding another.
 */
export function calendarFile(cadence: Cadence, link: string, now = new Date()): string {
  const start = new Date(now)
  if (cadence.pausedUntil >= toIsoDate(start)) {
    const [year, month, day] = cadence.pausedUntil.split('-').map(Number)
    start.setFullYear(year, month - 1, day + 1)
  }
  while (cadence.days.length && !cadence.days.includes(start.getDay()))
    start.setDate(start.getDate() + 1)

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//AahPlexX//Bible//EN',
    'BEGIN:VEVENT',
    'UID:reading-reminder@aahplexx-bible',
    `SEQUENCE:${Math.floor(now.getTime() / 1000)}`,
    `DTSTAMP:${now.toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
    `DTSTART:${compact(start, cadence.time)}`,
    'DURATION:PT15M',
    `RRULE:FREQ=WEEKLY;BYDAY=${cadence.days.map((day) => BYDAY[day]).join(',')}`,
    'SUMMARY:A quiet moment to read',
    `DESCRIPTION:Open where you left off: ${link}`,
    `URL:${link}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'DESCRIPTION:Time to read',
    'TRIGGER:PT0M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n')
}
