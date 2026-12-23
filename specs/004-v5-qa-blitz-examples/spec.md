# Feature Specification: v5 examples and tests after the QA blitz

**Ticket**: VIDEO-21618 | **Created**: 2026-12-23 | **Base**: `v5` (2c114a5b)

The player fixes F1 to F12 of the same ticket are in `specs/003-v5-qa-blitz-fixes`. This feature has
the examples site, the tests, and one player fix: fast keys on the menus.

## Requirements

- **FR-001**: The Google Analytics example defines `gtag` on the page, so the feature runs and a tester sees
  its hits in the Events tab. The Code tab shows the same lines. The page sends nothing to Google.
- **FR-002**: The playlist widget shows its tiles in every delivery (CDN, npm, custom element), in the vertical
  and in the horizontal layout.
- **FR-003**: Space, Arrow down and Enter on the speed menu, with no wait between the keys, set the next speed. The
  other control bar menus work the same way.

## Acceptance

1. Open `google-analytics`, play: `Player Load`, `Video Load`, `Play` and `Start` are in the Events tab with the
   source `gtag`, with no console warning and no request to a Google host.
2. Open `playlist-widget` with `delivery=element`: the vertical list is beside the player and has a height.
3. With rates 0.5, 1, 1.5 and 2, the fast keys set 1.5x from 1x, and the focus goes back to the button.

## Out of scope

- Real hits to a Google Analytics property (needs a property for this site).
