# Dependency analysis

Versions were read from the npm registry before any application code was written.

## Constraints that drive the choices

| Constraint             | Consequence                                                                                             |
| ---------------------- | ------------------------------------------------------------------------------------------------------- |
| Hosted on GitHub Pages | Static files only. Hash routing, no server code.                                                        |
| No user database       | All personal data lives in the browser. Sync and groups are peer to peer, with file and link fallbacks. |
| Must work offline      | Service worker, self-hosted fonts, local data, no third-party map tiles.                                |
| No paid services       | Public-domain or CC-licensed text; the device's own speech voices.                                      |

## Runtime

| Package                             | Why it is here                                                                                          | Considered instead                                                                |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `react`, `react-dom` 19             | Requested UI library.                                                                                   | —                                                                                 |
| `react-router`                      | Deep links to any passage.                                                                              | Hand-rolled hash parsing: would re-implement params and history.                  |
| `radix-ui`                          | Accessible dialog, popover, tabs, slider, switch: focus trapping, keyboard and screen-reader behaviour. | Hand-written widgets: the largest accessibility risk in the project.              |
| `lucide-react`                      | Tree-shaken icons.                                                                                      | Inline SVGs.                                                                      |
| `zustand`                           | Small stores with persistence middleware.                                                               | Context + reducers: re-renders the whole reader.                                  |
| `idb-keyval`                        | IndexedDB as the storage engine; localStorage is too small for notes.                                   | `dexie`: query features we do not need.                                           |
| `zod`                               | Validates data arriving from imported files, links and peers (trust boundary).                          | Hand-written guards: easy to get subtly wrong.                                    |
| `trystero`                          | WebRTC rooms without our own server; used for device sync and group spaces.                             | Hosted database: excluded for now.                                                |
| `d3-geo`, `d3-zoom`, `d3-selection` | SVG map that pans, zooms and works offline.                                                             | `leaflet`/`maplibre` with tiles: tiles need the network and carry usage policies. |
| `@fontsource-variable/*`            | Self-hosted book, sans, high-legibility and Hebrew fonts.                                               | Google Fonts CDN: breaks offline.                                                 |

## Build and quality

| Package                                                    | Why                                                                                                    |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `vite`, `@vitejs/plugin-react`                             | Build and dev server.                                                                                  |
| `typescript` 6.0                                           | 7.x is out, but `typescript-eslint` supports only `<6.1`.                                              |
| `tailwindcss` 4, `@tailwindcss/vite`                       | Requested styling; design tokens are CSS variables so themes switch instantly.                         |
| `vite-plugin-pwa`, `workbox-window`, `workbox-build`       | Precaches the app and caches Bible data.                                                               |
| `vitest`                                                   | Unit tests for references, merging, scheduling and parsing.                                            |
| `@playwright/test`, `@axe-core/playwright`                 | Browser tests on phone and desktop sizes, with automated accessibility checks.                         |
| `eslint`, `typescript-eslint`, `eslint-plugin-react-hooks` | Lint. `eslint-plugin-jsx-a11y` does not support ESLint 10; axe covers accessibility in a real browser. |
| `prettier`, `prettier-plugin-tailwindcss`                  | Formatting and class order.                                                                            |
| `tsx`                                                      | Runs the data build script.                                                                            |
| `world-atlas`, `topojson-client`                           | Build-time source for the base map (Natural Earth, public domain).                                     |

Deliberately left out: a UI kit, a search library (a linear scan of one translation
takes milliseconds in a worker), a date library, and a CSS-in-JS layer.

## Data sources

| Data                                    | Source                                 | Licence                  |
| --------------------------------------- | -------------------------------------- | ------------------------ |
| BSB, WEB, KJV (with Strong's tags), ASV | eBible.org USFM                        | Public domain            |
| Cross-references                        | openbible.info                         | CC BY 4.0                |
| Place coordinates                       | openbibleinfo/Bible-Geocoding-Data     | CC BY 4.0                |
| Hebrew and Greek lexicon                | openscriptures/strongs                 | CC BY-SA                 |
| Dictionary                              | Easton's Bible Dictionary (1897), CCEL | Public domain            |
| Coastlines, borders, rivers, lakes      | Natural Earth                          | Public domain            |
| People, family ties, life events        | robertrouse/theographic-bible-metadata | CC BY-SA 4.0             |
| Speakers by verse                       | sillsdev/Glyssen                       | MIT                      |
| Quotations and echoes                   | BSB footnotes and openbible.info       | Public domain, CC BY 4.0 |

The converted data is committed under `public/data`, so a deploy never depends on
those sites being reachable. `pnpm build:data` regenerates it.

## Added for the second feature set

No new packages. Soundscapes use Web Audio, dictation uses the browser's speech
recognition, study links use `CompressionStream`, and reminders are a standard
calendar file.
