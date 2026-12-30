# Audit findings: Keep and teach

VERDICT: BLOCK (3 HIGH). Scope: all 35 files under src/features/{annotate,memorize,prayer,plans,seasons,reminders,lessons,print,present,diagram,display}, plus the shared modules they call (library, settings, ui controls, useResource, App, AppShell, StudyPanel, Sheet, merge, otherTabs). Read-only. No lint, typecheck, tests, builds, or git writes.

HIGH

1. Note deleted with one tap, no confirm or undo
   src/features/annotate/NoteEditor.tsx:73-77
   Scenario: Delete sits next to Save. One tap soft-deletes the note text, and no UI restores it (notify takes only a string, src/state/ui.ts:65).
   Fix: window.confirm before remove, as LessonEditor.tsx:84 does.

2. Unsaved note text is discarded on Escape, close, or route change
   src/features/annotate/NoteEditor.tsx:21 (draft in useState); src/features/study/StudyPanel.tsx:77 (onClose calls openPanel(null)); src/app/AppShell.tsx:37-40 (panel closed on every pathname change)
   Scenario: type a long reflection, press Escape (Radix Dialog calls onClose) or tap a nav link. The editor unmounts and the text is gone. There is no autosave, and nothing in src uses beforeunload or a navigation blocker.
   Fix: persist the draft to sessionStorage keyed by noteId or passage, and restore on mount. Or confirm when text.trim() !== (note?.text ?? '') before closing.

3. Prayer journal draft lost on navigation or ?ref change
   src/features/prayer/PrayerPage.tsx:33 (key={params.get('ref')} remounts NewEntry); :44-45 (text and refs live only in useState)
   Scenario: write an entry, follow a nav link, or use Back between /prayer?ref= entries. The draft is gone and nothing was saved.
   Fix: keep the draft in sessionStorage. Drop the key, and merge an incoming ref into refs in an effect.

MEDIUM

4. Stale diagram workspace overwrites a newer save from another tab
   src/features/diagram/DiagramPage.tsx:64-65, :79 (useState(stored ?? fresh) never resyncs), :84-91 (save writes local lines)
   Scenario: open the same diagram in two tabs. Tab B saves. Tab A receives the merge (src/state/otherTabs.ts:20-21) but keeps its older lines, and its next Save silently replaces B's version.
   Fix: key Workspace by the saved record's updatedAt in Loader, or warn when the stored version has changed.

5. Memory verse removed in one tap; review progress lost
   src/features/memorize/MemorizePage.tsx:52-57
   Scenario: a misclick on the trash icon soft-deletes the card's ease, interval, stage and due date. No confirm, no restore.
   Fix: window.confirm in onClick, as PrayerPage.tsx:172 does.

6. Lesson item removed with its typed comment, no confirm or undo
   src/features/lessons/LessonEditor.tsx:70, :126-128
   Scenario: one tap on a passage's Remove icon deletes a long comment. The lesson-level delete asks first (line 84); item removal does not.
   Fix: confirm when block.text.trim() is non-empty.

7. "Start over" and "My diagrams" discard unsaved diagram edits
   src/features/diagram/DiagramPage.tsx:207-208
   Scenario: rearrange phrases, then tap Start over. All edits are replaced by fresh with no prompt. Tapping My diagrams unmounts the Workspace with no guard.
   Fix: confirm on Start over when lines differ from stored ?? fresh. Guard or autosave before the link navigates.

8. "Today's" seasonal passage moves to the next day at noon
   src/content/seasons.ts:124, used at src/features/seasons/SeasonsPage.tsx:60 (date from :15 keeps the time of day)
   Scenario: Math.round((now - localMidnight) / DAY) rounds up after 12:00. On Dec 24 at 14:00 the card shows the second Christmas passage. After noon on every season day it shows tomorrow's reading. today is also captured once at mount, so it goes stale past midnight.
   Fix: normalise date to local midnight before subtracting. Refresh today on a timer or on focus.

9. Clearing the reminder time silently disables reminders and writes an invalid calendar entry
   src/features/reminders/RemindersSection.tsx:70-71; src/features/reminders/schedule.ts:16-17 (NaN comparison, never due), :22 and :44 (DTSTART:...T00)
   Scenario: type=time reports '' while the field is cleared or partly typed. updateSettings stores it unvalidated (src/state/settings.ts:87-89). isDue is always false with no message. "Add to my calendar" exports DTSTART:20261229T00.
   Fix: ignore empty values in onChange. Validate /^\d{2}:\d{2}$/ in isDue and calendarFile, and show a notice when the time is invalid.

10. Print: changing "From chapter" leaves the old "From verse" in state
    src/features/print/PrintPage.tsx:70-74 (update sets only first), :100 (input shows the clamped value), :159 (filter uses the unclamped from)
    Scenario: From verse 25 in chapter 1, then set From chapter to 2 (3 verses). The field shows 3, but chapter 2 prints only its heading because verses below 25 are dropped.
    Fix: in update, when change.first is set, clamp: from: Math.min(next.from, verseCount(next.first)).

11. Bookmark toggle duplicates an orphaned bookmark
    src/features/annotate/bookmarks.ts:8-10 vs src/features/annotate/Bookmarks.tsx:20-23 (orphans shown under Quick bookmarks), :93-94 (collection delete leaves member collectionId set)
    Scenario: delete a collection that holds bookmark X. X now shows under Quick bookmarks. Toggling X's verse adds a second bookmark, because the filter excludes anything with a collectionId. Toggling again removes only the new one, and X stays visible.
    Fix: on collection delete, save member bookmarks with collectionId undefined. Or in toggleBookmark, treat bookmarks whose collection no longer exists as quick.

