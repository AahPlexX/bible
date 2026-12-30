# Audit findings: Data, sync, sharing

Read-only audit of /home/user/bible (scope: src/state and src/features/{sync,groups,live,bundles,archive,privacy,share,settings}). No files edited; no lint, typecheck, tests or builds run. Verdict: BLOCK. 11 HIGH, 6 MEDIUM, 3 LOW.

HIGH

1. Write failures are swallowed and the UI reports success
   File: src/state/library.ts:53 (save at :37, merge at :46)
   Issue: setItem returns the IndexedDB promise. Persist's setState wrapper returns it (zustand middleware.mjs:534-545) and save/remove/merge never await or catch it.
   Scenario: Quota is reached. The note saves in memory, the input clears, the rejection goes unhandled, and the note is gone after reload. Every write rewrites the whole blob, so once the library outgrows quota every later save fails the same way.
   Fix: Add .catch() in the storage adapter that sets an error flag and calls notify; warn before unload while a save is failing.

2. Concurrent edits to non-note records are silently discarded
   File: src/state/merge.ts:23-26, 31-33
   Issue: conflictCopy returns undefined unless both sides are notes, so the older side of a concurrent edit is dropped.
   Scenario: Phone and laptop each add a follow-up to the same prayer offline. On sync the later record's followUps replaces the other, and that follow-up is gone everywhere. Same for lesson blocks, customPlan days, collection name/intro.
   Fix: Generalize the conflict copy to all user-authored kinds, or merge array fields (followUps by at).

3. A stale device re-shares a note the owner made private
   File: src/state/merge.ts:23-24, 36; src/features/annotate/NoteEditor.tsx:38; src/features/privacy/publish.ts:40
   Issue: visibility lives inside the whole record, so it follows LWW with the text. The conflict copy spreads ...older, including its visibility.
   Scenario: Laptop sets "Only me" at t1. Phone, still showing the group share, edits a typo at t2 > t1 and syncs. The phone's record wins, publish recreates the group copy, and the private choice is undone.
   Fix: Store visibilityAt and resolve visibility by it in mergeRecords; set visibility: undefined in conflictCopy.

4. Leaving a group keeps the room open and keeps publishing to it
   File: src/features/groups/GroupPage.tsx:280-284 (leave), :59-61 (connect effect, no cleanup); src/features/privacy/publish.ts:39-52
   Issue: Only pairing calls disconnect (grep), and planCopies never checks that the group still exists.
   Scenario: After leaving, the device stays in the room, still merges incoming group posts, and still counts as a connected member for others. Each edit to a note still set to the left group republishes its text to that group. The visibility select has no matching option, so it cannot show the group.
   Fix: Call disconnect(group.id) in leave, return () => disconnect(group.id) from the effect, and skip items whose visibility.groupId has no live group record.

5. Choosing a group publishes at once, with no confirmation
   File: src/features/privacy/VisibilityControl.tsx:16-23, 34-37; src/features/privacy/publish.ts:62-67
   Issue: change() saves visibility and the subscription sends a copy immediately. No confirm, no undo.
   Scenario: A keyboard user tabs onto the closed select and an arrow key changes the value. The private note is sent to the group and delivered copies cannot be recalled. This breaks "Nothing is shared unless the visitor says so."
   Fix: Add if (value && !window.confirm(...)) return before saving, as GroupPage.tsx:281 does for leaving.

6. Withdrawn shared copies keep their text and reach members who join later
   File: src/state/library.ts:43; src/features/privacy/publish.ts:66; src/features/sync/channel.ts:17-23, 35; src/features/sync/peer.ts:53
   Issue: A tombstone is the full record, belongsTo ignores deleted, and onPeerJoin sends everything the channel allows.
   Scenario: Owner shares a note to a group while member B is offline, then makes it private. The tombstoned copy still carries the text. When B connects, peer.ts:53 sends it and B keeps it (hidden, but exported by export.ts:27-34). A left group's secret is kept the same way and lands in "Restorable backup" (ArchiveSection.tsx:63).
   Fix: When tombstoning, blank content fields (text, ref, name; a placeholder secret for groups since the schema requires one). Schema validation and deletion still work.

