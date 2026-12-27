# Bible

A Bible reader for any screen size: <https://aahplexx.github.io/bible/>

Reading, search, topics, study tools, maps, timeline, narration, highlights, notes,
bookmarks, reading plans, memorization, groups and offline use. There are no
accounts and no database. Everything you write stays in your browser.

## Develop

```sh
pnpm install
pnpm dev          # local server
pnpm lint         # ESLint and Prettier
pnpm test         # unit tests
pnpm build        # type-check and build
pnpm test:e2e     # browser tests against the build (phone and desktop)
pnpm build:data   # regenerate public/data from the sources
```

Every push to `main` runs these checks and deploys to GitHub Pages.

## Layout

```text
src/
  app/        shell, navigation, routing
  bible/      books, references, data loading
  content/    written content: overviews, topics, plans, glossary, timeline
  features/   one folder per thing a visitor can do
  state/      saved records, settings, merging
  ui/         shared controls
scripts/      data and icon builders
e2e/          browser tests
```

## How things work without a server

- **Device sync and groups** connect browsers directly over WebRTC
  ([trystero](https://github.com/dmotz/trystero)). Both sides must have the site
  open at the same time. Public relays help them find each other. Backup and
  update files cover the other cases. Strict networks can block the connection.
- **Narration** uses the voices installed on the device.
- **Offline**: opened chapters are cached; Settings saves whole translations,
  study tools, maps and plan books.

## Limits

- Original-word links come from the Strong's tagging of the King James Version.
- Map regions, routes and timeline dates are approximate.

See [docs/DEPENDENCIES.md](docs/DEPENDENCIES.md) for dependencies, data sources and
licences.
