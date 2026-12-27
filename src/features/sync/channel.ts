/** Which records a connection may carry. This is the privacy boundary for sharing. */
import type { LibraryRecord, Records } from '../../state/records'

export interface Channel {
  /** Records this side is willing to send. */
  outgoing: (record: LibraryRecord) => boolean
  /** Records this side will accept, given what it already holds. */
  incoming: (record: LibraryRecord, local: Records) => boolean
}

/** A visitor's own devices share everything. */
export const ownDevices: Channel = {
  outgoing: () => true,
  incoming: () => true,
}

const belongsTo = (record: LibraryRecord, groupId: string) =>
  (record.kind === 'comment' || record.kind === 'groupProgress') && record.groupId === groupId

/**
 * Group members exchange only that group's comments and progress. A peer can never
 * overwrite a private record by reusing its id.
 */
export function groupChannel(groupId: string): Channel {
  return {
    outgoing: (record) => belongsTo(record, groupId),
    incoming: (record, local) =>
      belongsTo(record, groupId) && (!local[record.id] || belongsTo(local[record.id], groupId)),
  }
}