7. Any group member can overwrite or delete other members' records
   File: src/features/sync/channel.ts:36-37; src/features/sync/peer.ts:57-65; src/state/merge.ts:22-24
   Issue: The incoming check compares only groupId, LWW uses the sender's updatedAt, and author is self-asserted and never checked against the sender.
   Scenario: A member sends {kind:'comment', id:<another member's comment id>, groupId, author:'x', text:'', deleted:true, updatedAt:Date.now()+1}. Every device tombstones that comment. Ids are visible to all members, so the same works for question, answer, shared and groupProgress.
   Fix: Accept an update to an existing group record only if record.author === local.author, and clamp updatedAt. This stops casual overwrites; forged names need per-member signing.

8. A malformed start date freezes the tab in an infinite loop
   File: src/features/plans/schedule.ts:19-30 (loop :23-29); callers src/features/plans/PlansPage.tsx:112 (in render, list at :45-48) and src/features/groups/GroupPage.tsx:49, :55; unchecked input src/state/records.ts:89, :111
   Issue: new Date('soonT12:00:00') is Invalid, so getDay() is NaN, includes(NaN) is false, and for(;;) never exits.
   Scenario: A plan or group with startDate "soon" (or "", or "2026-13-01") arrives by backup restore, sync or invite link. The Plans page hangs on every visit because the record persists. Opening that group hangs the same way.
   Fix: Validate startDate as a real calendar date in the schemas. In dateOfReading, return or throw when Number.isNaN(date.getTime()), and bound the loop.

9. A peer's question with a bad ref crashes the group page
   File: src/features/groups/Questions.tsx:37; src/features/groups/GroupPage.tsx:198, :204; unchecked input src/state/records.ts:135
   Issue: formatRef(decodeRef(question.ref)!) passes undefined to formatRef, which destructures it and throws during render.
   Scenario: A member posts a question with ref "x". Every member's group page throws into the route error page. The record syncs and persists, and no UI removes it, so the group stays unusable.
   Fix: Filter at GroupPage.tsx:198 with decodeRef(item.ref), and return null in QuestionThread when it is undefined.

10. A failed startup read leaves the app on "Loading…" with no error
    File: src/state/library.ts:50-55; src/app/App.tsx:193-198, :217; src/ui/controls.tsx:162-166; zustand drops the error at node_modules/.pnpm/zustand@5.1.1_@types+react@19.3.4_react@19.3.1/node_modules/zustand/esm/middleware.mjs:601-608
    Issue: A rejected getItem never sets hasHydrated, and the fallback renders <Status /> with no error branch.
    Scenario: IndexedDB cannot be opened (for example, the browser blocks site data). The app shows "Loading…" permanently, with no message and no retry.
    Fix: Capture the hydration error via onRehydrateStorage into a store, and render <Status error={...} /> with a retry at App.tsx:217.

11. Heading level skipped in verse questions
    File: src/features/groups/Questions.tsx:42
    Issue: The <h4> viewpoint headings sit under the page's <h2> with no <h3> between them.
    Scenario: Screen-reader heading navigation jumps h2 to h4 and breaks the outline. Rated HIGH per the review rubric.
    Fix: Use <h3> and adjust classes.

MEDIUM

12. Timestamps from files and peers are unbounded, and export fails on them
    File: src/state/records.ts:16-17; src/state/merge.ts:23; src/features/archive/export.ts:36, :58, :90, :121; src/features/archive/ArchiveSection.tsx:24-26
    Issue: count accepts any safe integer for updatedAt and createdAt. date() calls toISOString(), which throws above 8.64e15, and export.ts:121 throws on a bad diagram ref. The catch always reports "not available offline."
    Scenario: A restored file has a note with updatedAt 9007199254740991. Its timestamp stays inflated, so concurrent edits from devices that have not yet received it lose every merge. The readable export fails with a misleading message. A device whose clock runs far ahead has the same effect.
    Fix: Reject or clamp createdAt/updatedAt above now + 1 day in parseRecords. Guard date() and the diagram ref, and narrow the catch to passage-loading errors.

13. Imports and peer payloads have no size limit; restore has no preview or undo
    File: src/features/sync/backup.ts:25-27; src/features/sync/peer.ts:57-60; src/features/live/session.ts:43; src/features/archive/ArchiveSection.tsx:29-33; src/features/groups/GroupPage.tsx:276-278
    Issue: file.text() and JSON.parse run before any size check. The 100k cap at records.ts:211 applies only after parsing. Restore merges at once, including newer tombstones and settings, with no count and no undo. A bad group file reports "Merged 0 items."
    Scenario: A very large file is read whole into memory with no message. A crafted restore with a newer settings record and tombstones overwrites settings and removes records, with no way back.
    Fix: Cap file.size and peer payload length before parsing. Show a count and confirm before merging, keep a pre-merge snapshot for undo, and report invalid files as errors.

14. Share links and shared copies exceed the limits their receivers enforce
    File: src/features/bundles/fromRecords.ts:17, :23-24; src/features/bundles/bundle.ts:7, :9-10, :30, :55; src/features/privacy/publish.ts:27; src/features/privacy/VisibilityControl.tsx:25-28
    Issue: bundleFor does not apply the 300-item or intro caps that decodeBundle enforces, and it cuts notes to 5000 chars with no warning. encodeBundle throws "Too large" (bundle.ts:30), which copyLink does not catch.
    Scenario: A collection with 301 bookmarks, or a note over 5000 characters, shows "Link copied," but the recipient gets "damaged." A large pack makes the click do nothing.
    Fix: Enforce the same caps when building and tell the user before copying. Wrap copyBundleLink in try/catch.

15. Async failures have no catch and no feedback
    File: src/features/sync/peer.ts:34-45; src/features/sync/pairing.ts:29, :44; src/features/groups/GroupPage.tsx:60; src/features/live/session.ts:93; src/features/sync/SyncSection.tsx:33-36; src/features/share/CardPage.tsx:103-106; src/state/otherTabs.ts:28, :30
    Issue: connect sets peers[room] = 0 before the import and join run. A failure becomes an unhandled rejection and the UI still says "Waiting…". createImageBitmap and the catchUp JSON parse have no catch.
    Scenario: Relay blocked or device offline. Pairing never completes and the screen says "Waiting for your other device" indefinitely. An unsupported image type fails silently.
    Fix: Wrap connect in try/catch and set an error state in useConnections, rendered in SyncSection and GroupPage. Add catches to the listed handlers.

16. Group checkmark IDs are built from the display name
    File: src/features/groups/GroupPage.tsx:125-126, :137-138
    Issue: groupProgress:${groupId}:${displayName}:${day} is identical for everyone with that name.
    Scenario: Two members named "Sam" share an id. Sam B sees their own day as already read, and unchecking it removes Sam A's checkmark on every device.
    Fix: Include a per-device id (deviceId() in src/features/sync/position.ts) in the key.

17. Every save rewrites the whole library; bulk operations repeat it
    File: src/state/library.ts:53; src/state/otherTabs.ts:23-26; src/features/sync/peer.ts:69-72; src/features/privacy/publish.ts:73; src/features/bundles/fromRecords.ts:32-34; src/features/reader/ReaderPage.tsx:133
    Issue: Each write serializes all records. Every subscriber (one per connected room, plus cross-tab sync and sharing) rescans all records on each change. importBundle saves one bookmark at a time (about 300 full writes), and each chapter change saves position.
    Scenario: On a large library each highlight or chapter change stalls the main thread. Importing a 300-item pack runs hundreds of full serializations.
    Fix: Batch multi-record writes into one setState, debounce the IDB write, and store per record instead of one blob.

LOW

18. Records keyed by untrusted id collide with Object.prototype names
    File: src/state/merge.ts:6, :17, :22-23; src/state/records.ts:11
    Issue: records is a plain object indexed by a peer-supplied id.
    Scenario: A peer sends id "constructor" or "**proto**". merged[id] returns an inherited value, so the record is silently dropped and a function becomes an own property. Only the sender's own records are affected.
    Fix: Use Object.hasOwn in the lookups, or a Map.

19. Settings values reach the calendar file unescaped
    File: src/features/reminders/schedule.ts:22, :44; src/state/records.ts:104; src/state/settings.ts:79; src/features/reminders/RemindersSection.tsx:28-33
    Issue: settings.value is z.record(shortText, z.unknown()), so reminderTime is never checked before it is written into DTSTART.
    Scenario: A restored backup sets reminderTime to a string with CRLF and iCalendar lines. "Add to my calendar" writes those extra properties into the file.
    Fix: Validate reminderTime as HH:MM and check known settings keys with a schema.

20. Conflict copies stop being detected after 30 edits
    File: src/state/library.ts:36; src/state/records.ts:68; src/state/merge.ts:34
    Issue: history keeps 30 timestamps, so an ancestor more than 30 edits old is not recognized.
    Scenario: A device offline through 31 or more edits syncs an old version, and a duplicate "(Earlier version from another device)" note appears.
    Fix: Raise the cap in both places, or compare version counters.

Checked, no issue

- Hooks: react-hooks rules are at error (eslint.config.js:16-20). No conditional hooks in scope. The one effect missing cleanup is finding 4.
- XSS: no innerHTML, dangerouslySetInnerHTML, insertAdjacentHTML, window.open or target="_blank" under src. Peer and file text renders as text; links are internal. The Markdown export (export.ts:48-131) writes raw text, a risk only in an HTML-rendering viewer.
- Secrets: the only env use is BASE_URL (src/bible/data.ts:19).
- Prototype pollution: no global path; only spreads and Object.assign with fixed keys. The key-collision issue is finding 18.
- Decompression: bundle decode is bounded at 60 KB input and 500 KB streamed output (bundle.ts:18-19, :29-30).
- Hydration order: UI and watchers wait for hasHydrated (App.tsx:193-217), so no UI write precedes load. The failure path is finding 10.
- zod: all inbound paths parse (peer.ts:65, backup.ts:18, otherTabs.ts:16,21, invite.ts:16, bundle.ts:45). Gaps: settings and profile value (records.ts:104,161), unbounded numbers (records.ts:12-17), date strings (records.ts:89,111), refs (records.ts:135).
- Invite secrets stay client-side (hash router at App.tsx:161, link at GroupPage.tsx:88).
- Leave-group has a confirm (GroupPage.tsx:281); stopping a plan has one (PlansPage.tsx:131).

Out of scope, same patterns: NoteEditor.tsx:72-78 deletes a note with no confirm or undo. DiagramPage.tsx:38 and MemorizePage.tsx:39 use the unguarded formatRef(decodeRef(...)!) pattern.

Not checked: lint, typecheck, tests and build (not run, per instructions). Trystero internals (message size limits, send semantics) and browser behavior (select arrow keys, object-URL revocation) were not verified. Files outside the listed areas were read only where they sit on a call path.
Risk: Findings 1-4 and 8-10 come from reading the code only. Reproduce them before fixing, especially the tab-freezing loop in finding 8 and the write-failure path in finding 1.
