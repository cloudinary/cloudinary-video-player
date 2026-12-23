# Decision log: v5 examples and tests after the QA blitz (VIDEO-21618)

## Decisions (2026-12-23)

- **`gtag` without Google's script.** The page defines the standard `dataLayer` and `gtag`, as Google's snippet
  does, but does not load `googletagmanager.com/gtag/js`. The player calls the same function, and the page sends
  no hit to a real property. The Events tab lists the hits.
- **The page's CSS caused the invisible widget, not the player.** `workbench.css` set `display: block` on
  `.player .media > cld-video-player`, which beat the widget's `display: flex`: the vertical list was 568 x 0 px at
  1280 px. The rule only sizes the page before the player loads, so it now has no specificity (`:where`).
- **The speed menu test is `it.fails`.** `@videojs/core` highlights the current rate one animation frame after the
  menu opens; an Arrow down before that frame goes to the first rate. With no control of the frame, the test failed
  in some runs only. The test holds the frame during the keys, so it gives 0.5x each time (12 of 12 in Chromium and
  in Firefox). When upstream fixes it, the test passes, `it.fails` reports that, and `it.fails` becomes `it`.
  Reproduced on stock Video.js 10.7.0 too; `menu.js` is identical in 10.10.0 (the latest).

- **The "autoplay-on-scroll renders and plays" test scrolls to the player first.** It could fail when the feature's
  chunk loaded after the test played the player: the player was out of view, so the feature paused it, as designed.
  The race is on `v5` without this change too, but the new tests add load and made it show.
