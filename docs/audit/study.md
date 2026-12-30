# Audit findings: Study pages

Audit of /home/user/bible in-scope features (read-only; no lint, typecheck, tests or builds run). No HIGH issues verified. 19 findings, ordered by severity.

MED

1. Typed reflection discarded by "Another angle" — src/features/reflect/Reflection.tsx:65-69
   Scenario: user types a long reflection and clicks "Another angle". setDraft(null) (l.68) reverts the textarea to the saved note or empty, with no warning. "Don't show prompts" (l.76-78) unmounts the same draft.
   Fix: disabled={draft !== null} on "Another angle", or save() first when draft.trim() is non-empty.

2. Search failure shows "Loading…" forever — src/features/words/WordsPage.tsx:21,46 (cause: src/features/search/useSearch.ts:40 and src/features/search/search.worker.ts:102-103)
   Scenario: translation fetch fails (e.g. offline before book files are cached). Worker posts {failed:true} with no refs. useSearch returns no error field. WordsPage renders Status with lexicon.error, which is undefined in word mode. No message, no retry.
   Fix: return failed from useSearch and pass new Error('Search is unavailable') to Status when set.

3. No retry for any failed load; Status prints raw errors — src/ui/controls.tsx:152-167; src/bible/data.ts:89-107
   Scenario: a transient failure at EchoView.tsx:66, PersonPanel.tsx:20, MapPage.tsx:47, TopicsPage.tsx:93, FamilyPage.tsx:90, CheckIn.tsx:66, WordsPage.tsx:46 or Excerpt.tsx:13 stays on "This content is not available right now." until remount. loadJson already evicts failed promises (data.ts:31-32), so a retry would succeed if triggered. Status also prints error.message (controls.tsx:158).
   Fix: useResource returns retry (attempt counter in effect deps); Status renders "Try again" when given onRetry.

4. Keyboard focus dropped when the activated control unmounts (WCAG 2.4.3) — src/features/echoes/EchoView.tsx:96-98 (Status at :66 via data.ts:106); src/features/family/FamilyPage.tsx:29,53,57; src/features/study/StudyPanel.tsx:46
   Scenario: "More context" changes the useResource key, so {} is returned and Comparison renders Status, unmounting the button. Previous/Next sit inside Reading, keyed by ref at FamilyPage l.29, so they remount on every step. StudyPanel keys PersonPanel by id, so family-chart buttons unmount on navigation.
   Fix: keep last data visible while a new key loads; after navigation, move focus to the new heading.

5. Save confirmation drops focus and is never announced (WCAG 4.1.3, 2.4.3) — src/features/reflect/Reflection.tsx:43,62-64; src/features/memories/MemoriesPanel.tsx:55,85,89-91
   Scenario: the focused "Save to notes" becomes disabled once draft is null, so focus falls to body. ThenAndNow disables its textarea and button after save. The only confirmation is the relabel to "Saved", which is not in a live region.
   Fix: keep the button enabled, or render <p role="status">Saved to notes</p> and move focus there.

6. pnpm lint fails on a missing hook dependency — src/features/timeline/TimelinePage.tsx:18-22 (rule set to error at eslint.config.js:19)
   Scenario: jump is a component-scope const called inside the effect but absent from [hereEra]. Found by reading config and code; not run.
   Fix: move jump to module scope and pass the id as an argument.

7. Map controls wipe the rest of the query string — src/features/maps/MapPage.tsx:51,64-68
   Scenario: arriving from ToolsSheet (/map?ref=JHN.3, src/features/reader/ToolsSheet.tsx:112), tapping a place calls setParams({place}). The installed react-router navigates to exactly the object passed (node_modules/react-router/dist/development/lib/dom/lib.js:756-758), so ref is dropped: the "Maps · John 3" title and passage list vanish. Choosing a route drops place and ref too.
   Fix: use the function form, e.g. prev.set('place', id); return prev, with replace: true. Same for the journey select.

8. One bad footnote citation blanks the app (data-dependent) — src/features/echoes/EchoView.tsx:23,33,41; scripts/data/echoes.ts:25-27
   Scenario: citedBy emits chapter numbers with no range check. decodeRef returns undefined for an out-of-range chapter (src/bible/reference.ts:22). encodeRef(undefined) at EchoView l.41 throws during render. src has no error boundary (grep), so the root unmounts. Source data is not in the tree.
   Fix: filter with decodeRef in citedBy; in EchoView skip undecodable entries.

LOW 9. Quote highlight runs past the closing mark when an apostrophe follows — src/features/echoes/quoted.ts:8-9 (used at src/features/reader/ChapterView.tsx:211)
Scenario: “‘Go and tell John what you see.’ The disciples didn’t understand.” lastIndexOf('’') finds the apostrophe in "didn’t", so the span includes trailing text. Needs nested quotes, the quotes setting on, and typographic apostrophes in the text (which normalise() assumes).
Fix: last match of /’(?!\p{L})/gu instead of lastIndexOf.

10. Copy error: "about 1 day’ pay" — src/features/measures/measures.ts:201
    Scenario: a denarius (1 day) renders "about 1 day’ pay for a labourer".
    Fix: use ’s when days === 1.

