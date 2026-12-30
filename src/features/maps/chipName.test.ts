import { expect, it } from 'vitest'
import type { Place } from '../../bible/types'
import { chipName } from './chipName'

const place = (name: string): Place => ({
  id: name,
  name,
  names: [name.replace(/ \d+$/, '')],
  type: 'place',
  lon: 0,
  lat: 0,
  refs: [],
})

it('keeps the number when another place has the same name, and drops it when none does', () => {
  const places = [place('Ai 1'), place('Ai 3'), place('Ur 1'), place('Carmel')]
  expect(places.map((item) => chipName(item, places))).toEqual(['Ai 1', 'Ai 3', 'Ur', 'Carmel'])
})
