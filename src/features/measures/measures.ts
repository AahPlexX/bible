/** Finds ancient measures, money and hours in a verse and explains them in today's terms. */

export type UnitSystem = 'metric' | 'us' | 'imperial'
type Kind = 'length' | 'distance' | 'weight' | 'volume' | 'money' | 'hour'

interface Unit {
  words: string[]
  kind: Kind
  /** Metres, grams, litres or days' wages for one unit. */
  size: number
  about: string
  /** Value as silver money, in days' wages, for weights that were also used as money. */
  wages?: number
  /** Ordinary English words only count as units when a number comes first. */
  needsNumber?: boolean
}

const unit = (
  words: string,
  kind: Kind,
  size: number,
  about: string,
  extra: Partial<Unit> = {},
): Unit => ({ words: words.split('|'), kind, size, about, ...extra })

const UNITS: Unit[] = [
  unit('cubit|cubits', 'length', 0.45, 'The length from elbow to fingertip.'),
  unit('span|spans', 'length', 0.23, 'An outstretched hand, thumb to little finger.', {
    needsNumber: true,
  }),
  unit('handbreadth|handbreadths', 'length', 0.075, 'The width of a palm.'),
  unit('fathom|fathoms', 'length', 1.85, 'The reach of two outstretched arms.'),
  unit('stadion|stadia|furlong|furlongs', 'distance', 185, 'The length of a Greek racecourse.'),
  unit(
    'Sabbath day’s journey|Sabbath day’s walk',
    'distance',
    1000,
    'As far as one could walk on the Sabbath.',
  ),
  unit(
    'day’s journey|days’ journey',
    'distance',
    30_000,
    'What a traveller on foot covered in a day.',
  ),
  unit('gerah|gerahs', 'weight', 0.57, 'The smallest Hebrew weight.'),
  unit('beka|bekah', 'weight', 5.7, 'Half a shekel.'),
  unit('shekel|shekels', 'weight', 11.4, 'The basic Hebrew weight, later a coin.', { wages: 4 }),
  unit('mina|minas|maneh', 'weight', 570, 'About fifty shekels.', { wages: 100 }),
  unit('talent|talents', 'weight', 34_000, 'The largest unit of weight and money.', {
    wages: 6000,
  }),
  unit('log|logs', 'volume', 0.3, 'A small liquid measure.', { needsNumber: true }),
  unit('omer|omers', 'volume', 2.2, 'A tenth of an ephah.'),
  unit('hin', 'volume', 3.7, 'A liquid measure used for oil and wine.'),
  unit('seah|seahs', 'volume', 7.3, 'A third of an ephah.'),
  unit('ephah|ephahs', 'volume', 22, 'A standard dry measure.'),
  unit('bath|baths', 'volume', 22, 'A standard liquid measure.', { needsNumber: true }),
  unit('cor|cors|homer|homers', 'volume', 220, 'A donkey load of grain.', { needsNumber: true }),
  unit('firkin|firkins', 'volume', 39, 'A large Greek liquid measure.'),
  unit(
    'denarius|denarii|drachma|drachmas|penny|pence|pennyworth',
    'money',
    1,
    'A day’s pay for a labourer.',
  ),
  unit('daric|darics', 'money', 25, 'A Persian gold coin.'),
  unit('mite|mites|lepta|lepton', 'money', 1 / 128, 'The smallest coin in use.'),
  unit('farthing|farthings', 'money', 1 / 64, 'A very small copper coin.'),
  unit('third hour', 'hour', 9, 'Hours were counted from sunrise.'),
  unit('sixth hour', 'hour', 12, 'Hours were counted from sunrise.'),
  unit('seventh hour', 'hour', 13, 'Hours were counted from sunrise.'),
  unit('ninth hour', 'hour', 15, 'Hours were counted from sunrise.'),
  unit('tenth hour', 'hour', 16, 'Hours were counted from sunrise.'),
  unit('eleventh hour', 'hour', 17, 'Hours were counted from sunrise.'),
  unit('first watch', 'hour', 18, 'The night was divided into watches.'),
  unit('second watch', 'hour', 21, 'The night was divided into watches.'),
  unit('third watch', 'hour', 0, 'The night was divided into watches.'),
  unit('fourth watch', 'hour', 3, 'The night was divided into watches.'),
]

const NUMBER_WORDS: Record<string, number> = {
  a: 1,
  an: 1,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  sixty: 60,
  seventy: 70,
  eighty: 80,
  ninety: 90,
  half: 0.5,
}

export function parseNumber(phrase: string): number {
  const words = phrase
    .toLowerCase()
    .replace(/\b(a half|half an?)\b/g, 'half')
    .split(/[\s-]+/)
  let total = 0
  let current = 0
  for (const word of words) {
    if (/^\d/.test(word)) current += Number(word.replaceAll(',', ''))
    else if (word === 'hundred') current = (current || 1) * 100
    else if (word === 'thousand') {
      total += (current || 1) * 1000
      current = 0
    } else current += NUMBER_WORDS[word] ?? 0
  }
  return total + current
}

