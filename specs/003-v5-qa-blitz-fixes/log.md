# Decision log: v5 QA blitz fixes

## engage

- 2026-12-22: Sherpa engaged from a parent session. No repo flow file, no Spec Kit scripts in `.specify/` (only the
  constitution), so the default flow with Sherpa's templates. The user approved this flow: context, spec, plan +
  tasks (one plan for three PRs), implement per PR, test (one browser test per fix, keyboard tests in Firefox), docs,
  review (PR only on the user's yes). Left out: clarify (scope fixed by the action plan), analyze (cross-check by
  hand), monitoring (alpha, no rollout signals), cleanup (before merge, later).
- Tools: Jira connected (not needed: the action plan doc is the source), GitHub CLI logged in, QAgent available,
  Spec Kit missing.
- `specs/` exists in the repo: the artifacts are committed with PR 1.

## context

- Source: the Claude Doc action plan, section "Fix in the player" (F1–F13). F13 is a release step, out of scope.
- No finding was reproduced in a browser before this work: every fix starts with a test that reproduces it.
- Decision log of the rewrite: `specs/001-v5-videojs10-rewrite/log.md`. User prefers simple, Video.js-aligned fixes
  with accessibility kept.
- Readiness: requirements 90% (action plan with file:line), architecture 85%, existing implementation 80%,
  testing 85% (browser tests run Chromium in CI, Firefox nightly), UX 70% (F4 and F7 are layout calls). Proceed.

## implement: PR 1

- Branch `fix/v5-qa-a11y-memory` from `origin/v5` (2c114a5b), upstream unset so nothing pushes to `v5`.
- F1 reproduced: Firefox keyboard tests failed 3 of 4 with an extra `<video>` stop (outline `auto 1px`).
  `media.tabIndex = -1` removes it. A second Firefox-only failure was a test timing issue: `startAll()` paused at
  0:00, which Video.js counts as not started, so the bar was hidden; the helper now waits for `currentTime > 0`.
- F1 retest of the five pages: new e2e check in `a11y.spec.ts` walks every Tab stop on captions, chapters,
  seek thumbnails and AI highlights (each a control with a solid ring, no `<video>`). Ads already had "Tab reaches
  only the ad bar". All pass in Firefox (`E2E_FULL=1`); the new check fails without F1.
- F2: Video.js 10 `controls.js` only restarts its 2 s idle timer on focus. Lock with
  `player.store.requestControlsLock()` on a `:focus-visible` `focusin` in `<media-controls>`, release on a
  `focusout` that leaves it. Rejected: lock on any focus (a mouse click would keep the controls up). Added
  `requestControlsLock` to the `VideojsPlayer` store type. Test fails without the lock.
- F3: reproduced. The old test disposed in the ready callback; disposing after the poster loaded (or any ~1.5 s
  later) kept all 101 players alive. Heap snapshot retainer path: `HTMLDocument → MediaQueryMatcher →
  HTMLImageElement::ViewportChangeListener → <img class="media-poster-image"> → … → <video>`. Video.js's
  `<media-poster>` clears its image `src` in `disconnectedCallback`, after the removal; in Chrome a `src` change on a
  detached `<img>` registers a document viewport listener that is never removed. Fix: remove every `<img>` `src`
  before `player.remove()`. The action plan's "clear src in dispose" after the removal does not help (tried).
  `dispose.spec.ts` now disposes after the poster loads and checks the `src` is gone.
- F5: the preview shows `--pointer` time; a Tab focus does not move it (0:00 before any pointer move). Chosen
  option from the action plan: show the preview on keyboard focus only after a seeking key (Arrow, Page, Home,
  End), with `data-cld-keyed` on the time slider, cleared on `focusout`. Rejected: show the current time (no
  Video.js API to set the pointer). Reproduced in both Firefox and Chromium (the preview showed on Tab focus).
- Checks: lint, type check, unit tests (478) pass.
