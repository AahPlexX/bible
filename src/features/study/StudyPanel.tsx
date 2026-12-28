import { getBook } from '../../bible/books'
import { encodeRef, formatRef } from '../../bible/reference'
import { useUi, type Panel } from '../../state/ui'
import { Sheet } from '../../ui/Sheet'
import { NoteEditor } from '../annotate/NoteEditor'
import { EchoView } from '../echoes/EchoView'
import { AskPanel } from '../groups/Questions'
import { MemoriesPanel } from '../memories/MemoriesPanel'
import { PersonPanel } from '../people/PersonPanel'
import { OverviewPanel } from './OverviewPanel'
import { References } from './References'
import { Words } from './Words'

function describe(panel: Panel): { title: string; content: React.ReactNode } {
  switch (panel.type) {
    case 'references':
      return {
        title: `References · ${formatRef(panel.ref)}`,
        content: <References key={encodeRef(panel.ref)} verse={panel.ref} />,
      }
    case 'words':
      return {
        title: `Original words · ${formatRef(panel.ref)}`,
        content: (
          <Words key={`${encodeRef(panel.ref)}${panel.word}`} verse={panel.ref} word={panel.word} />
        ),
      }
    case 'note':
      return {
        title: `Note · ${formatRef(panel.ref)}`,
        content: (
          <NoteEditor
            key={panel.noteId ?? encodeRef(panel.ref)}
            passage={panel.ref}
            noteId={panel.noteId}
            dictate={panel.dictate}
          />
        ),
      }
    case 'overview':
      return {
        title: `About ${getBook(panel.book).name}`,
        content: <OverviewPanel book={panel.book} />,
      }
    case 'person':
      return { title: 'Person', content: <PersonPanel key={panel.id} id={panel.id} /> }
    case 'memories':
      return {
        title: `Then and now · ${formatRef(panel.ref)}`,
        content: <MemoriesPanel passage={panel.ref} />,
      }
    case 'echo':
      return {
        title: `Quotation and echo · ${formatRef(panel.ref)}`,
        content: <EchoView key={encodeRef(panel.ref)} verse={panel.ref} />,
      }
    case 'ask':
      return {
        title: `Questions · ${formatRef(panel.ref)}`,
        content: <AskPanel key={encodeRef(panel.ref)} verse={panel.ref} />,
      }
  }
}

/** One companion panel: beside the text on wide screens, below it on narrow ones. */
export function StudyPanel() {
  const panel = useUi((state) => state.panel)
  if (!panel) return null
  const { title, content } = describe(panel)
  // Two passages side by side need more room than the column beside the text.
  const comparison = panel.type === 'echo'
  return (
    <Sheet
      placement={comparison ? 'center' : 'side'}
      modal={comparison}
      title={title}
      onClose={() => useUi.getState().openPanel(null)}
    >
      {content}
    </Sheet>
  )
}
