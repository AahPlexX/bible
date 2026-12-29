/** Which records a connection may carry. This is the privacy boundary for sharing. */
import type { LibraryRecord, RecordOf, Records } from '../../state/records'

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

type GroupRecord = RecordOf<'comment' | 'groupProgress' | 'question' | 'answer' | 'shared'>

const belongsTo = (record: LibraryRecord, groupId: string): record is GroupRecord =>
  (record.kind === 'comment' ||
    record.kind === 'groupProgress' ||
    record.kind === 'question' ||
    record.kind === 'answer' ||
    record.kind === 'shared') &&
  record.groupId === groupId

/**
 * Group members exchange only that group's posts, progress and explicitly shared
 * items. A peer can never overwrite a private record by reusing its id, and can only
 * change a group record whose author it also is. `withheld` lets a member keep some
 * records back, such as checkmarks.
 */
export function groupChannel(
  groupId: string,
  withheld: (record: LibraryRecord) => boolean = () => false,
): Channel {
  return {
    outgoing: (record) => belongsTo(record, groupId) && !withheld(record),
    incoming: (record, local) => {
      if (!belongsTo(record, groupId)) return false
      const mine = Object.hasOwn(local, record.id) ? local[record.id] : undefined
      return !mine || (belongsTo(mine, groupId) && mine.author === record.author)
    },
  }
}
