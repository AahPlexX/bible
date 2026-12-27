import { useState } from 'react'
import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react'
import { Link } from 'react-router'
import { decodeRef, formatRef, readerPath } from '../../bible/reference'
import { useLibrary, useRecords } from '../../state/library'
import type { RecordOf } from '../../state/records'
import { Button, IconButton } from '../../ui/Button'
import { Empty } from '../../ui/controls'

export function Bookmarks() {
  const bookmarks = useRecords('bookmark')
  const collections = useRecords('collection').sort((a, b) => a.name.localeCompare(b.name))
  const [name, setName] = useState('')
  const ids = new Set(collections.map((collection) => collection.id))

  const inCollection = (id?: string) =>
    bookmarks
      .filter((bookmark) =>
        id ? bookmark.collectionId === id : !ids.has(bookmark.collectionId ?? ''),
      )
      .sort((a, b) => a.order - b.order)

  const create = () => {
    useLibrary.getState().save({ kind: 'collection', name: name.trim() })
    setName('')
  }

  return (
    <>
      <form className="mb-5 flex gap-2" onSubmit={(event) => (event.preventDefault(), create())}>
        <label className="flex-1">
          <span className="sr-only">New collection name</span>
          <input
            className="field"
            placeholder="New collection, e.g. For hard days"
            value={name}
            maxLength={100}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <Button type="submit" disabled={!name.trim()}>
          Create
        </Button>
      </form>
      <Section title="Quick bookmarks" items={inCollection()} collections={collections} />
      {collections.map((collection) => (
        <Section
          key={collection.id}
          collection={collection}
          title={collection.name}
          items={inCollection(collection.id)}
          collections={collections}
        />
      ))}
    </>
  )
}

function Section({
  title,
  items,
  collections,
  collection,
}: {
  title: string
  items: RecordOf<'bookmark'>[]
  collections: RecordOf<'collection'>[]
  collection?: RecordOf<'collection'>
}) {
  const { save, remove } = useLibrary.getState()

  const rename = () => {
    const next = window.prompt('Rename collection', title)?.trim()
    if (next) save({ ...collection!, name: next.slice(0, 100) })
  }

  const swap = (index: number, step: 1 | -1) => {
    const [a, b] = [items[index], items[index + step]]
    save({ ...a, order: b.order })
    save({ ...b, order: a.order })
  }

  return (
    <section className="mb-6" aria-label={title}>
      <div className="mb-2 flex items-center gap-2">
        <h2 className="flex-1 text-lg font-semibold">{title}</h2>
        {collection && (
          <>
            <Button variant="ghost" onClick={rename}>
              Rename
            </Button>
            <Button
              variant="ghost"
              onClick={() =>
                window.confirm(`Delete “${title}”? Its bookmarks move to quick bookmarks.`) &&
                remove(collection.id)
              }
            >
              Delete
            </Button>
          </>
        )}
      </div>
      {!items.length && <Empty>Nothing saved here yet.</Empty>}
      <ul className="space-y-2">
        {items.map((bookmark, index) => {
          const ref = decodeRef(bookmark.ref)
          if (!ref) return null
          return (
            <li key={bookmark.id} className="card flex flex-wrap items-center gap-2 py-2">
              <Link className="min-w-32 flex-1 font-semibold underline" to={readerPath(ref)}>
                {formatRef(ref)}
              </Link>
              <label>
                <span className="sr-only">Collection for {formatRef(ref)}</span>
                <select
                  className="field w-40"
                  value={collection?.id ?? ''}
                  onChange={(event) =>
                    save({ ...bookmark, collectionId: event.target.value || undefined })
                  }
                >
                  <option value="">Quick bookmarks</option>
                  {collections.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.name}
                    </option>
                  ))}
                </select>
              </label>
              <IconButton
                label={`Move ${formatRef(ref)} up`}
                disabled={index === 0}
                onClick={() => swap(index, -1)}
              >
                <ArrowUp aria-hidden="true" className="size-4" />
              </IconButton>
              <IconButton
                label={`Move ${formatRef(ref)} down`}
                disabled={index === items.length - 1}
                onClick={() => swap(index, 1)}
              >
                <ArrowDown aria-hidden="true" className="size-4" />
              </IconButton>
              <IconButton label={`Remove ${formatRef(ref)}`} onClick={() => remove(bookmark.id)}>
                <Trash2 aria-hidden="true" className="size-4" />
              </IconButton>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
