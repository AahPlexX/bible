import { useSearchParams } from 'react-router'
import { Choices } from '../../ui/controls'
import { Bookmarks } from './Bookmarks'
import { Highlights } from './Highlights'
import { Notebook } from './Notebook'

type Tab = 'bookmarks' | 'highlights' | 'notes'

export function LibraryPage() {
  const [params, setParams] = useSearchParams()
  const tab = (params.get('tab') as Tab) || 'bookmarks'

  return (
    <div className="page">
      <h1 className="page-title">My library</h1>
      <div className="mb-5">
        <Choices
          label="Show"
          hideLabel
          value={tab}
          onChange={(value) => setParams({ tab: value }, { replace: true })}
          options={[
            { value: 'bookmarks', label: 'Bookmarks' },
            { value: 'highlights', label: 'Highlights' },
            { value: 'notes', label: 'Notes' },
          ]}
        />
      </div>
      {tab === 'bookmarks' && <Bookmarks />}
      {tab === 'highlights' && <Highlights />}
      {tab === 'notes' && <Notebook />}
    </div>
  )
}
