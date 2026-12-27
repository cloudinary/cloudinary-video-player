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
- Opened as #1157 on the user's yes.

## implement: PR 2

- Branch `fix/v5-qa-layout-skin` from `origin/v5` (2c114a5b), opened as #1158.
- F6: a cue shows only once playback started, by the Video.js poster rule (`!paused || currentTime > 0`); the overlay
  renders again on `play` and `seeked`. Test seeks to 0 so Chromium and Firefox compute the cue as Safari does.
- F9: the mute button is the volume popover trigger (`commandfor`, as the upstream compat skin), and a trigger click
  closes the popover. While the popover is open, a capture `click` listener calls `setMuted` and stops the toggle.
  Rejected: a separate trigger element (a second way to open the popover). `setMuted`, `muted`, `volume` added to
  the store type.
- F4: card 38.7% of the player (v4), compact padding, description clamped to two lines; under 42rem (v4: 768 px)
  no image, smaller title, one line, so it fits at 360 px. The "Next video" button's `::after` covers the card: one
  control, one name, click anywhere plays (recommendations pattern). Own overlays take an optional `className`.
- F7: a `ResizeObserver` on the bottom bar sets `--cld-bar-height`; the big play `top` is
  `max(size/2, min(50%, 100% - bar - size/2 - gap))`, gap `spacing*4` (clear of the time-slider hit area). Before the
  first play the bar is hidden, so the button stays centered (the advisor caught that it moved up; a test
  reproduced it). Layout tests wait for `currentTime > 0` before they pause.
- F8: not reproduced, no change. Probes in Chromium (MP4 and HLS, from a played and an unstarted state): the old
  media is emptied (`readyState` 0) about 9 ms after `source()`, before the next frame.
- Checks: Chromium browser suite 421 pass (one ads flake, passes on rerun); Firefox failures all also fail on base
  `v5` (three keyboard tests, lazy focus ring and no-controls fixed by #1157; captions "manifest default" is a
  separate follow-up). WebKit does not start locally: Safari check of F6 left to the user.

## implement: PR 3

- Branch `fix/v5-qa-debug-docs` from `origin/v5` (2c114a5b), opened as #1159.
- F10: `unknownPaths()` reports keys of table specs that are not in the table (`controlBar.volumePanel`,
  `colors.link`). Debug report only, no runtime change.
- F11: each check carries a short `accepts` label ("a boolean", `"touch", "all" or false`); the invalid-value
  warning ends with "Use …". A table spec gives "an object". Rejected: a separate label map (two places per option).
- `ads.debug` now warns: v4 read `ads.denug` (typo), so it had no effect in v4 either. Added to the v4 sample
  expectations and MIGRATION.md.
- F12: README links point to `docs/v5/MIGRATION.md` on the `v5` branch (no v5 tag yet; relative links 404 on npm).
- MIGRATION.md: jump buttons hide under 30rem, picture-in-picture under 22.5rem, speed under 17.5rem (keys and
  gestures still work); the controls stay usable under the recommendations end screen.
- Checks: lint, type check, unit tests (480), size unchanged (loader 5.92 KB, CSS 12.84 KB).

## test: QAgent on #1157 and #1158