const NUMBER = `(?:\\d[\\d,]*|hundred|thousand|and|${Object.keys(NUMBER_WORDS).join('|')})`
const BY_WORD = new Map(
  UNITS.flatMap((item) => item.words.map((word) => [word.toLowerCase(), item])),
)
const PATTERN = new RegExp(
  `(?<![\\p{L}\\d])((?:${NUMBER}[\\s-]+)*)(${[...BY_WORD.keys()]
    .sort((a, b) => b.length - a.length)
    .join('|')})(?![\\p{L}])`,
  'giu',
)

export interface FoundMeasure {
  start: number
  end: number
  unit: Unit
  quantity: number
}

export function findMeasures(text: string): FoundMeasure[] {
  return [...text.matchAll(PATTERN)].flatMap((match) => {
    const [whole, number, word] = match
    const found = BY_WORD.get(word.toLowerCase())!
    // "and" alone is a conjunction, not a quantity.
    const lead = number.replace(/^(?:and[\s-]+)+/i, '')
    const quantity = lead ? parseNumber(lead) : 0
    if (found.needsNumber && (!quantity || /^an?[\s-]+$/i.test(lead))) return []
    const skipped = found.kind === 'hour' ? number.length : number.length - lead.length
    return {
      start: match.index + skipped,
      end: match.index + whole.length,
      unit: found,
      quantity: found.kind === 'hour' ? 1 : quantity || 1,
    }
  })
}

const round = (value: number) =>
  (value >= 100 ? Math.round(value) : Number(value.toPrecision(2))).toLocaleString('en')

const count = (value: number, noun: string) => `${round(value)} ${noun}${value === 1 ? '' : 's'}`

function physical(kind: Kind, amount: number, system: UnitSystem): string {
  const metric = system === 'metric'
  if (kind === 'length') {
    if (metric) return amount < 1 ? `${round(amount * 100)} cm` : `${round(amount)} m`
    const feet = amount * 3.281
    return feet < 1 ? `${round(feet * 12)} in` : `${round(feet)} ft`
  }
  if (kind === 'distance') {
    if (metric) return amount < 1000 ? `${round(amount)} m` : `${round(amount / 1000)} km`
    const miles = amount / 1609
    return miles < 0.5 ? `${round(amount * 1.094)} yards` : `${round(miles)} miles`
  }
  if (kind === 'weight') {
    if (metric) return amount < 1000 ? `${round(amount)} g` : `${round(amount / 1000)} kg`
    const ounces = amount / 28.35
    return ounces < 16 ? `${round(ounces)} oz` : `${round(ounces / 16)} lb`
  }
  if (metric) return `${round(amount)} litres`
  const gallon = system === 'us' ? 3.785 : 4.546
  const label = system === 'us' ? 'US' : 'imperial'
  return amount < gallon
    ? `${round((amount / gallon) * 8)} ${label} pints`
    : `${round(amount / gallon)} ${label} gallons`
}

function wagesText(days: number): string {
  if (days < 1) return 'a tiny fraction of a day’s pay'
  if (days < 300) return `about ${count(days, 'day')}${days === 1 ? '’s' : '’'} pay for a labourer`
  return `about ${count(days / 300, 'year')} of a labourer’s work`
}

function compare(kind: Kind, amount: number): string {
  if (kind === 'length') {
    if (amount >= 3.4) return `About ${round(amount / 1.7)} adults laid head to foot.`
    return amount >= 1
      ? 'Around the height of a person.'
      : 'You could show it with your arm or hand.'
  }
  if (kind === 'distance') {
    const minutes = amount / 83
    if (minutes < 90) return `About ${count(Math.max(1, Math.round(minutes)), 'minute')} on foot.`
    return minutes < 480
      ? `About ${count(minutes / 60, 'hour')} of walking.`
      : `About ${count(amount / 25_000, 'day')} of walking.`
  }
  if (kind === 'weight') {
    if (amount < 100)
      return `About the weight of ${count(Math.max(1, Math.round(amount / 8)), 'coin')}.`
    return `Like ${count(Math.max(1, Math.round(amount / 1000)), 'bag')} of flour.`
  }
  return amount < 10
    ? `Like ${count(Math.max(1, Math.round(amount)), 'large drink bottle')}.`
    : `About ${count(Math.round(amount / 10), 'household bucket')}.`
}

const clock = (hour: number) =>
  hour === 0 ? 'midnight' : hour === 12 ? 'noon' : `${hour % 12} ${hour < 12 ? 'a.m.' : 'p.m.'}`

export function explain(found: FoundMeasure, system: UnitSystem) {
  const { unit: measure, quantity } = found
  const amount = measure.size * quantity
  if (measure.kind === 'hour') {
    const watch = measure.words[0].includes('watch')
    return {
      value: watch
        ? `${clock(measure.size)} to ${clock((measure.size + 3) % 24)}`
        : `about ${clock(measure.size)}`,
      comparison: watch ? 'A guard’s three-hour shift.' : 'Counting from a 6 a.m. sunrise.',
    }
  }
  if (measure.kind === 'money')
    return { value: wagesText(amount), comparison: 'A denarius was a usual day’s wage.' }
  const silver = measure.wages ? ` As silver, ${wagesText(measure.wages * quantity)}.` : ''
  return {
    value: `about ${physical(measure.kind, amount, system)}`,
    comparison: compare(measure.kind, amount) + silver,
  }
}
