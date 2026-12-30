import { expect, test } from 'vitest'
import { pageTitle } from './pageTitle'

test('names the page from the route', () => {
  expect(pageTitle('/')).toBe('Bible')
  expect(pageTitle('/read/JHN/3/16')).toBe('John 3 · Bible')
  expect(pageTitle('/plans')).toBe('Plans · Bible')
  expect(pageTitle('/nowhere')).toBe('Bible')
})