- Medium (#1157): after a Tab into the controls, a mouse click on the seek bar kept the F2 lock. Fix: a
  `pointerdown` in the controls releases it, in the capture phase (the sliders stop the event). Test fails without
  the fix (controls up after 8 s); passes in Chromium and Firefox.
- Low (#1158): the card was 35.6% at 900 px because of the dialog `max-width` (320 px); `max-width: none` on the
  card, test at 1000 px. The user chose "do what makes sense, keep it simple" for both.
- Low, no change: the 42rem breakpoint follows the root font size (all skin breakpoints are in rem); at 240 px the
  big play button touches the seek bar by about 7 px (better than base, below the supported width).
- Not tested: Safari (F6) and touch.

## implement: v4 visual parity

- Branch `fix/v5-v4-visual-parity` from `origin/v5` (7d7eceba), one commit per fix, one PR. Source: the side-by-side
  QA of v4 and v5 (screenshots of the parent session). The user: "fix them here, separate commits, one PR".
- Mute button: an HLS or DASH source wraps `<video>` in `<hlsjs-video>`/`<dash-video>`; Video.js syncs the volume
  state on attach and `volumechange` only, so a muted start showed as unmuted. `play()` copies `muted` to the store
  once the wrapper is attached.
- Time slider: `thumb-alignment="center"`, so the fill starts at 0 and ends at the track end (edge alignment left
  12 px at each end). The volume slider keeps `edge`.
- Highlights graph: 30% of the text color, as v4.
- Recommendations: the controls hide while the end screen shows, as v4. This reverses the PR 3 note ("the controls
  stay usable"); the MIGRATION.md line is removed.
- Next-up card: one line (icon, "Next video:", title), 36 px high at 640 px, as v4.
- Error screen: centered, with the v4 info icon.
- Scrim: the v4 40% backdrop from the top of the control bar, 5rem up (spec 001 log updated). Corners: square.
- Time text: weight 300 and 8 px around the "/", as v4. Not taken: the 0.8 duration opacity (4.3:1 over a white
  frame, under AA) and the v4 "0:12 / 44:30" minutes format (Video.js pads to the duration; a custom format would
  replace `<media-time>` for no gain).
- Speed label 18 px ("1×"), a long rate keeps the earlier size so it fits. Settings after picture-in-picture
  (v4 order: speed, picture-in-picture, settings, fullscreen). The "×" glyph stays (D8, open).
- Quality list: the menu takes all the free height (no 224 px cap), so 1080p shows at 640x360. One click, as v4
  (the user's choice): with one choice only, the gear opens that list and hides the way back. With Quality and
  Audio both, the Settings page stays. Rejected: a separate quality button (a second menu, one more bar button).
  The "Auto (360…" cut of the QA shot did not show in the tests; that hint now shows only with both choices.
- Captions, defaults: 15 px at 360 px high (5% of the height less the control bar, as v4), weight 500 (v4 asked
  for 700 but loaded Inter 400 only, so the browser drew a lighter synthetic bold), fixed above the control bar also
  while it hides, near the bottom edge without controls. A `box` is no longer moved by the control bar.
- Captions, per option (v4 source `styled-text-tracks`, `text-tracks-manager`; v5 `features/captions`):

  | Option | v4 | v5 | Result |
  |---|---|---|---|
  | `theme` default | bold, shadow, no background | same, weight 500 | fixed (size, weight, place) |
  | `theme: videojs-default` | sans-serif, 400, 50% black box | same | same |
  | `theme: yellow-outlined` | #fef94a, 1 px black outline | same | same |
  | `theme: 3d` | white, four pink shadows | same | same |
  | `theme: player-colors` | text color on accent, base glow | same | same |
  | own theme name | class `cld-styled-text-tracks-theme-<name>` | class `cld-captions-theme-<name>` | works, class renamed (MIGRATION) |
  | `fontFace` | Google font, on the cue | Google font, on the cue | same |
  | `fontSize` | on the cue, relative to the default | same | same |
  | `gravity` (9 values) | row and alignment | `data-y`, `data-x` | same |
  | `box` | size and move from the top left | same | fixed (no control-bar move) |
  | `style` | any CSS, `!important` | any CSS, inline | same |
  | `wordHighlight`, `wordHighlightStyle` | `<b>` of a transcript | same | same |
  | `maxWords`, `timeOffset` | transcript cues | same (unit tests) | same |
  | transcript subtitles (`language`, no `url`) | video service per language | same | same |
  | `textTrackSettings` | Video.js 8 dialog | not in 5.0 (MIGRATION, planned 5.x) | known gap |

- Polish: the seek preview is 30% of the player (160 to 288 px), 8 px corners, a 1 px edge in the color of the
  time label (the user's choice). The replay icon is the v4 one, Material Design `ic_replay`: the user rejected a
  drawn one (the v4 replay-10 arrow around a play triangle).
- Pre-existing, not changed: in Firefox, "keeps the integrator's default and the viewer's off over the manifest
  default" and "takes the focus ring from the skin tokens" fail locally on `origin/v5` too.
- Checks: lint, type check, unit tests (502), browser tests in Chromium and Firefox (only the two Firefox failures
  above; the ads pre-roll and the floating-bar layout tests passed on a re-run), size: loader 4.21 KB, CSS 13.23 KB.
