/** A group travels as a link; everything after "#" stays in the browser. */
import { findPlan } from '../../content/plans'
import { fromBase64Url, toBase64Url } from '../../state/base64url'
import { recordSchema, type RecordOf } from '../../state/records'

type Group = RecordOf<'group'>

export function encodeInvite({ id, name, secret, planId, startDate }: Group): string {
  const json = JSON.stringify({ id, name, secret, planId, startDate })
  return toBase64Url(new TextEncoder().encode(json))
}

export function decodeInvite(data: string): Group | undefined {
  try {
    const json = new TextDecoder().decode(fromBase64Url(data))
    const result = recordSchema.safeParse({
      ...(JSON.parse(json) as object),
      kind: 'group',
      updatedAt: Date.now(),
    })
    const group = result.success ? (result.data as Group) : undefined
    // An invite may only create a group record, never replace one of another kind.
    return group?.id.startsWith('group:') && findPlan(group.planId) ? group : undefined
  } catch {
    return undefined
  }
}
