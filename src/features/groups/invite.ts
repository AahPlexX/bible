/** A group travels as a link; everything after "#" stays in the browser. */
import { findPlan } from '../../content/plans'
import { recordSchema, type RecordOf } from '../../state/records'

type Group = RecordOf<'group'>

export function encodeInvite({ id, name, secret, planId, startDate }: Group): string {
  const json = JSON.stringify({ id, name, secret, planId, startDate })
  const binary = String.fromCharCode(...new TextEncoder().encode(json))
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
}

export function decodeInvite(data: string): Group | undefined {
  try {
    const binary = atob(data.replaceAll('-', '+').replaceAll('_', '/'))
    const json = new TextDecoder().decode(Uint8Array.from(binary, (char) => char.charCodeAt(0)))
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
