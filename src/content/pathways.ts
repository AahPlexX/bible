/** Short guided routes for someone who does not know where to begin. */
export interface Pathway {
  id: string
  name: string
  forWhom: string
  /** How the sections fit together, in plain words. */
  overview: string
  steps: { ref: string; why: string }[]
}

const steps = (rows: [string, string][]) => rows.map(([ref, why]) => ({ ref, why }))

export const PATHWAYS: Pathway[] = [
  {
    id: 'jesus',
    name: 'Meet Jesus',
    forWhom: 'If you want to know who Jesus is.',
    overview:
      'Four books called Gospels tell the life of Jesus. This route samples Mark, the shortest and fastest, then John, which slows down to explain who he is.',
    steps: steps([
      ['MRK.1', 'Jesus appears and begins to act.'],
      ['MRK.2', 'Healing, forgiveness and the first objections.'],
      ['MRK.4', 'Stories he told, and a storm.'],
      ['LUK.15', 'Three stories about being lost and found.'],
      ['MAT.5', 'His best-known teaching begins.'],
      ['JHN.3', 'A night-time conversation about new life.'],
      ['MRK.15', 'The crucifixion.'],
      ['JHN.20', 'The empty tomb and doubting Thomas.'],
    ]),
  },
  {
    id: 'story',
    name: 'The big story',
    forWhom: 'If the Bible seems like a jumble of unrelated books.',
    overview:
      'The Bible is a library with one thread: a good creation, a rupture, a family chosen to bless everyone, a rescue, a kingdom that fails, a promised king, and a renewed world. The first 39 books are the Old Testament; the last 27 are the New.',
    steps: steps([
      ['GEN.1', 'Everything begins.'],
      ['GEN.3', 'Something goes wrong.'],
      ['GEN.12', 'A promise to one family for all families.'],
      ['EXO.14', 'Rescue from slavery.'],
      ['EXO.20', 'How rescued people are to live.'],
      ['2SA.7', 'A promise about a lasting king.'],
      ['ISA.53', 'A servant who suffers for others.'],
      ['LUK.2', 'A birth.'],
      ['LUK.24', 'Death is not the end.'],
      ['ACT.2', 'The message spreads.'],
      ['REV.21', 'All things made new.'],
    ]),
  },
  {
    id: 'comfort',
    name: 'When life is hard',
    forWhom: 'If you are tired, worried or grieving.',
    overview:
      'The Psalms are prayers and songs that say hard things honestly. They sit alongside a few passages from Jesus and Paul about rest and hope.',
    steps: steps([
      ['PSA.23', 'Company through a dark valley.'],
      ['PSA.13', 'It is all right to ask “how long?”'],
      ['PSA.46', 'A steady place when things shake.'],
      ['MAT.11', 'An invitation to the weary (see verses 28 to 30).'],
      ['ROM.8', 'Nothing can separate.'],
    ]),
  },
  {
    id: 'wisdom',
    name: 'Everyday wisdom',
    forWhom: 'If you want practical guidance.',
    overview:
      'Some books are less story than advice. Proverbs gives short sayings, Ecclesiastes asks what matters, and James shows faith at work.',
    steps: steps([
      ['PRO.3', 'Trust and good sense.'],
      ['PRO.15', 'Words that heal or harm.'],
      ['ECC.3', 'A time for everything.'],
      ['JAS.1', 'Trials, listening and doing.'],
      ['1CO.13', 'What love looks like.'],
    ]),
  },
]

export const findPathway = (id: string) => PATHWAYS.find((pathway) => pathway.id === id)
