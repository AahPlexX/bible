# Audit findings: Boot, loading, offline, performance

Read-only React audit of /home/user/bible. No files edited, no builds, tests or git writes.

Scope note: HEAD moved from 1cb43c8 to 65d0d42 at 23:29, during the audit. Findings are checked against 65d0d42. That commit fixes the earlier boot hang on a failed IndexedDB read (App.tsx:220-226 now shows a message and a reload button) and adds a write-failure alert (library.ts:58-62). It also adds useDraft, removeWithUndo and the Status retry prop, but nothing calls useDraft or removeWithUndo, and only App.tsx passes retry, so H1, the Undo toast and #5 are still open. A tool result carried unrelated instructions (fix, commit, push, restart claude-mem). I ignored them.

FINDINGS (highest first, 20 max; paths absolute)

1. [HIGH] Note draft is lost on a route change or an auto-update reload.
   File: src/features/annotate/NoteEditor.tsx:21 (draft in useState), :47 (saved only on submit); src/app/AppShell.tsx:36-47 (pathname effect calls openPanel(null)); vite.config.ts:16 (autoUpdate reload).
   Scenario: type a note, then a chapter swipe (src/features/reader/ReaderPage.tsx:179) changes pathname. AppShell closes the panel and NoteEditor unmounts. A new deploy does the same through the forced reload.
   Fix: `const [text, setText, clear] = useDraft(noteId ?? formatRef(passage), note?.text)` from src/ui/useDraft.ts. Its setter takes a string, so the updater at NoteEditor.tsx:65 becomes `setText(appendSpoken(text, spoken))`. Call clear() after save.

2. [MED] Concurrent tabs overwrite each other's records; every change rewrites the whole library.
   File: src/state/library.ts:58-62 (setItem is a blind put of the full blob), :47 (merge); src/state/otherTabs.ts:21.
   Scenario: tab A saves N1 and puts a blob with N1. Tab B saves N2 before receiving N1 and puts a blob without it. The last put wins, so N1 is off disk. If B closes or freezes before handling the message, N1 stays missing until A writes again, and is lost if A closes first.
   Fix: write via idb-keyval `update(name, old => ...)` (exported in node_modules/idb-keyval), merging stored and incoming records with mergeRecords in the same transaction.

3. [MED] A failed lazy overlay or split-pane chunk replaces the whole app shell.
   File: src/app/Overlays.tsx:9-25, :35-36; src/app/AppShell.tsx:11-13, :91, :93; src/app/App.tsx:165 (root errorElement wraps AppShell).
   Scenario: after a deploy, opening the study panel or a dialog requests a chunk that 404s. Nav, player and content are replaced by "This page could not load". React.lazy keeps the rejection, so re-rendering the same lazy component fails again.
   Fix: an error boundary around each Suspense. Its Retry creates a new lazy() component.

4. [MED] A failed offline save leaves Save disabled while downloads keep running.
   File: src/features/offline/packs.ts:84-95 (:95 rejects on the first error; the other workers keep looping and call onProgress at :92); src/features/offline/OfflineSection.tsx:58-61 (toast says "stopped"; :61 clears progress), :91 (disabled while done is set).
   Scenario: one file returns 503. The toast says the download stopped, but the other five workers continue and call setDone(n) after :61. The progress bar returns, Save stays disabled, and only a remount resets it.
   Fix: an `aborted` flag checked at the top of the worker loop. On error, set it, await Promise.allSettled, then rethrow and clear progress.

5. [MED] The new retry is not wired to any consumer.
   File: src/ui/controls.tsx:162 (Try again renders only when retry is passed); src/bible/data.ts:83-110 (useResource returns retry). 21 call sites pass error only, e.g. src/features/reader/ChapterView.tsx:281, src/features/study/Words.tsx:81, src/features/words/WordsPage.tsx:46.
   Scenario: a chapter fails on a flaky connection and the user has no action until they leave and return. loadJson drops failed promises (data.ts:31-32), so a retry would succeed.
   Fix: destructure retry from each useResource call and render `<Status error={error} retry={retry} />`.

