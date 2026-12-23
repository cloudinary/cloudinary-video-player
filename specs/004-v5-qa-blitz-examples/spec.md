# Feature Specification: v5 examples and tests after the QA blitz

**Ticket**: VIDEO-21618 | **Created**: 2026-12-23 | **Base**: `v5` (2c114a5b)

The player fixes F1 to F12 of the same ticket are in `specs/003-v5-qa-blitz-fixes`. This feature has only
the examples site and the tests; the player does not change.

## Requirements

- **FR-001**: The Google Analytics example defines `gtag` on the page, so the feature runs and a tester sees
  its hits in the Events tab. The Code tab shows the same lines. The page sends nothing to Google.
- **FR-002**: The playlist widget shows its tiles in every delivery (CDN, npm, custom element), in the vertical
  and in the horizontal layout.
- **FR-003**: A test presses Space, Arrow down and Enter on the speed menu with no wait between the keys.

## Acceptance

1. Open `google-analytics`, play: `Player Load`, `Video Load`, `Play` and `Start` are in the Events tab with the
   source `gtag`, with no console warning and no request to a Google host.
2. Open `playlist-widget` with `delivery=element`: the vertical list is beside the player and has a height.
3. The speed menu test states the correct result (1.5x from 1x) and says why it fails today.

## Out of scope

- Real hits to a Google Analytics property (needs a property for this site).
- A workaround in the player for the speed menu: the cause is in `@videojs/core`.
