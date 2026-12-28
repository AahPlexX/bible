import { Navigate } from 'react-router'
import { decodeRef, readerPath } from '../../bible/reference'
import { recordsOf, useLibrary } from '../../state/library'
import type { Records } from '../../state/records'
import { nextPlanReading } from '../plans/nextReading'
import { deviceId } from '../sync/position'

/** The next unread plan portion, else the newest bookmark, else the last place read. */
export function todaysDestination(records: Records, device: string): string {
  const portion = nextPlanReading(records)
  const planned = portion && decodeRef(portion.refs[0])
  if (planned) return readerPath(planned)
  const bookmark = recordsOf(records, 'bookmark').sort((a, b) => b.updatedAt - a.updatedAt)[0]
  const position = recordsOf(records, 'position').find((item) => item.device === device)
  const ref = decodeRef(bookmark?.ref ?? position?.ref ?? '')
  return readerPath(ref ?? { book: 'JHN', chapter: 1 })
}

export function TodayRedirect() {
  return <Navigate to={todaysDestination(useLibrary.getState().records, deviceId())} replace />
}
