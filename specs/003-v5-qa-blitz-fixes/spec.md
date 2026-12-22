# Spec: v5 QA blitz fixes

Source: "Video Player v5 QA blitz: verified findings and action plan" (Claude Doc,
https://claude.ai/artifact/8J9DYXA8oUhNV7Pjxt9CJ6), section "Fix in the player". Base: `v5` at 2c114a5b.
Testers used 5.0.0-alpha.1 (7d128fee).

## Problem

A one-day QA blitz on 5.0.0-alpha.1 logged 41 findings. A code check confirmed 12 player bugs (F1–F12) that need a
fix in this repo. F13 (publish alpha.2) is fixed on head and is a release step, not part of this work.

## User stories

- As a keyboard user, I reach every control once, see the controls while I use them, and get a correct seek preview.
- As a viewer, the Next up card, captions, big play button, poster and volume popover behave as in v4.
- As an integrator, a disposed player frees its memory, debug mode tells me about dropped and invalid options, and
  the README links to the migration guide work from npm.

## Requirements

PR 1, accessibility and memory:
- F1: the `<video>` is no Tab stop (Firefox gave it one, with no focus ring).
- F2: the controls stay up while the keyboard focus is in them; a mouse click focus does not lock them.
- F3: a disposed player is freed also after its poster loaded.
- F5: on keyboard focus, the seek preview never shows a stale pointer time (0:00).

PR 2, layout and skin:
- F4: the Next up card is sized from the player width (v4: 38.7%, image hidden under 768 px), and the whole card
  plays the next video.
- F6: the captions overlay shows no cue before the first play.
- F7: on 320–360 px players, the big play button does not cover the two-row control bar.
- F8: on a source change, the old frame does not show under the new poster.
- F9: a click on mute does not close the volume popover.

PR 3, debug and docs:
- F10: debug mode warns about dropped nested keys (for example `controlBar.volumePanel`).
- F11: the invalid-value warning says what the option accepts.
- F12: the README migration guide links are absolute.
- `MIGRATION.md`: end-screen controls stay usable; jump buttons hide under 30rem.

## Out of scope

- D1–D8 design decisions (pending the designer and product).
- The upstream speed-menu bug, the compare lab, repro asks, F13 (release).

## Success criteria

- Each fix has a browser or unit test that fails without it, where practical.
- The keyboard browser tests pass in Firefox and Chromium.
- Lint, type check, unit and browser tests pass; three PRs open against `v5`; the user verified each fix.

## Open questions

None. The approach for each fix is in `plan.md`; choices are in `log.md`.
