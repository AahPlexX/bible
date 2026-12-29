/** A study pack that travels entirely inside its link. */
import { z } from 'zod'
import { fromBase64Url, toBase64Url } from '../../state/base64url'

const bundleSchema = z.object({
  name: z.string().min(1).max(200),
  intro: z.string().max(5000),
  items: z
    .array(z.object({ ref: z.string().max(40), note: z.string().max(5000).optional() }))
    .max(300),
  /** Passages per day when the pack doubles as a reading plan. */
  perDay: z.number().int().min(1).max(10).optional(),
})

export type Bundle = z.infer<typeof bundleSchema>

/** Limits on untrusted links, including how far they may expand. */
const MAX_LINK = 60_000
const MAX_BYTES = 500_000

async function through(bytes: Uint8Array<ArrayBuffer>, stream: ReadableWritablePair) {
  const piped = new Blob([bytes]).stream().pipeThrough(stream) as ReadableStream<Uint8Array>
  const reader = piped.getReader()
  const chunks: Uint8Array<ArrayBuffer>[] = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.length
    if (size > MAX_BYTES) throw new Error('Too large')
    chunks.push(new Uint8Array(value))
  }
  return new Uint8Array(await new Blob(chunks).arrayBuffer())
}

export async function encodeBundle(bundle: Bundle): Promise<string> {
  const json = new TextEncoder().encode(JSON.stringify(bundle))
  return toBase64Url(await through(json, new CompressionStream('deflate-raw')))
}

export async function decodeBundle(data: string): Promise<Bundle | undefined> {
  if (!data || data.length > MAX_LINK) return undefined
  try {
    const bytes = await through(fromBase64Url(data), new DecompressionStream('deflate-raw'))
    const result = bundleSchema.safeParse(JSON.parse(new TextDecoder().decode(bytes)))
    return result.success ? result.data : undefined
  } catch {
    return undefined
  }
}

const TOO_LARGE =
  'This cannot be shared as a link. It needs a name, and must stay within 300 passages and 5000 characters per note or intro.'

/** Copies a link to the pack and returns a message saying how it went. */
export async function copyBundleLink(bundle: Bundle): Promise<string> {
  // The same rules the receiving side applies, so a link that is copied always opens.
  if (!bundleSchema.safeParse(bundle).success) return TOO_LARGE
  let data: string
  try {
    data = await encodeBundle(bundle)
  } catch {
    return TOO_LARGE
  }
  if (data.length > MAX_LINK) return TOO_LARGE
  const link = `${location.origin}${location.pathname}#/bundle?d=${data}`
  try {
    await navigator.clipboard.writeText(link)
    return 'Link copied. Anyone with it can see what is inside.'
  } catch {
    window.prompt('Copy this link', link)
    return 'Copy the link to share it.'
  }
}
