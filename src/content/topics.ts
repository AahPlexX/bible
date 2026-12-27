/** Curated passages grouped by theme and subtopic. */
export interface Topic {
  id: string
  name: string
  subtopics: { name: string; refs: string[] }[]
}

const topic = (id: string, name: string, subtopics: Record<string, string>): Topic => ({
  id,
  name,
  subtopics: Object.entries(subtopics).map(([subtopic, refs]) => ({
    name: subtopic,
    refs: refs.split(' '),
  })),
})

export const TOPICS: Topic[] = [
  topic('anxiety', 'Worry and fear', {
    'When anxious': 'PHP.4.6-7 MAT.6.25-34 1PE.5.6-7 PSA.94.18-19',
    'When afraid': 'ISA.41.10 PSA.56.3-4 2TI.1.7 JOS.1.9',
    'Finding rest': 'MAT.11.28-30 PSA.23.1-3 JHN.14.27 ISA.26.3-4',
  }),
  topic('grief', 'Grief and suffering', {
    'Comfort in loss': 'PSA.34.18 MAT.5.4 2CO.1.3-4 REV.21.3-4',
    'Honest lament': 'PSA.13.1-6 LAM.3.19-24 JOB.3.20-26 PSA.42.9-11',
    Endurance: 'ROM.5.3-5 JAS.1.2-4 ROM.8.18-28 1PE.4.12-13',
  }),
  topic('hope', 'Hope', {
    'God’s plans': 'JER.29.11-13 ROM.15.13 PRO.3.5-6',
    'Waiting well': 'ISA.40.28-31 PSA.27.13-14 PSA.130.5-7 ROM.8.24-25',
    'New creation': 'ISA.65.17-19 REV.21.1-5 2PE.3.13',
  }),
  topic('love', 'Love and relationships', {
    'The nature of love': '1CO.13.4-7 1JN.4.7-12 ROM.12.9-10',
    Friendship: 'PRO.17.17 ECC.4.9-12 JHN.15.12-15 1SA.18.1-3',
    Marriage: 'GEN.2.23-24 EPH.5.21-33 SNG.8.6-7',
    Family: 'DEU.6.5-7 EPH.6.1-4 PSA.127.3-5 PRO.22.6',
    'Loving enemies': 'MAT.5.43-48 ROM.12.17-21 LUK.6.27-36',
  }),
  topic('forgiveness', 'Forgiveness', {
    'Being forgiven': 'PSA.103.8-12 1JN.1.8-9 ISA.1.18 PSA.51.1-12',
    'Forgiving others': 'MAT.18.21-22 EPH.4.31-32 COL.3.12-14 GEN.50.19-21',
    Returning: 'LUK.15.17-24 HOS.14.1-4 JOL.2.12-13',
  }),
  topic('faith', 'Faith and doubt', {
    'What faith is': 'HEB.11.1-6 ROM.10.9-11 EPH.2.8-10',
    'Living faith': 'JAS.2.14-18 GAL.5.6 MAT.7.24-27',
    'When doubting': 'MRK.9.23-24 JHN.20.24-29 HAB.1.2-4 PSA.73.1-3',
  }),
  topic('wisdom', 'Wisdom and decisions', {
    'Seeking wisdom': 'JAS.1.5 PRO.2.1-6 1KI.3.7-12',
    Guidance: 'PSA.119.105 PSA.32.8 ISA.30.21 ROM.12.1-2',
    Speech: 'PRO.15.1-4 JAS.3.5-10 EPH.4.29 PRO.18.21',
  }),
  topic('work', 'Work, money and rest', {
    Work: 'COL.3.23-24 GEN.2.15 ECC.9.10 2TH.3.10-12',
    Money: '1TI.6.6-10 MAT.6.19-21 PRO.11.24-25 HEB.13.5',
    Rest: 'EXO.20.8-11 MRK.2.27 PSA.127.1-2 HEB.4.9-11',
  }),
  topic('justice', 'Justice and mercy', {
    'Caring for the poor': 'PRO.19.17 ISA.58.6-10 MAT.25.34-40 DEU.15.7-11',
    'Acting justly': 'MIC.6.8 AMO.5.21-24 ZEC.7.9-10',
    'Welcoming strangers': 'LEV.19.33-34 LUK.10.30-37 HEB.13.1-2',
  }),
  topic('god', 'Who God is', {
    Creator: 'GEN.1.1-5 PSA.19.1-4 COL.1.15-17',
    Shepherd: 'PSA.23 EZK.34.11-16 JHN.10.11-15',
    Faithful: 'DEU.7.9 LAM.3.22-23 2TI.2.13',
  }),
  topic('jesus', 'The life of Jesus', {
    Birth: 'MIC.5.2 LUK.2.1-20 MAT.1.18-25',
    Teaching: 'MAT.5.1-12 MAT.6.9-13 MAT.22.36-40',
    'Death and resurrection': 'ISA.53.3-6 LUK.23.33-47 LUK.24.1-12 1CO.15.3-8',
  }),
]
