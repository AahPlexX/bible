# Audit findings: Reader and audio

React review of the reader features in /home/user/bible: src/features/{reader,split,tabs,history,navigation,pace,audio,search,study} and src/ui. Read-only: no edits, no lint, typecheck, tests, builds or browser runs. Result: 20 findings, 2 high, 8 med, 10 low.

HIGH

1. Highlighting part of a span deletes the rest of the earlier highlights.
   File: src/features/reader/SelectionBar.tsx:49-56
   Scenario: Verses 1-5 are yellow. The visitor picks green on verse 3. `overlapping` (49-51) soft-deletes the whole yellow record (55) and only verse 3 is saved (56). Verses 1, 2, 4 and 5 lose their highlight, with no undo.
   Fix: Re-save the parts of each overlapping record that fall outside from..to (same id, color, label and phrase, trimmed range) before removing it.

2. "Memorize" on a verse already in memory resets its review schedule.
   File: src/features/reader/SelectionBar.tsx:150-153 (also src/features/memorize/schedule.ts:18, 22-25 and src/state/library.ts:34-37)
   Scenario: A card at stage 3 is memorized again from More > Memorize. newCard uses the fixed id `memory:<ref>:<translation>` with stage 0, interval 0, ease 2.5 and due now, and save overwrites the record. The toast still says "Added".
   Fix: Save only when `useLibrary.getState().records[id]` is absent; otherwise notify that the verse is already in memory verses.

MED

3. Changing translation or comparison jumps the reader back to the URL verse.
   File: src/features/reader/ChapterView.tsx:89-95; src/features/reader/ReaderPage.tsx:160-167; src/bible/data.ts:106
   Scenario: Open /read/JHN/3/16 from search, scroll to 3:30, tick KJV in the translation menu. useResource returns {} for the new key, so `ready` goes false then true, and the effect calls scrollToTarget, which scrolls to the route's verse 16. The eslint-disable rationale ("only the first successful load") is wrong.
   Fix: Call onReady once per mount with a ref guard, not on every ready transition.

4. Distraction-free mode drops keyboard focus after 3 s idle.
   File: src/app/AppShell.tsx:103-109 (timer at 108), 113-117; src/features/reader/ReaderHeader.tsx:22, 37-39
   Scenario: A keyboard user tabs into the header and pauses for more than 3 s. `hidden` turns true, the header becomes inert and sr-only, and the focused control leaves the focus order, so focus goes to body.
   Fix: Skip setRecalled(false) while document.activeElement is inside the header, or hide visually without `inert`.

5. Picker loses focus at every step.
   File: src/features/navigation/Picker.tsx:38-47, 51-55, 64
   Scenario: Choosing a book unmounts the clicked BookList button. Choosing a chapter unmounts the NumberGrid button. Back at book level unmounts Back. Focus goes to body each time inside a modal.
   Fix: After each step, move focus to the new step's heading (tabIndex -1) or its first item.

6. Non-modal study and sound sheets close on any tap of the text behind them.
   File: src/ui/Sheet.tsx:30-31, 37; src/features/study/StudyPanel.tsx:75; src/features/audio/SoundSheet.tsx:31; Radix: node_modules/.pnpm/@radix-ui+react-dismissable-layer@1.3.0_@types+react-dom@19.3.0_@types+react@19.3.4__@t_1632eec45df1d5c7dd9788156a38b0eb/node_modules/@radix-ui/react-dismissable-layer/dist/index.mjs:93-97
   Scenario: References opens beside the text. Tapping another verse closes it on pointerdown, because DismissableLayer's onDismiss is not filtered for non-modal layers. Sheet.tsx:30 says non-modal sheets keep the text usable, so confirm the intended behaviour first.
   Fix: When !modal, call preventDefault in onPointerDownOutside and onInteractOutside on Sheet's Dialog.Content, so only Escape or the Close button dismisses.

7. The second pane ignores the verse.
   File: src/features/split/SecondPane.tsx:25, 108-111, 120
   Scenario: Type "John 3:16" in the pane search, or tap a verse hit. show() keeps only book and chapter, and ChapterView gets no target, so the pane opens John 3 at the top.
   Fix: Keep the verse in `second`, pass it as target, and scroll to that verse id on ready.

8. No retry on errors, and failures stick until remount.
   File: src/ui/controls.tsx:152-166; src/features/reader/ChapterView.tsx:280-281; src/features/navigation/Picker.tsx:90; src/features/reader/VerseText.tsx:246-264 (dictionary failure shows nothing)
   Scenario: A chapter fails to load on a network blip. The page says "This content is not available right now." with no control. loadJson forgets the failure, but nothing calls load again until the component remounts.
   Fix: Give Status an optional onRetry that bumps a counter included in the useResource key, and show a message in Definition when the article fails.

