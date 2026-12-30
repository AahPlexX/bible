# Bible

A Bible reader for any screen size: <https://aahplexx.github.io/bible/>

- **Home:** resume where you left off, today’s plan and season, go to a reference
  or pick a book.
- **Read and find:** four translations, side by side or compared, search, topics,
  tabs, a second pane, distraction-free reading, a reading guide and saved profiles.
- **Study:** cross-references, quotations and echoes, original words, word
  distribution, people and family charts, speakers, literary structure, measures,
  maps, timeline, book overviews.
- **Keep:** highlights, notes, dictation, bookmarks, collections, prayer journal,
  memory verses, reading plans, seasons, reminders, a private reading map.
- **Teach and share:** lessons and handouts, room presentation, phrase diagrams,
  family reading, quote cards, printing, study links, groups and live co-reading.

There are no accounts and no database. Everything you write stays in your browser
unless you link your own devices or share something yourself.

## Develop

```sh
pnpm install
pnpm dev          # local server
pnpm lint         # ESLint and Prettier
pnpm test         # unit tests
pnpm build        # type-check and build
pnpm test:e2e     # browser tests against the build (phone and desktop)
pnpm build:data   # regenerate public/data from the sources
SYNC_TEST=1 pnpm test:e2e sync   # two-browser tests; needs the public relays
```

Every push to `main` runs lint, tests and the build, then deploys to GitHub Pages.

## Layout

```text
src/
  app/        shell, navigation, routing
  bible/      books, references, data loading
  content/    written content: overviews, topics, plans, pathways, seasons and more
  features/   one folder per thing a visitor can do
  state/      saved records, settings, merging
  ui/         shared controls
scripts/      data and icon builders
e2e/          browser tests
```

## How things work without a server

- **Device sync, groups and live reading** connect browsers directly over WebRTC
  ([trystero](https://github.com/dmotz/trystero)). Both sides must have the site
  open at the same time. Public relays help them find each other. Backup and
  update files cover the other cases. Strict networks can block the connection.
- **Study links** carry the whole collection inside the address. Anyone with the
  link can read it, and it cannot be recalled.
- **Narration** uses the voices installed on the device. **Background sounds** are
  generated in the browser.
- **Dictation** uses the browser's speech recognition, which may send audio to the
  browser maker's service. Some browsers do not offer it.
- **Reminders** are a calendar file, plus notifications while the site is open. A
  static site cannot wake itself.
- **Offline:** opened chapters are cached; Settings saves whole translations, study
  tools, maps and plan books.

## Limits

- Original-word links come from the Strong's tagging of the King James Version.
- People and speakers are matched by verse, so a shared name can occasionally link
  to the wrong person.
- Movement notes exist for selected chapters; elsewhere the structure view marks
  refrains and parallel lines. Chapter summaries for children exist for selected
  chapters; elsewhere the book summary is shown.
- Map regions, routes, timeline dates and ancient measures are approximate.
- Introductions, topics, glossary, notes on structure and children's summaries
  were written for this project and have not had scholarly review.

[docs/HANDOFF.md](docs/HANDOFF.md) has the current state and next step.

See [docs/DEPENDENCIES.md](docs/DEPENDENCIES.md) for dependencies, data sources and
licences.
