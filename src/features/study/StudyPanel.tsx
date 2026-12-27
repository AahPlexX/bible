import { getBook } from '../../bible/books'
import { encodeRef, formatRef } from '../../bible/reference'
import { useUi, type Panel } from '../../state/ui'
import { Sheet } from '../../ui/Sheet'
import { NoteEditor } from '../annotate/NoteEditor'
import { OverviewPanel } from './OverviewPanel'
import { References } from './References'
import { Words } from './Words'

function title(panel: Panel): string {
  switch (panel.type) {
    case 'references':
      return `References · ${formatRef(panel.ref)}`
    case 'words':
      return `Original words · ${formatRef(panel.ref)}`
    case 'note':
      return `Note · ${formatRef(panel.ref)}`
    case 'overview':
      return `About ${getBook(panel.book).name}`
  }
}

function content(panel: Panel) {
  switch (panel.type) {
    case 'references':
      return <References key={encodeRef(panel.ref)} verse={panel.ref} />
    case 'words':
      return (
        <Words key={`${encodeRef(panel.ref)}${panel.word}`} verse={panel.ref} word={panel.word} />
      )
    case 'note':
      return (
        <NoteEditor
          key={panel.noteId ?? encodeRef(panel.ref)}
          passage={panel.ref}
          noteId={panel.noteId}
        />
      )
    case 'overview':
      return <OverviewPanel book={panel.book} />
  }
}

/** One companion panel: beside the text on wide screens, below it on narrow ones. */
export function StudyPanel() {
  const panel = useUi((state) => state.panel)
  if (!panel) return null
  return (
    <Sheet
      title={title(panel)}
      placement="side"
      modal={false}
      onClose={() => useUi.getState().openPanel(null)}
    >
      {content(panel)}
    </Sheet>
  )
}