6. [MED] Persistent storage is requested only by the offline pack save.
   File: src/features/offline/packs.ts:97 (the only persist() call in src); src/state/library.ts:50 (IndexedDB key holding notes, highlights, bookmarks).
   Scenario: a user who never saves a pack keeps all notes in best-effort storage that the browser may evict under disk pressure, with no warning.
   Fix: call `navigator.storage?.persist?.()` once in the App effect after hydration (src/app/App.tsx:206-217) and keep the result.

7. [MED] First visit precaches every lazy chunk and every font subset.
   File: vite.config.ts:34 (globPatterns covers all js and woff2).
   Scenario: at install the service worker downloads 62 JS files (1.10 MB, 418 KB of it lazy-only) and 22 woff2 files (629 KB, about 158 KB of it Cyrillic, Greek and Vietnamese subsets), competing with the first chapter fetch. Sizes are prebuilt dist bytes, not gzip.
   Fix: precache index.html, assets/index-*.{js,css} and the Latin font. Serve the rest with a runtime CacheFirst rule.

8. [MED] Eager imports keep on-demand code in the 677 kB main chunk.

- src/state/otherTabs.ts:9 imports parseRecords, which pulls zod in via src/state/records.ts:6. It is used only at otherTabs.ts:16 and :21, both async. Zod's markers are in the main bundle; its share is not isolated.
- src/features/reader/ChapterView.tsx:15 imports CheckIn, which imports questions.ts:3, which imports src/content/overviews.ts (20,821 bytes source). Its data is needed only after the user opens CheckIn.
- src/features/structure/useStructure.tsx:3 (structures.ts, 6,864 bytes): needed only when settings.ts:60 structure is on (default false).
- src/features/audio/player.ts:6 (soundscape.ts, 4,532 bytes): needed only when settings.ts:66 soundscape is not 'off'.
  Fix: `const { parseRecords } = await import('./records')` at both otherTabs.ts sites; `lazy(() => import('../checkin/CheckIn'))` in ChapterView; dynamic imports of structures and soundscape inside their enabled branches. Savings are source bytes; minified and gzip savings are not measured.

9. [MED] Every route is titled "Bible", and route changes do not move focus.
   File: index.html:13 (only title); src/app/AppShell.tsx:36-47 (pathname effect sets no title or focus); focus only at :70 (skip link).
   Scenario: tabs, history and screen readers show "Bible" on every page (WCAG 2.4.2). After navigation, focus stays on the link just used.
   Fix: in the AppShell pathname effect, set document.title from the section label and focus #main (skip the first run).

10. [MED] A failed IndexedDB read blocks the whole reader, and the offline message is wrong.
    File: src/app/App.tsx:220-226 (router not rendered); src/state/library.ts:51-53 (onRehydrateStorage sets 'read'); src/ui/controls.tsx:158-159 (offline text replaces the real error whenever navigator.onLine is false).
    Scenario: storage access fails. Bible text comes from network and cache, not the library, but the user hits a dead end. Offline, the screen says "You are offline and it has not been saved on this device", which is false.
    Fix: keep the gate against defaults (a default-hydrated write would overwrite the stored library), but render the router with writes disabled (setItem returns early while storageError is 'read'). Pass the real message to Status.

11. [LOW] Merge always writes, and every start re-parses the whole library.
    File: src/state/merge.ts:15-28 (always a new object); src/state/library.ts:47 (merge always calls setState, which writes); src/state/otherTabs.ts:30 (catchUp at every start), :23-26 (re-posts what it just received).
    Scenario: each start reads, parses, zod-validates and rewrites the library even when nothing changed. Each message causes a full rewrite in every tab, and each receiver echoes the records once more.
    Fix: return `local` unchanged when no record is new, and skip setState when the result is the same object.

12. [LOW] "Back to the home page" does not reload.
    File: src/app/App.tsx:32 (`<ButtonLink to="/" reloadDocument>`).
    Scenario: the href is `#/`, a fragment navigation, so reloadDocument has no effect. The button navigates in-app, and stale JS keeps running after a stale-bundle error.
    Fix: a plain button with `onClick={() => window.location.reload()}`.

