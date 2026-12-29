/** The visitor's own data, by category, as a restorable file or a readable document. */
import type { TranslationId } from '../../bible/data'
import { loadPassage, plainText } from '../../bible/passage'
import { decodeRef, formatRef, type Ref } from '../../bible/reference'
import type { Kind, LibraryRecord, Records } from '../../state/records'
import { recordRef } from '../annotate/Highlights'

export const CATEGORIES: { id: string; label: string; kinds: Kind[] }[] = [
  { id: 'notes', label: 'Notes and reflections', kinds: ['note'] },
  { id: 'highlights', label: 'Highlights', kinds: ['highlight'] },
  { id: 'bookmarks', label: 'Bookmarks and collections', kinds: ['bookmark', 'collection'] },
  { id: 'prayers', label: 'Prayer journal', kinds: ['prayer'] },
  { id: 'lessons', label: 'Lessons and diagrams', kinds: ['lesson', 'diagram'] },
  {
    id: 'habits',
    label: 'Plans, memory verses, dates and reading map',
    kinds: ['plan', 'planDone', 'customPlan', 'memory', 'visit', 'milestone'],
  },
  { id: 'settings', label: 'Settings and profiles', kinds: ['settings', 'profile', 'position'] },
  {
    id: 'groups',
    label: 'Groups and shared items',
    kinds: ['group', 'comment', 'groupProgress', 'question', 'answer', 'shared'],
  },
]

export function selectRecords(records: Records, categories: string[]): LibraryRecord[] {
  const kinds = new Set(
    CATEGORIES.filter((category) => categories.includes(category.id)).flatMap(
      (category) => category.kinds,
    ),
  )
  return Object.values(records).filter((record) => kinds.has(record.kind))
}

const date = (time: number) => {
  const value = new Date(time)
  return Number.isNaN(value.getTime()) ? '' : value.toISOString().slice(0, 10)
}

/** A passage could not be loaded, usually because this device is offline. */
export class VerseUnavailable extends Error {}

/** A Markdown document that opens in any text editor. Deleted items are left out. */
export async function readableDocument(
  records: LibraryRecord[],
  translation: TranslationId,
): Promise<string> {
  const live = records.filter((record) => !record.deleted)
  const of = <K extends Kind>(kind: K) =>
    live.filter((record): record is Extract<LibraryRecord, { kind: K }> => record.kind === kind)
  const quote = async (ref: Ref) => {
    const verses = await loadPassage(translation, ref).catch(() => {
      throw new VerseUnavailable()
    })
    return `> ${plainText(verses) || formatRef(ref)}`
  }
  const lines: string[] = [`# My Bible study archive`, `Exported ${date(Date.now())}`]
  const section = (title: string, items: string[]) => {
    if (items.length) lines.push(`## ${title}`, ...items)
  }

  section(
    'Notes',
    await Promise.all(
      of('note').map(async (note) =>
        [
          `### ${formatRef(recordRef(note))} (${date(note.createdAt ?? note.updatedAt)})`,
          await quote(recordRef(note)),
          note.prompt && `*${note.prompt}*`,
          note.text,
        ]
          .filter(Boolean)
          .join('\n\n'),
      ),
    ),
  )
  section(
    'Highlights',
    await Promise.all(
      of('highlight').map(
        async (item) =>
          `### ${formatRef(recordRef(item))} (${item.color}${item.label ? `, ${item.label}` : ''})\n\n${await quote(recordRef(item))}`,
      ),
    ),
  )
  const names = new Map(of('collection').map((item) => [item.id, item.name]))
  section(
    'Bookmarks',
    of('bookmark').map((bookmark) => {
      const ref = decodeRef(bookmark.ref)
      const list = names.get(bookmark.collectionId ?? '') ?? 'Quick bookmarks'
      return `- ${ref ? formatRef(ref) : bookmark.ref} (${list})${bookmark.note ? `: ${bookmark.note}` : ''}`
    }),
  )
  section(
    'Prayer journal',
    of('prayer').map((prayer) =>
      [
        `### ${prayer.category} (${date(prayer.createdAt ?? prayer.updatedAt)})`,
        prayer.text,
        prayer.refs
          .flatMap((ref) => decodeRef(ref) ?? [])
          .map(formatRef)
          .join('; '),
        ...prayer.followUps.map(
          (item) => `- ${date(item.at)}${item.milestone ? ' (milestone)' : ''}: ${item.text}`,
        ),
      ]
        .filter(Boolean)
        .join('\n\n'),
    ),
  )
  section(
    'Lessons',
    of('lesson').map((lesson) =>
      [
        `### ${lesson.title}`,
        ...lesson.blocks.map((block) => {
          const ref = decodeRef(block.ref ?? '')
          if (block.type === 'heading') return `#### ${block.text}`
          return ref ? `**${formatRef(ref)}** ${block.text}` : `- ${block.text}`
        }),
      ].join('\n\n'),
    ),
  )
  section(
    'Diagrams',
    of('diagram').map((diagram) => {
      const ref = decodeRef(diagram.ref)
      return [
        `### ${ref ? formatRef(ref) : diagram.ref}`,
        '```',
        ...diagram.lines.map(
          (line) =>
            `${'    '.repeat(line.indent)}${line.relation ? `[${line.relation}] ` : ''}${line.text}`,
        ),
        '```',
      ].join('\n')
    }),
  )
  return lines.join('\n\n')
}
