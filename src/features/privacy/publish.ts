/**
 * Nothing is shared unless the visitor says so. Choosing a group keeps a copy of the
 * item in that group up to date; choosing private again withdraws the copy.
 */
import { decodeRef, formatRef } from '../../bible/reference'
import { recordsOf, useLibrary, type Draft } from '../../state/library'
import { recordSchema, type RecordOf, type Records } from '../../state/records'
import { getSettings } from '../../state/settings'

export type Shareable = RecordOf<'note'> | RecordOf<'collection'>

export const sharedId = (groupId: string, itemId: string) => `shared:${groupId}:${itemId}`

function copyOf(item: Shareable, records: Records) {
  if (item.kind === 'note')
    return {
      ref: `${item.book}.${item.chapter}.${item.from}${item.to > item.from ? `-${item.to}` : ''}`,
      text: item.text,
    }
  const passages = recordsOf(records, 'bookmark')
    .filter((bookmark) => bookmark.collectionId === item.id)
    .sort((a, b) => a.order - b.order)
    .flatMap((bookmark) => {
      const ref = decodeRef(bookmark.ref)
      return ref ? formatRef(ref) : []
    })
  return { ref: '', text: [item.name, item.intro, passages.join('; ')].filter(Boolean).join('\n') }
}

/** Whether a group copy of this item is within the limits members enforce on receipt. */
export function fitsGroup(item: Shareable, records: Records): boolean {
  return recordSchema.safeParse({
    id: 'shared:check',
    kind: 'shared',
    groupId: 'check',
    author: 'check',
    updatedAt: 0,
    ...copyOf(item, records),
  }).success
}

/**
 * The shared copies that should exist for this device's items, and those to withdraw.
 * `isLive` says whether a group is still one this device belongs to.
 */
export function planCopies(
  records: Records,
  author: string,
  isLive: (groupId: string) => boolean = () => true,
) {
  const save: Draft[] = []
  const remove: string[] = []
  const wanted = new Set<string>()
  const items = Object.values(records).filter(
    (record): record is Shareable => record.kind === 'note' || record.kind === 'collection',
  )

  for (const item of items) {
    if (item.deleted || item.visibility?.to !== 'group') continue
    const { groupId } = item.visibility
    if (!isLive(groupId) || !fitsGroup(item, records)) continue
    const id = sharedId(groupId, item.id)
    wanted.add(id)
    const copy = copyOf(item, records)
    const existing = records[id]
    const current =
      existing?.kind === 'shared' &&
      !existing.deleted &&
      existing.text === copy.text &&
      existing.ref === copy.ref
    // Members accept changes only from the author who first shared the item, so keep that name.
    if (!current)
      save.push({
        id,
        kind: 'shared',
        groupId,
        author: existing?.kind === 'shared' ? existing.author : author,
        ...copy,
      })
  }

  const ownIds = new Set(items.map((item) => item.id))
  for (const shared of recordsOf(records, 'shared')) {
    const itemId = shared.id.slice(`shared:${shared.groupId}:`.length)
    if (ownIds.has(itemId) && !wanted.has(shared.id)) remove.push(shared.id)
  }
  return { save, remove }
}

function publish() {
  const { records, saveAll, remove } = useLibrary.getState()
  const isLive = (groupId: string) =>
    records[groupId]?.kind === 'group' && !records[groupId].deleted
  const plan = planCopies(records, getSettings().displayName || 'A member', isLive)
  if (plan.save.length) saveAll(plan.save)
  if (plan.remove.length) remove(...plan.remove)
}

/** Keeps shared copies in step with later edits and deletions. */
export function watchShared() {
  publish()
  // Saving a copy re-enters here once, finds nothing left to do, and stops.
  return useLibrary.subscribe(publish)
}
