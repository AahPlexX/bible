import { Link } from 'react-router'
import { getBook } from '../../bible/books'
import { formatRef, readerPath } from '../../bible/reference'
import { OVERVIEWS } from '../../content/overviews'

export function OverviewPanel({ book }: { book: string }) {
  const overview = OVERVIEWS[book]
  const sections: [string, string][] = [
    ['Historical setting', overview.setting],
    ['Literary style', overview.style],
  ]

  return (
    <div className="space-y-4">
      <p className="font-book text-lg">{overview.summary}</p>
      <ul className="flex flex-wrap gap-2" aria-label="Key themes">
        {overview.themes.map((theme) => (
          <li key={theme} className="rounded-full bg-sunken px-3 py-1 text-sm capitalize">
            {theme}
          </li>
        ))}
      </ul>
      {sections.map(([title, body]) => (
        <details key={title} className="border-t border-line pt-2">
          <summary className="min-h-9 py-1 font-semibold">{title}</summary>
          <p>{body}</p>
        </details>
      ))}
      <nav aria-label={`Outline of ${getBook(book).name}`}>
        <h3 className="mb-1 font-semibold">Outline</h3>
        <ol>
          {overview.outline.map(([chapter, title]) => (
            <li key={chapter}>
              <Link
                className="flex min-h-11 items-center justify-between gap-3 rounded-lg px-2 hover:bg-sunken"
                to={readerPath({ book, chapter })}
              >
                <span>{title}</span>
                <span className="text-sm text-muted">{formatRef({ book, chapter })}</span>
              </Link>
            </li>
          ))}
        </ol>
      </nav>
    </div>
  )
}