12. Presentation shows "Loading..." forever for an empty queue; an unknown lesson id silently shows John 3:16
    src/features/present/PresentPage.tsx:79-81 with src/ui/controls.tsx:162-166 (Status shows Loading whenever there is no error); fallback at :25-28
    Scenario: present a lesson with no passages, or only talking points. Slides are [], so Status reads "Loading..." indefinitely. A stale ?lesson= id presents John 3:16 with no message.
    Fix: if (slides.data && !slide) render an Empty ("Add a passage or heading to show here."). Show a not-found message for an unknown lesson.

13. Keyboard focus stranded when a move or next control becomes disabled (WCAG 2.4.3)
    src/features/lessons/LessonEditor.tsx:120, :123; src/features/annotate/Bookmarks.tsx:162, :169; src/features/present/PresentPage.tsx:102, :108
    Scenario: Move-up on the second item moves it to the top. Its focused Move-up button is now disabled, so focus is stranded on a disabled control. Same when Next reaches the last slide.
    Fix: keep the button enabled with aria-disabled and make onClick a no-op. Or move focus to the sibling control after the action.

LOW

14. Only the first same-day milestone is ever shown
    src/features/seasons/MilestoneBanner.tsx:12-14 (find), :10 and :27 (one dismissed id in sessionStorage)
    Scenario: two dates on one day (e.g. a wedding and a remembrance day). The second never appears, and dismissing the first hides it for the session.
    Fix: filter the matches. Store dismissed ids as a list. Show the first undismissed match.

15. One undecodable record crashes pages and cannot be removed
    src/features/memorize/MemorizePage.tsx:39, :70; src/features/prayer/PrayerPage.tsx:138; src/features/lessons/AddMaterial.tsx:97; merge does no validation at src/state/merge.ts:14-29
    Scenario: an incoming bookmark or memory card whose ref decodeRef rejects throws in render (Memorize list, Prayer page, every lesson editor). Bookmarks hides it (Bookmarks.tsx:132), so it cannot be deleted from the UI.
    Fix: drop records with undecodable refs in mergeRecords, or add null guards as Bookmarks.tsx:132 does.

16. One-tap removals and profile overwrites without confirm
    src/features/annotate/Highlights.tsx:76-81; src/features/annotate/Bookmarks.tsx:174-176; src/features/seasons/SeasonsPage.tsx:111-116; src/features/display/Profiles.tsx:65-67 (Update to current overwrites), :71-73 (Delete)
    Scenario: a misclick removes a highlight, bookmark or date, or deletes a saved profile. None offers undo.
    Fix: confirm, or offer an undo toast that restores the soft-deleted record (the tombstone already exists).

17. Toolbars announce arrow-key navigation that does not exist
    src/features/present/PresentPage.tsx:97-101, with arrows captured globally at :59-62; src/features/diagram/DiagramPage.tsx:143-147
    Scenario: screen-reader users hear a toolbar, which implies arrow-key navigation (WAI-ARIA APG). Arrow keys change slides instead, and Tab is the only way across the controls.
    Fix: use role="group", or implement a roving tabindex.

18. Dead ends and silent failures
    src/features/memorize/MemorizePage.tsx:75 (returns before the Back button at :114-116, so a load error leaves no way back); src/features/plans/PlansPage.tsx:86-100 (empty list when filters match nothing, no message); src/features/lessons/Handout.tsx:43 (clipboard rejection unhandled, no feedback)
    Fix: render Back in the error branch. Add an Empty for no matches. Wrap writeText in try/catch and notify on failure.

19. Identical accessible names on repeated row buttons (WCAG 2.4.6)
    src/features/annotate/Highlights.tsx:77 ("Remove highlight"); src/features/memorize/MemorizePage.tsx:53 ("Remove memory verse"); src/features/prayer/PrayerPage.tsx:171 ("Delete entry"); src/features/annotate/Notebook.tsx:68 ("Edit")
    Scenario: the button list reads "Edit, Edit, Edit" with no note context.
    Fix: include the reference or title in the label, as Bookmarks.tsx:174 does.

CHECKED, NO ISSUE FOUND

- No dangerouslySetInnerHTML, unsafe href/src, or target="_blank" in scope.
- Hooks are called before every early return.
- Timers and listeners are cleaned up: PagedPreview resize, PresentPage keydown, reminder interval via src/app/App.tsx:204-215, Dictation unmount, useResource cancel flag.
- Easter, Advent and Thanksgiving date math is correct (Easter 2026 = Apr 5, checked by hand). Plan rescheduling is correct.
- NoteEditor's history: [] is overwritten by the store (src/state/library.ts:35-36), so it is not a bug.
- eslint.config.js enables react-hooks rules as errors. No jsx-a11y plugin is configured; adding it would catch items 13 and 19.

NOT CHECKED: lint, typecheck, tests and builds (ruled out by scope); browser behaviour (focus on disable, clipboard, speech recognition); colour contrast (background tokens not computed); sync peer and reflect/search code beyond what these features call.
RISK: findings come from static reading. Items 4 and 9 depend on multi-tab and settings flows I did not run.
