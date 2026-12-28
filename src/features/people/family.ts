import type { Person } from '../../bible/types'

export interface FamilyRow {
  label: string
  ids: string[]
  /** Relationship to the person in focus, where the row mixes several. */
  roles: Record<string, string>
}

/** Up to five generations around one person, skipping empty ones. */
export function familyRows(id: string, people: Record<string, Person>): FamilyRow[] {
  const unique = (ids: (string | undefined)[]) => [
    ...new Set(ids.filter((other): other is string => Boolean(other && people[other]))),
  ]
  const self = people[id]
  const parents = unique([self.father, self.mother])
  const children = unique(self.children ?? [])

  const roles: Record<string, string> = {}
  for (const other of self.siblings ?? []) roles[other] = 'sibling'
  for (const other of self.partners ?? []) roles[other] = 'partner'

  const rows: FamilyRow[] = [
    {
      label: 'Grandparents',
      ids: unique(parents.flatMap((parent) => [people[parent].father, people[parent].mother])),
      roles: {},
    },
    { label: 'Parents', ids: parents, roles: {} },
    {
      label: 'Same generation',
      ids: unique([...(self.siblings ?? []), id, ...(self.partners ?? [])]),
      roles,
    },
    { label: 'Children', ids: children, roles: {} },
    {
      label: 'Grandchildren',
      ids: unique(children.flatMap((child) => people[child].children ?? [])),
      roles: {},
    },
  ]
  return rows.filter((row) => row.ids.length)
}