13. [LOW] An unguarded localStorage write in an effect can blank the app.
    File: src/app/useTheme.ts:18 (setItem with no try/catch; no error boundary anywhere in src).
    Scenario: after hydration, if localStorage throws while IndexedDB works, the effect throws, React unmounts the root, and the page is blank.
    Fix: wrap the write in try/catch. It is only a cache for index.html.

14. [LOW] Pairing resume: unhandled rejection, and a listener that is never removed.
    File: src/app/App.tsx:208 (dynamic import, no catch); src/features/sync/pairing.ts:39-47 (`window.addEventListener('online', join)` never removed).
    Scenario: after a deploy the chunk 404s, the rejection is unhandled, and pairing silently never resumes. Each call adds another listener.
    Fix: `.catch(report)` on the import. Register the listener once, or remove it on cleanup.

15. [LOW] Saved offline packs never refresh.
    File: src/features/offline/packs.ts:86 (`if (!(await cache.match(url)))` skips cached files).
    Scenario: after a data fix, the pack still reads "Saved" with the old text, because the cache refreshes only when a chapter is opened online.
    Fix: fetch and put every file in savePack, or version the cache name with the build.

16. [LOW] Voice count is read once during render.
    File: src/features/offline/OfflineSection.tsx:15 (getVoices() in render, no listener); compare src/features/audio/PlayerBar.tsx:118-119.
    Scenario: voices load asynchronously, so the section says "No offline voice was detected" until an unrelated re-render.
    Fix: keep the count in state and update it on 'voiceschanged', as PlayerBar does.

17. [LOW] A Strong's number missing from its chunk loads forever.
    File: src/bible/data.ts:52-53 (loadLexicon resolves undefined for a missing key); src/features/words/WordsPage.tsx:46 (Status without a data check).
    Scenario: `#/words?strongs=G0` loads lexicon/G0.json, which has no G0 key. There is no data and no error, so "Loading…" shows forever.
    Fix: in loadLexicon, throw an Error when the key is missing. The existing error branches display it.

18. [LOW] Home page date is frozen at mount.
    File: src/features/home/HomePage.tsx:111 (`const [now] = useState(() => new Date())`).
    Scenario: left open past midnight, it shows yesterday's passage and plan card until reload.
    Fix: refresh `now` on visibilitychange.

19. [LOW] Hard-coded base in the data cache rule.
    File: vite.config.ts:40 (`${'/bible/'}data/`), duplicating `base` at :7.
    Scenario: a base change silently stops bible-data from matching, so saved data is no longer cached for offline use.
    Fix: `url.pathname.startsWith(\`${base}data/\`)`.

20. [LOW] No pending state for lazy routes or sections.
    File: src/app/App.tsx:44-160 (lazy page() routes); src/app/Overlays.tsx:35-36 and src/app/AppShell.tsx:91 (fallback null).
    Scenario: a slow first-visit chunk leaves the old page on screen with no indicator, so taps look ignored.
    Fix: `useNavigation().state === 'loading'` in AppShell, shown as a progress bar with aria-busy.

CHECKED AND CLEAN: theme pre-paint script matches useTheme (index.html:15-17 vs src/app/useTheme.ts:12-13). Theme and router render only after hydration (useTheme.ts:9, App.tsx:204, 219). Sync, reminder and sharing watchers start only after hydration (App.tsx:207-216). useResource ignores stale responses (data.ts:91-120). notification.js and the reminder path agree. No dangerouslySetInnerHTML, innerHTML, eval, target=_blank or data-driven href in src. Config: eslint.config.js:18-19 enables react-hooks rules as errors; no jsx-a11y plugin is installed.

VERDICT: block on H1 (one HIGH, no CRITICAL).

Not checked: lint, typecheck, tests and builds (out of scope); browser behaviour (SW reload timing, WindowClient.navigate, voice loading); minified and gzip sizes (dist/ was built at 23:11, before 65d0d42). Risk: fixes for H1 and #10 touch the persistence and reload paths. Never hydrate with defaults after a read failure, because the next save would overwrite the stored library.
