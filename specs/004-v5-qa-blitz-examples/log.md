# Decision log: v5 examples and tests after the QA blitz (VIDEO-21618)

## Decisions (2026-12-23)

- **`gtag` without Google's script.** The page defines the standard `dataLayer` and `gtag`, as Google's snippet
  does, but does not load `googletagmanager.com/gtag/js`. The player calls the same function, and the page sends
  no hit to a real property. The Events tab lists the hits.
- **The page's CSS caused the invisible widget, not the player.** `workbench.css` set `display: block` on
  `.player .media > cld-video-player`, which beat the widget's `display: flex`: the vertical list was 568 x 0 px at
  1280 px. The rule only sizes the page before the player loads, so it now has no specificity (`:where`).
- **The player works around the menu bug (user's decision; it replaces an `it.fails` test).** `@videojs/core` marks
  the current item one animation frame after a menu opens; an Arrow down before that frame started from the top of
  the list. `src/features/shared/menu-keys.ts` marks the item when the key arrives, with Video.js's own
  `highlightInitialItem()`. It is on all the control bar menus: speed, source switcher, chapters and captions. The
  test holds the frame during the keys. The bug is on stock Video.js 10.7.0; `menu.js` is identical in 10.10.0.
- **The "autoplay-on-scroll renders and plays" test scrolls to the player first.** It could fail when the feature's
  chunk loaded after the test played the player: the player was out of view, so the feature paused it, as designed.
  The race is on `v5` without this change too, but the new tests add load and made it show.
