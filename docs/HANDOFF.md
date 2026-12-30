# Handoff

## State

- Work lands directly on `main`; pushing it runs lint, unit tests, build, browser
  tests and deploys to GitHub Pages (`.github/workflows/deploy.yml`).
- December 2026 audit: 98 findings in five areas, tracked in
  [audit/README.md](audit/README.md).

## What changed

- Deletes offer Undo (`removeWithUndo`); unsaved writing survives navigation
  (`ui/useDraft.ts`); failed loads offer Try again (`useResource().retry`).
- Failed reads and writes of saved data are reported instead of failing silently.
- Sharing asks first; group records change only by their author; imports and links
  are size limited; a bad start date can no longer hang a page.
- Lazy parts recover from a failed download; saved offline packs can be updated;
  only Latin fonts are precached.
- Pages set their own title and take focus on arrival.
- The home page lists every destination, grouped, above the books.

## Releasing

For a change readers will notice, bump `version` in `package.json` and replace the
notes in `src/app/releases.ts`. An open app keeps its version and offers **Update**
beside the version number (the build publishes the notes as `releases.json`). The
browser also applies a waiting version once every tab of the site has been closed; the
notes then appear once in a pop-up.

Phone usability findings and their state: `docs/audit/mobile.md`.

## Verify

```sh
pnpm lint && pnpm test && pnpm build && pnpm test:e2e
```

`SYNC_TEST=1 pnpm test:e2e sync` needs the public relays and is skipped otherwise.

## Known limits

- Deleted records saved before this audit still hold their words on the device.
- Group author names are not signed, so a member who forges one is not detected.
  A renamed member cannot change their older group posts.
- The whole library is stored and rewritten as one value.

## Next step

Run the site on a real phone, offline and with a screen reader, and run the two-device
sync tests; none of these can be done from a build container.
