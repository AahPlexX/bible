import { encodeRef, type Ref } from '../../bible/reference'
import { newId, useLibrary } from '../../state/library'

/** A per-browser id, used only to tell this device's reading position from another's. */
export function deviceId(): string {
  let id = localStorage.getItem('bible-device')
  if (!id) {
    id = newId()
    localStorage.setItem('bible-device', id)
  }
  return id
}

export function savePosition(ref: Ref) {
  const { book, chapter } = ref
  useLibrary.getState().save({
    id: `position:${deviceId()}`,
    kind: 'position',
    ref: encodeRef({ book, chapter }),
    device: deviceId(),
  })
}
