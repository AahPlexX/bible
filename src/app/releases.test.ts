import { expect, test } from 'vitest'
import pkg from '../../package.json'
import { LATEST } from './releases'

test('the release notes match the app version', () => {
  expect(LATEST.version).toBe(pkg.version)
})
