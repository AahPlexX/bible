/** Converting between saved records and shareable packs. */
import { decodeRef, encodeRef, formatRef } from '../../bible/reference'
import { newId, recordsOf, useLibrary, type Draft } from '../../state/library'
import type { Records } from '../../state/records'
import { spread } from '../../content/plans'
import { toIsoDate } from '../plans/schedule'
import { recordRef } from '../annotate/Highlights'
import type { Shareable } from '../privacy/publish'
import type { Bundle } from './bundle'

/** Limits are checked when the link is made, by copyBundleLink. */
export function bundleFor(records: Records, item: Shareable, perDay?: number): Bundle {
  if (item.kind === 'note') {
    const ref = recordRef(item)
    return {
      name: `A note on ${formatRef(ref)}`,
      intro: '',
      items: [{ ref: encodeRef(ref), note: item.text }],
    }
  }
  const items = recordsOf(records, 'bookmark')
    .filter((bookmark) => bookmark.collectionId === item.id)
    .sort((a, b) => a.order - b.order)
    .map((bookmark) => ({ ref: bookmark.ref, note: bookmark.note }))
  return { name: item.name, intro: item.intro ?? '', items, perDay }
}

/** Adds an editable copy of a pack to the visitor's own library. */
export function importBundle(bundle: Bundle, asPlan: boolean) {
  const { save, saveAll } = useLibrary.getState()
  const items = bundle.items.filter((item) => decodeRef(item.ref))
  const collectionId = save({ kind: 'collection', name: bundle.name, intro: bundle.intro })
  saveAll(
    items.map((item, order): Draft => ({
      kind: 'bookmark',
      collectionId,
      ref: item.ref,
      note: item.note,
      order,
    })),
  )
  if (!asPlan || !items.length) return

  const planId = `custom-${newId()}`
  save({
    id: planId,
    kind: 'customPlan',
    name: bundle.name,
    description: bundle.intro,
    days: spread(
      items.map((item) => item.ref),
      Math.ceil(items.length / (bundle.perDay ?? 1)),
    ),
  })
  save({
    id: `plan:${planId}`,
    kind: 'plan',
    planId,
    startDate: toIsoDate(new Date()),
    daysPerWeek: 7,
  })
}
