import { decodeRef, formatRef } from '../bible/reference'
import { SECTIONS } from './sections'

/** The browser tab title for a route, such as "John 3 · Bible". */
export function pageTitle(pathname: string): string {
  const [, section = '', book, chapter] = pathname.split('/')
  const ref = section === 'read' && book ? decodeRef(`${book}.${chapter}`) : undefined
  const name = ref ? formatRef(ref) : SECTIONS.find((item) => item.to === `/${section}`)?.label
  return name && section ? `${name} · Bible` : 'Bible'
}