11. Speaker focus dims chapters where that speaker never speaks, with no clear control — src/features/speakers/useSpeakers.tsx:42,58-66; src/features/reader/ReaderPage.tsx:100
    Scenario: choose "Jesus" in Matthew 5, then scroll (continuous mode) into a chapter with no speaker entries. Every verse gets text-muted (l.42), SpeakerFilter returns null (l.66), and the speaker resets only on route mount (ReaderPage l.100). The chapter stays dimmed with nothing to clear it.
    Fix: add a hasSpeakers condition (any map key starting with the chapter) to the text-muted clause.

12. <p> nested in <p> while excerpts load or fail — src/features/topics/TopicsPage.tsx:63-65; src/features/study/Excerpt.tsx:13

Scenario: Excerpt returns <p role=status|alert> (controls.tsx:155,163) inside TopicsPage's <p>. Invalid HTML; React warns in dev.
Fix: use a <div> wrapper at TopicsPage l.63.

13. Unknown Strong's number or person id shows "Loading…" forever — src/bible/data.ts:52-53,62-63; src/features/people/PersonPanel.tsx:16-20; src/features/words/WordsPage.tsx:18,46
    Scenario: loadLexicon and loadPersonDetail resolve undefined for a missing key; useResource stores it with no error. PersonPanel with an unknown id also has no error, so it shows "Loading…".
    Fix: throw "Not found" in both loaders; in PersonPanel return Status with an Error when people.data is loaded and person is missing.

14. Selected chapter invisible to assistive tech; density by colour only — src/features/words/WordsPage.tsx:101-111 (colour at l.104-105)
    Scenario: the picked chapter shows only as ring-2 (l.106), with no aria-pressed or aria-current (4.1.2). Density shading is colour-only (1.4.1). The book list at l.155 already uses aria-pressed.
    Fix: aria-pressed={chapter === index + 1} on the chapter Button.

15. Map pan is drag-only (WCAG 2.5.7) — src/features/maps/MapView.tsx:65-71,94,209-214; src/features/maps/MapPage.tsx:134-140
    Scenario: d3-zoom drag is the only pan. Zoom buttons scale about the centre; the place list recentres only on listed places. A user who cannot drag cannot reach an unlisted area.
    Fix: add pan IconButtons calling behaviour.current.translateBy.

16. Chapter-level reflections saved as verse 1 — src/features/reflect/Reflection.tsx:36-38; src/features/annotate/Highlights.tsx:22-23
    Scenario: from: 1, to: 1 makes recordRef return verse 1, so Memories and Notebook label a whole-chapter note "Genesis 1:1" and excerpt only verse 1.
    Fix: save from: 0, to: 0. formatRef (reference.ts:34) and loadPassage (passage.ts:16) already treat verse 0 as chapter-level.

17. Second refrain starting in the same verse never gets its note — src/features/structure/useStructure.tsx:43,61
    Scenario: refrains.find returns only the first refrain containing the verse, and the note shows only when refrain.verses[0] === verse. A second refrain starting there is never labelled.
    Fix: build the notes from refrains.filter(r => r.verses[0] === verse).

18. Derived data recomputed on every render or zoom tick (not profiled) — src/features/words/WordsPage.tsx:62; src/features/structure/useStructure.tsx:37,90; src/features/maps/MapView.tsx:68,119-121
    Scenario: distribute(refs) decodes every ref on each click. findRefrains runs in both useStructureDecor and StructureNotice on each render. With Modern borders on, each zoom event re-renders and recomputes path.centroid for every country. Caches at src/bible/data.ts:22 and src/features/search/search.worker.ts:32 never evict.
    Fix: useMemo on refs and verses; compute centroids in the existing shapes memo (MapView l.56-63).

19. Places from verse ranges missed by exact matching (data-dependent) — src/features/checkin/questions.ts:103; scripts/data/shared.ts:34 (feeds build-data.ts:263)
    Scenario: fromOsis keeps same-chapter ranges such as GEN.12.1-3, so place.refs.includes never matches verse 2 and the "Which place is mentioned" question omits it.
    Fix: match via decodeRef and isInRef.

Checked, not flagged: stale-response races (useResource data.ts:94-101, useSearch.ts:27-31 both guard); timer and worker cleanup (StillnessPause.tsx:25, visits.ts:21, useSearch.ts:23); single-chapter books (formatRef, adjacentChapter), omitted verses (build-data.ts:126 fills empty verses), psalm titles (attached to verse 1, no verse 0); all content refs decode with valid chapters (topics, journeys, structures, timeline, overviews cover 66 books); echo direction is NT to OT only (scripts/data/echoes.ts:46-65), so Earlier/Later is correct; check-in name lookups are safe (scripts/data/people.ts builds ids from one index); MapView zoom listeners die with the svg, so no leak.

Skipped or not checked: lint, typecheck, tests and build not run (read-only scope); generated translation JSON, USFM and Strong's sources are not in the tree, so #8, #19 and marker coverage in build-data.ts parseUsfm (an unhandled \s3 or bare \s would be appended to verse text) are unverified. Context7 unavailable here; react-router behaviour read from installed node_modules.
Risk: #1 and #5 can lose user-typed notes or leave keyboard focus on body; #6 makes pnpm lint fail as written.
