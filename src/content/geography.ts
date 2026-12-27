/** Hand-drawn, deliberately approximate ancient regions and travel routes. */
export type LonLat = [number, number]

export interface Region {
  name: string
  outline: LonLat[]
}

export const REGIONS: Region[] = [
  {
    name: 'Egypt',
    outline: [
      [29.5, 31.2],
      [32.3, 31.2],
      [32.8, 29.9],
      [33.5, 27],
      [34, 24],
      [31, 24],
      [30, 28.5],
      [29.5, 31.2],
    ],
  },
  {
    name: 'Canaan',
    outline: [
      [34.3, 31.3],
      [35.1, 33.1],
      [35.8, 33.2],
      [35.6, 31.8],
      [35.4, 31.0],
      [34.3, 31.3],
    ],
  },
  {
    name: 'Moab',
    outline: [
      [35.55, 31.75],
      [36.1, 31.75],
      [36.0, 30.9],
      [35.5, 30.9],
      [35.55, 31.75],
    ],
  },
  {
    name: 'Edom',
    outline: [
      [35.2, 30.9],
      [35.9, 30.9],
      [35.6, 29.6],
      [34.9, 29.6],
      [35.2, 30.9],
    ],
  },
  {
    name: 'Aram',
    outline: [
      [35.9, 33.0],
      [36.1, 36.5],
      [39.5, 36.3],
      [39, 33.5],
      [35.9, 33.0],
    ],
  },
  {
    name: 'Assyria',
    outline: [
      [40.5, 37.4],
      [44.8, 37.4],
      [45.3, 35],
      [42, 34.6],
      [40.5, 37.4],
    ],
  },
  {
    name: 'Babylonia',
    outline: [
      [42.5, 34],
      [45.5, 33.8],
      [48, 30.5],
      [46.5, 29.8],
      [43.5, 31.8],
      [42.5, 34],
    ],
  },
  {
    name: 'Persia',
    outline: [
      [48, 33],
      [54, 33],
      [57, 28],
      [51, 28],
      [48, 30.5],
      [48, 33],
    ],
  },
  {
    name: 'Asia',
    outline: [
      [26.5, 39.8],
      [30, 39.5],
      [30, 37],
      [27, 36.8],
      [26.5, 39.8],
    ],
  },
  {
    name: 'Galatia',
    outline: [
      [31, 40.3],
      [34.5, 40.3],
      [34, 37.8],
      [31.5, 38],
      [31, 40.3],
    ],
  },
  {
    name: 'Macedonia',
    outline: [
      [20.5, 41.5],
      [24.5, 41.2],
      [23.5, 40],
      [21, 39.8],
      [20.5, 41.5],
    ],
  },
  {
    name: 'Achaia',
    outline: [
      [21, 38.8],
      [23.8, 38.3],
      [23, 36.6],
      [21.5, 37],
      [21, 38.8],
    ],
  },
]

export interface Journey {
  id: string
  name: string
  reference: string
  stops: [string, number, number][]
}

export const JOURNEYS: Journey[] = [
  {
    id: 'abraham',
    name: 'Abraham’s journey',
    reference: 'GEN.12',
    stops: [
      ['Ur', 46.1, 30.96],
      ['Haran', 39.03, 36.87],
      ['Shechem', 35.28, 32.21],
      ['Bethel', 35.22, 31.93],
      ['Egypt', 31.25, 30.05],
      ['Hebron', 35.1, 31.53],
    ],
  },
  {
    id: 'exodus',
    name: 'The exodus (one proposed route)',
    reference: 'EXO.13',
    stops: [
      ['Rameses', 31.83, 30.8],
      ['Succoth', 32.1, 30.55],
      ['Marah', 32.95, 29.6],
      ['Mount Sinai', 33.97, 28.54],
      ['Kadesh-barnea', 34.42, 30.69],
      ['Mount Nebo', 35.73, 31.77],
      ['Jericho', 35.44, 31.87],
    ],
  },
  {
    id: 'jesus',
    name: 'Jesus’ last journey to Jerusalem',
    reference: 'LUK.9.51',
    stops: [
      ['Capernaum', 35.57, 32.88],
      ['Scythopolis', 35.5, 32.5],
      ['Jericho', 35.44, 31.87],
      ['Bethany', 35.26, 31.77],
      ['Jerusalem', 35.23, 31.78],
    ],
  },
  {
    id: 'paul1',
    name: 'Paul’s first journey',
    reference: 'ACT.13',
    stops: [
      ['Antioch', 36.17, 36.2],
      ['Salamis', 33.9, 35.18],
      ['Paphos', 32.41, 34.76],
      ['Perga', 30.85, 36.96],
      ['Pisidian Antioch', 31.19, 38.31],
      ['Iconium', 32.49, 37.87],
      ['Lystra', 32.34, 37.58],
      ['Derbe', 33.36, 37.35],
      ['Attalia', 30.7, 36.89],
      ['Antioch', 36.17, 36.2],
    ],
  },
  {
    id: 'paul2',
    name: 'Paul’s second journey',
    reference: 'ACT.15.36',
    stops: [
      ['Antioch', 36.17, 36.2],
      ['Derbe', 33.36, 37.35],
      ['Lystra', 32.34, 37.58],
      ['Troas', 26.16, 39.75],
      ['Philippi', 24.29, 41.01],
      ['Thessalonica', 22.94, 40.64],
      ['Berea', 22.2, 40.52],
      ['Athens', 23.73, 37.98],
      ['Corinth', 22.88, 37.91],
      ['Ephesus', 27.34, 37.94],
      ['Caesarea', 34.89, 32.5],
      ['Jerusalem', 35.23, 31.78],
    ],
  },
  {
    id: 'paul3',
    name: 'Paul’s third journey',
    reference: 'ACT.18.23',
    stops: [
      ['Antioch', 36.17, 36.2],
      ['Ephesus', 27.34, 37.94],
      ['Philippi', 24.29, 41.01],
      ['Corinth', 22.88, 37.91],
      ['Troas', 26.16, 39.75],
      ['Miletus', 27.28, 37.53],
      ['Tyre', 35.2, 33.27],
      ['Jerusalem', 35.23, 31.78],
    ],
  },
  {
    id: 'rome',
    name: 'Paul’s voyage to Rome',
    reference: 'ACT.27',
    stops: [
      ['Caesarea', 34.89, 32.5],
      ['Sidon', 35.37, 33.56],
      ['Myra', 29.98, 36.26],
      ['Fair Havens', 24.8, 34.93],
      ['Malta', 14.4, 35.95],
      ['Syracuse', 15.29, 37.07],
      ['Puteoli', 14.12, 40.82],
      ['Rome', 12.49, 41.89],
    ],
  },
]
