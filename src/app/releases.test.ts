import { expect, test } from 'vitest'
import pkg from '../../package.json'
import { RELEASES, releasesSince } from './releases'

test('the newest release notes match the app version', () => {
  expect(RELEASES[0].version).toBe(pkg.version)
})

test('lists only what a visitor has not seen', () => {
  const releases = ['3', '2', '1'].map((version) => ({ version, changes: [] }))
  const versions = (seen: string | null) => releasesSince(seen, releases).map((r) => r.version)
  expect(versions('3')).toEqual([])
  expect(versions('1')).toEqual(['3', '2'])
  expect(versions(null)).toEqual(['3'])
})
