import { useState } from 'react'
import { ArrowDown, ArrowUp, Share2, Trash2 } from 'lucide-react'
import { Link } from 'react-router'
import { decodeRef, formatRef, readerPath } from '../../bible/reference'
import { removeWithUndo, useLibrary, useRecords } from '../../state/library'
import type { RecordOf } from '../../state/records'
import { useUi } from '../../state/ui'
import { Button, IconButton } from '../../ui/Button'
import { Empty } from '../../ui/controls'
import { copyBundleLink } from '../bundles/bundle'
import { bundleFor } from '../bundles/fromRecords'
import { VisibilityControl } from '../privacy/VisibilityControl'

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
    if (!name.trim()) return useUi.getState().notify('Type a name for the collection first.')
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
        <Button type="submit">Create</Button>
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
  const { remove, save } = useLibrary.getState()

  const rename = () => {
    const next = window.prompt('Rename collection', title)?.trim()
    if (next) save({ ...collection!, name: next.slice(0, 100) })
  }

  return (
    <section className="mb-6" aria-label={title}>
      <div className="mb-2 flex items-center gap-2">
        <h2 className="flex-1 text-lg font-semibold">{title}</h2>
        {collection && (
          <>
            <Button variant="ghost" aria-label={`Rename ${title}`} onClick={rename}>
              Rename
            </Button>
            <Button
              aria-label={`Delete ${title}`}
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
      {!items.length && (
        <Empty>
          {collection
            ? 'Nothing saved here yet.'
            : 'Select a verse while reading, then choose Bookmark.'}
        </Empty>
      )}
      <ul className="space-y-2">
        {items.map((bookmark, index) => (
          <Item
            key={bookmark.id}
            bookmark={bookmark}
            collections={collections}
            previous={items[index - 1]}
            next={items[index + 1]}
          />
        ))}
      </ul>
      {collection && <SharePack collection={collection} empty={!items.length} />}
    </section>
  )
}

function Item({
  bookmark,
  collections,
  previous,
  next,
}: {
  bookmark: RecordOf<'bookmark'>
  collections: RecordOf<'collection'>[]
  previous?: RecordOf<'bookmark'>
  next?: RecordOf<'bookmark'>
}) {
  const { save } = useLibrary.getState()
  const ref = decodeRef(bookmark.ref)
  if (!ref) return null
  const inCollection = collections.some((item) => item.id === bookmark.collectionId)

  const swap = (other: RecordOf<'bookmark'>) => {
    save({ ...bookmark, order: other.order })
    save({ ...other, order: bookmark.order })
  }

  return (
    <li className="card flex flex-wrap items-center gap-2 py-2">
      <Link className="min-w-32 flex-1 font-semibold underline" to={readerPath(ref)}>
        {formatRef(ref)}
      </Link>
      <label>
        <span className="sr-only">Collection for {formatRef(ref)}</span>
        <select
          className="field w-40"
          value={inCollection ? bookmark.collectionId : ''}
          onChange={(event) => save({ ...bookmark, collectionId: event.target.value || undefined })}
        >
          <option value="">Quick bookmarks</option>
          {collections.map((option) => (
            <option key={option.id} value={option.id}>
              {option.name}
            </option>
          ))}
        </select>
      </label>
      {/* aria-disabled keeps focus on the button after the move that disables it. */}
      <IconButton
        label={`Move ${formatRef(ref)} up`}
        aria-disabled={!previous}
        className="aria-disabled:opacity-40"
        onClick={() => previous && swap(previous)}
      >
        <ArrowUp aria-hidden="true" className="size-4" />
      </IconButton>
      <IconButton
        label={`Move ${formatRef(ref)} down`}
        aria-disabled={!next}
        className="aria-disabled:opacity-40"
        onClick={() => next && swap(next)}
      >
        <ArrowDown aria-hidden="true" className="size-4" />
      </IconButton>
      <IconButton
        label={`Remove ${formatRef(ref)}`}
        onClick={() => removeWithUndo(`Removed bookmark on ${formatRef(ref)}`, bookmark.id)}
      >
        <Trash2 aria-hidden="true" className="size-4" />
      </IconButton>
      {inCollection && (
        <label className="w-full">
          <span className="sr-only">Introduction for {formatRef(ref)}</span>
          <input
            className="field"
            placeholder="Add a short introduction (optional)"
            defaultValue={bookmark.note ?? ''}
            maxLength={2000}
            onBlur={(event) => save({ ...bookmark, note: event.target.value.trim() || undefined })}
          />
        </label>
      )}
    </li>
  )
}

/** Turns a collection into a link others can preview and copy. */
function SharePack({ collection, empty }: { collection: RecordOf<'collection'>; empty: boolean }) {
  const [perDay, setPerDay] = useState('')

  const share = async () => {
    const { records } = useLibrary.getState()
    const bundle = bundleFor(records, collection, perDay ? Number(perDay) : undefined)
    useUi.getState().notify(await copyBundleLink(bundle))
  }

  return (
    <details className="card mt-2">
      <summary className="min-h-9 font-medium">Share this collection</summary>
      <div className="space-y-3 pt-2">
        <label className="block">
          <span className="text-sm text-muted">Introduction for the whole collection</span>
          <textarea
            className="field"
            rows={2}
            defaultValue={collection.intro ?? ''}
            maxLength={5000}
            onBlur={(event) =>
              useLibrary.getState().save({ ...collection, intro: event.target.value.trim() })
            }
          />
        </label>
        <label className="block">
          <span className="text-sm text-muted">Suggested reading order</span>
          <select
            className="field"
            value={perDay}
            onChange={(event) => setPerDay(event.target.value)}
          >
            <option value="">No schedule</option>
            <option value="1">One passage a day</option>
            <option value="2">Two passages a day</option>
            <option value="3">Three passages a day</option>
          </select>
        </label>
        <Button disabled={empty} onClick={share}>
          <Share2 aria-hidden="true" className="size-4" /> Copy share link
        </Button>
        <VisibilityControl item={collection} />
      </div>
    </details>
  )
}
