import { Navigate } from 'react-router'
import { decodeRef, readerPath } from '../../bible/reference'
import { recordsOf, useLibrary } from '../../state/library'
import type { Records } from '../../state/records'
import { PLANS } from '../../content/plans'
import { deviceId } from '../sync/position'

/** The next unread plan portion, else the newest bookmark, else the last place read. */
export function todaysDestination(records: Records, device: string): string {
  const done = recordsOf(records, 'planDone')
  const plans = [...PLANS, ...recordsOf(records, 'customPlan')]
  for (const active of recordsOf(records, 'plan')) {
    const days = plans.find((plan) => plan.id === active.planId)?.days
    const next = days?.findIndex(
      (_, day) => !done.some((item) => item.planId === active.planId && item.day === day),
    )
    const ref = days && next !== undefined && next >= 0 ? decodeRef(days[next][0]) : undefined
    if (ref) return readerPath(ref)
  }
  const bookmark = recordsOf(records, 'bookmark').sort((a, b) => b.updatedAt - a.updatedAt)[0]
  const position = recordsOf(records, 'position').find((item) => item.device === device)
  const ref = decodeRef(bookmark?.ref ?? position?.ref ?? '')
  return readerPath(ref ?? { book: 'JHN', chapter: 1 })
}

export function TodayRedirect() {
  return <Navigate to={todaysDestination(useLibrary.getState().records, deviceId())} replace />
}
