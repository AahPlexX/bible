import { afterEach, expect, it, vi } from 'vitest'
import { savePack, type Pack } from './packs'

afterEach(() => vi.unstubAllGlobals())

it('stops every download after one file fails, and reports no progress after that', async () => {
  vi.stubGlobal('caches', {
    open: async () => ({ match: async () => undefined, put: async () => undefined }),
  })
  const fetchFile = vi.fn(
    async (url: string) => new Response(null, { status: url.endsWith('/f39.json') ? 503 : 200 }),
  )
  vi.stubGlobal('fetch', fetchFile)
  const pack: Pack = {
    id: 'test',
    name: 'Test',
    detail: '',
    files: Array.from({ length: 40 }, (_, index) => `f${index}.json`),
  }
  const progress: number[] = []

  await expect(savePack(pack, (done) => progress.push(done))).rejects.toThrow('503 for f39.json')
  const reported = progress.length
  const fetched = fetchFile.mock.calls.length
  await new Promise((resolve) => setTimeout(resolve, 10))

  expect(progress).toHaveLength(reported)
  expect(fetchFile.mock.calls).toHaveLength(fetched)
  expect(fetched).toBeLessThan(40)
})
