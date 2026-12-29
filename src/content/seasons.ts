/** The church year and a few civil occasions, with passages often read at each. */

export interface Season {
  id: string
  name: string
  about: string
  /** First and last day in a given year. */
  span: (year: number) => [Date, Date]
  passages: string[]
}

const day = (year: number, month: number, date: number) => new Date(year, month - 1, date)
const add = (from: Date, days: number) =>
  new Date(from.getFullYear(), from.getMonth(), from.getDate() + days)

/** Western Easter Sunday (anonymous Gregorian computus). */
export function easter(year: number): Date {
  const golden = year % 19
  const century = Math.floor(year / 100)
  const rest = year % 100
  const epact =
    (19 * golden + century - Math.floor(century / 4) - Math.floor((8 * century + 13) / 25) + 15) %
    30
  const weekday = (32 + 2 * (century % 4) + 2 * Math.floor(rest / 4) - epact - (rest % 4)) % 7
  const correction = Math.floor((golden + 11 * epact + 22 * weekday) / 451)
  const serial = epact + weekday - 7 * correction + 114
  return day(year, Math.floor(serial / 31), (serial % 31) + 1)
}

/** The fourth Sunday before Christmas Day. */
export function adventStart(year: number): Date {
  const christmas = day(year, 12, 25)
  return add(christmas, -(christmas.getDay() || 7) - 21)
}

/** Fourth Thursday of November, as observed in the United States. */
const thanksgiving = (year: number) =>
  day(year, 11, 1 + ((4 - day(year, 11, 1).getDay() + 7) % 7) + 21)

export const SEASONS: Season[] = [
  {
    id: 'advent',
    name: 'Advent',
    about: 'Four weeks of waiting and hope before Christmas.',
    span: (year) => [adventStart(year), day(year, 12, 23)],
    passages: [
      'ISA.9.2-7',
      'ISA.11.1-10',
      'LUK.1.26-38',
      'LUK.1.46-55',
      'MIC.5.2-5',
      'ROM.13.11-14',
    ],
  },
  {
    id: 'christmas',
    name: 'Christmas',
    about: 'Celebrating the birth of Jesus.',
    span: (year) => [day(year, 12, 24), day(year, 12, 31)],
    passages: ['LUK.2.1-20', 'MAT.1.18-25', 'JHN.1.1-14', 'GAL.4.4-7', 'TIT.2.11-14'],
  },
  {
    id: 'newyear',
    name: 'New year and Epiphany',
    about: 'Beginnings, and light reaching the nations.',
    span: (year) => [day(year, 1, 1), day(year, 1, 12)],
    passages: ['MAT.2.1-12', 'ISA.43.16-19', 'ISA.60.1-6', 'LAM.3.22-26', 'PHP.3.12-14'],
  },
  {
    id: 'lent',
    name: 'Lent',
    about: 'Forty days of reflection and turning back.',
    span: (year) => [add(easter(year), -46), add(easter(year), -8)],
    passages: [
      'JOL.2.12-13',
      'PSA.51.1-12',
      'MAT.4.1-11',
      'ISA.58.6-9',
      'LUK.15.11-24',
      'MAT.6.1-18',
    ],
  },
  {
    id: 'holyweek',
    name: 'Holy Week',
    about: 'From the entry into Jerusalem to the cross.',
    span: (year) => [add(easter(year), -7), add(easter(year), -1)],
    passages: ['MAT.21.1-11', 'JHN.13.1-17', 'MRK.14.32-42', 'ISA.53.1-12', 'LUK.23.33-47'],
  },
  {
    id: 'easter',
    name: 'Easter',
    about: 'The resurrection, celebrated for fifty days.',
    span: (year) => [easter(year), add(easter(year), 48)],
    passages: ['LUK.24.1-12', 'JHN.20.11-18', 'LUK.24.13-35', '1CO.15.20-28', '1PE.1.3-9'],
  },
  {
    id: 'pentecost',
    name: 'Pentecost',
    about: 'The gift of the Spirit.',
    span: (year) => [add(easter(year), 49), add(easter(year), 56)],
    passages: ['ACT.2.1-21', 'JOL.2.28-29', 'JHN.14.15-27', 'GAL.5.22-25', 'ROM.8.14-17'],
  },
  {
    id: 'harvest',
    name: 'Harvest and thanksgiving',
    about: 'Gratitude for provision.',
    span: (year) => [add(thanksgiving(year), -7), add(thanksgiving(year), 2)],
    passages: ['PSA.100', 'PSA.65.9-13', 'DEU.8.7-18', '2CO.9.6-15', 'LUK.17.11-19'],
  },
]

export function seasonOn(date: Date): Season | undefined {
  const today = day(date.getFullYear(), date.getMonth() + 1, date.getDate())
  return SEASONS.find((season) => {
    const [from, to] = season.span(date.getFullYear())
    return today >= from && today <= to
  })
}

/** Which of the season's passages is today's: they rotate through the season. */
export function todaysPassage(season: Season, date: Date): string {
  const [from] = season.span(date.getFullYear())
  // Counted in whole days from midnight, so the time of day does not change the reading.
  const midnight = day(date.getFullYear(), date.getMonth() + 1, date.getDate())
  const days = Math.max(0, Math.round((midnight.getTime() - from.getTime()) / 86_400_000))
  return season.passages[days % season.passages.length]
}
