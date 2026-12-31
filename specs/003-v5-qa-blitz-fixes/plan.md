# Plan: v5 QA blitz fixes

## Approach

Three small PRs against `v5`, one branch each, stacked only when a later PR needs an earlier one:
`fix/v5-qa-a11y-memory` (F1, F2, F3, F5), `fix/v5-qa-layout-skin` (F4, F6–F9), `fix/v5-qa-debug-docs` (F10–F12 and
the `MIGRATION.md` lines). Reproduce each bug in a test first, then fix with the least code, Video.js 10 aligned.

- F1: `media.tabIndex = -1` in `src/player/create.ts`, as v4 did.
- F2: on `focusin` of `<media-controls>` with `:focus-visible`, `player.store.requestControlsLock()`; release on
  `focusout` that leaves the controls.
- F3: in dispose, remove every `<img>` `src` before the player leaves the page (see `log.md`: the reason is a Chrome
  viewport listener, not the picture itself).
- F5: show the seek preview on keyboard focus only after a seeking key (`data-cld-keyed` on the time slider).
- F4, F6–F9, F10–F12: in their PRs; each step is planned when it starts, in `log.md`.

## Files and components

PR 1: `src/player/create.ts`, `src/player/element.ts` (store type), `src/skins/v4/skin.css` (preview rule),
`test/browser/skin/keyboard.test.ts`, `test/browser/skin/time-slider.test.ts`, `test/e2e/a11y.spec.ts`,
`test/e2e/dispose.spec.ts`.

## Rejected alternatives

- F2, lock on any focus: a mouse click on play would keep the controls up until the focus leaves.
- F3, clear the `src` after the removal (the action plan's wording): Video.js already does that, and it is what keeps
  the player alive in Chrome.
- F5, show the current time on focus: needs a write into Video.js slider state, which has no API for it.

## Risks and rollback

- F2: a lock that never releases keeps the controls up. The release runs on every `focusout` out of the controls, and
  Video.js drops every lock on dispose.
- F5: the preview no longer shows on a bare Tab focus; it shows from the first arrow, Page, Home or End key.
- Each fix is a small, separate change; revert the commit to roll back.