9. Text fields and switches fail WCAG 1.4.11 (3:1 non-text contrast).
   File: src/styles.css:42, 138-140; src/ui/controls.tsx:32, 68-70
   Scenario: .field (search box, pane select, tab name, highlight label) has only a --line border (#e3dfd5) on white, which is 1.33:1. Choices pills use the same border. The switch thumb (#fff) on the sunken track (#f1efe9) is 1.15:1.
   Fix: Use a control-border colour of at least 3:1 for .field, Choices and Switch; keep --line for decorative dividers.

10. Render cost: every selection or settings change re-renders all stream chapters, and each settings save rewrites the whole library.
    File: src/features/reader/ChapterView.tsx:62, 74, 141-158; src/features/reader/segments.ts:43-49 with VerseText.tsx:96-97; src/state/settings.ts:87-93; src/state/library.ts:50-55; src/features/pace/PaceGuide.tsx:91, 99; src/features/reader/ReaderPage.tsx:145-158 (observer recreated each render because src/bible/reference.ts:55-61 returns a new object)
    Scenario: Up to 12 chapters are loaded (ReaderPage.tsx:63). Each tap-to-select and each Scroll-speed, Dim or volume slider step re-runs renderVerse for every verse. Per verse, bookmarks.some, questions.filter and diagrams.find each call decodeRef over all records, and findTerms compiles a new glossary regex. Each slider step also serializes the whole library to IndexedDB.
    Fix: Subscribe to the selection only for the chapter it touches, select only the settings fields used, pre-filter records by chapter, memoize per-verse marks, and debounce slider writes.

LOW

11. The "End of chapter" timer misses single-chapter book ends.
    File: src/features/audio/player.ts:114
    Scenario: Listening to Philemon with End of chapter. The next verse is Hebrews 1:1, and the check compares only chapter numbers (1 === 1), so narration continues. The same happens after OBA, 2JN, 3JN and JUD.
    Fix: Compare both book and chapter.

12. Narration stalls silently when a fetch fails.
    File: src/features/audio/player.ts:91, 108-116, 146-148
    Scenario: The translation setting changes mid-narration, or Previous crosses into another book, while offline. verseAt rejects inside `void advance(ref)` or an uncaught .then. No message appears, and playing stays true, so the bar keeps showing Pause.
    Fix: Catch inside advance and skip, then set the same "text not available" message that speak() uses.

13. Search keeps the previous query's hits while "Searching…" is shown.
    File: src/features/search/SearchPage.tsx:88-96, 102-104
    Scenario: After another character is typed, the status reads "Searching…" but the list still shows the old hits, which are highlighted with the new terms, until the worker responds. The list has no !stale check.
    Fix: Render hits only when !stale.

14. Second-pane search has no loading, empty or failure text.
    File: src/features/split/SecondPane.tsx:130-131, 154
    Scenario: Offline with an uncached translation, or a query with no matches, shows nothing at all.
    Fix: Reuse SearchPage's status line (Searching…, no matches, offline) in PaneSearch.

15. Dictation shows the wrong error and resurrects stale partial text.
    File: src/ui/Dictation.tsx:72-77, 79, 124
    Scenario: "no-speech" or "audio-capture" shows "Check your connection and try again." After a natural end, `interim` is kept, and on resume the old partial phrase shows until new speech arrives.
    Fix: Map each error code to its own message, and clear interim in onend and in start().

16. The compare grid pairs verses by index, so WEB Romans 14 and 16 misalign.
    File: src/features/reader/ChapterView.tsx:366-375 (line 373); public/data/translations/web/ROM.json (ch. 14 has 26 verses against BSB's 23; ch. 16 has 25 against 27)
    Scenario: With BSB and WEB, row 14:24 shows WEB's doxology against "Not included in BSB", and rows 16:24-27 are shifted against each other.
    Fix: Align columns by verse number, or flag rows where a translation's verse count differs.

17. A hidden "Show controls" button still takes taps.
    File: src/app/AppShell.tsx:110-112, 133-138
    Scenario: While controls are hidden, the wrapper is opacity-0 but still hit-testable. A tap in the bottom-right corner fires pointerdown (reveal) and then the button's click, which exits distraction-free mode instead of only revealing the controls.
    Fix: Add pointer-events-none while not visible, and pointer-events-auto when visible.

18. Sheet restores focus to an unrelated element.
    File: src/ui/Sheet.tsx:15-23, 35, 45
    Scenario: A word tap (a non-focusable span) leaves activeElement on body, so findOpener keeps whichever control was focused earlier. Closing the sheet moves focus there.
    Fix: Pass the trigger explicitly, or fall back to focusing the reader when the stored opener is missing or detached.

19. The current book is not exposed to assistive technology.
    File: src/features/navigation/BookList.tsx:53
    Scenario: The current book is marked only by a border, so screen-reader users get no state (WCAG 1.3.1).
    Fix: Add aria-current to that Button.

20. Margin buttons are below the 24 px target size.
    File: src/features/reader/ChapterView.tsx:26-27
    Scenario: MARGIN_BUTTON is h-6 w-5 (24 by 20 px). WCAG 2.5.8 AA needs 24 by 24 unless an inline or spacing exception applies, so verify before fixing.
    Fix: Use size-6, or add 2 px of hit padding without moving the glyph.

Checked, no finding: no dangerouslySetInnerHTML, innerHTML, target="_blank" or client-exposed secrets in src. Hooks come before every early return in the components read. Timers, rAF loops, listeners, observers, the search worker and SpeechRecognition are torn down on unmount. Muted text passes 4.5:1 on the light, sepia and dark backgrounds. eslint.config.js sets react-hooks rules to error (lines 18-19). All person IDs referenced in public/data/people/books resolve in people/index.json (28,272 references checked). OVERVIEWS has 66 entries.

Not checked: lint, typecheck, tests and browser runs were skipped because the task barred runs. Out-of-scope modules (CheckIn, Overlays, MeasurePeek, the memorize UI) were read only where in-scope code depends on them. eslint-plugin-jsx-a11y is not configured, so the accessibility items are not lint-backed; consider adding it. Risk: items 6 and 20 depend on intended behaviour and WCAG exceptions, so confirm before changing them.
