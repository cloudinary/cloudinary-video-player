# Feature Specification: v5 examples workbench

**Feature Branch**: `002-v5-examples-workbench` (mockup on `claude/v5-examples-lab-mockup-407c68`)

**Created**: 2026-12-13

**Status**: Draft (mockup under review)

**Input**: "Replace the v5 example pages (`examples/`, also used by the end-to-end tests) with better, modern
ones. Reuse the design and functions of the v4/v5 Compare Lab: the flat dark workbench look, a left
rail of examples with a filter, and an inspector per example."

**Related**: `specs/001-v5-videojs10-rewrite/test-plan.md` §4 (example pages and presets), §5 (how the
end-to-end tests use them); the Compare Lab (public repository `cloudinary-video-player-compare`,
feature 002).

## Context

The v5 example site is one page and typed presets: `examples/index.html` lists the presets by
feature, and `examples/player.html?preset=<id>&delivery=cdn|npm|element` runs one preset and prints
the code it runs. The end-to-end tests open `player.html` and use `window.examples`, the
`Delivery` navigation and one region per player. The pages are plain and show nothing of what the
player does.

The Compare Lab shows that a workbench (example list, stage, inspector) makes a player behavior
easy to see and to share. This feature brings that workbench to the v5 examples, for v5 only.

### Decided (2026-12-13, with the developer)

- **Target**: `examples/`. The v4 demo pages in `docs/` are removed in this feature (Q-5).
- **Shape**: one workbench page for all presets, not a restyle of each page.
- **Inspector tabs**: Code, Events, Config (live JSON), Console.
- **Theme**: dark by default, after the Compare Lab; a switch to a light theme, if it stays small.
- **No v4**: the v5 site shows v5 only.
- **End-to-end tests**: may change with this feature ("we'll also rethink the E2E").

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Find and run an example (Priority: P1)

A developer, a QA engineer or a customer opens the examples, finds a preset in a rail grouped by
feature (or types in a filter), and sees the player run it at once.

**Independent Test**: open the site, type "chap" in the filter, press Enter; the Chapters preset
runs and the address names it.

**Acceptance Scenarios**:

1. **Given** the site is open, **When** the user picks a preset, **Then** the player runs it and the
   address changes to that preset, so Back, Forward and a shared link show the same preset.
2. **Given** the filter has text, **When** no preset matches, **Then** the rail says so.
3. **Given** a preset with more than one player, **When** it runs, **Then** each player has its own
   labelled region on the stage.
4. **Given** the player files do not load, **When** the page starts, **Then** the stage shows an
   error with the next step, and the rail still works.

### User Story 2 - See the code for each delivery mode (Priority: P1)

The Code tab shows the snippet that the page runs, for the selected delivery mode (classic script,
npm import, custom element), with a copy button. Changing the mode runs the preset again in that
mode.

**Acceptance Scenarios**:

1. **Given** a preset runs, **When** the user picks another delivery mode, **Then** the player runs
   again in that mode and the Code tab shows its snippet.
2. **Given** the Code tab, **When** the user presses Copy, **Then** the snippet goes to the
   clipboard and a status says so (or says that the copy failed).

### User Story 3 - See what the player does (Priority: P1)

The Events tab shows the player and media events on a time line and in a table (count, first time).
The Console tab lists the errors and warnings of the player, with a count on the tab and in the
status bar.

**Acceptance Scenarios**:

1. **Given** a preset runs, **When** the user plays and seeks, **Then** the events show on the time
   line within a second.
2. **Given** a preset with an error (for example "Error message"), **When** it runs, **Then** the
   Console lists the error and the status bar shows one error.

### User Story 4 - Change the options and share them (Priority: P2)

The Config tab shows the preset's options as flat JSON (`cloudName`, `publicId` and the player
options at the top level). The user edits them and runs the player again. The edit goes in the
address, so a link shares the changed example.

**Acceptance Scenarios**:

1. **Given** the Config tab, **When** the JSON is not valid, **Then** the tab names the error and
   the player is not run again.
2. **Given** a valid edit, **When** the user runs it (button or Ctrl/⌘ + Enter), **Then** the player
   runs again with it, the Code tab shows the changed code, the heading shows "Edited", and the
   address holds the edit.
3. **Given** an edited example, **When** the user presses Reset, **Then** the preset's own options
   come back and the edit leaves the address.

### Edge Cases

- `layout: 'scroll'` presets (autoplay on scroll, floating player) need a scrolling stage.
- The ads preset needs the Google IMA SDK; when it is blocked, the Console shows the warning.
- A link with an unknown preset or a broken edit shows a message and a way back to the list.
- Narrow screens (390 px): the rail becomes a drawer; the inspector goes under the player.

## Requirements *(mandatory)*

- **FR-001**: One page lists every preset from `examples/presets/`, grouped by `feature`, with a
  filter (`/` focuses it) and arrow-key movement.
- **FR-002**: The address holds the preset, the delivery mode and, when edited, the options
  (base64url JSON, as in the Compare Lab). Old `player.html?preset=…&delivery=…` links keep working;
  `index.html` opens the workbench.
- **FR-003**: The player runs in the page (no frame): the code panel shows exactly what runs.
- **FR-004**: Inspector tabs Code, Events, Config, Console, with the ARIA tab pattern.
- **FR-005**: Status bar: errors and warnings count (opens the Console), run state and delivery mode (the player version is not public API, so it is left out).
- **FR-006**: Dark theme by default; a theme switch to light that is kept in `localStorage`; both
  themes meet WCAG 2.2 AA contrast.
- **FR-007**: Keyboard: every control reachable, visible focus, shortcuts listed in a dialog (`?`).
- **FR-008**: The test contract stays: `window.examples = { players, ready }`, one region per player
  named by the preset title, the `Delivery` navigation.
- **FR-009**: User input (the edited JSON) is data only: it is parsed, never evaluated, and shown as
  text.

## Success Criteria

- **SC-001**: Any preset is two actions away from any other (filter or rail, then Enter or click).
- **SC-002**: The existing end-to-end specs pass against the new page, or change in the same pull
  request with the reason recorded.
- **SC-003**: axe (WCAG 2.2 AA tags) finds no violation in either theme.
- **SC-004**: The page works at 390 px wide and at 1920 px wide.

## Clarifications

### Session 2026-12-13

- **Q-1 Flat options → yes.** v5 takes a flat configuration in general: `cloudName`, `publicId` and
  the source options (text tracks, chapters, `videoSources`, `info`, recommendations, …) sit next
  to the player options. A separate `source(id, options)` call stays possible. The presets move to
  the flat form; only presets that show the `source()` call itself (for example "Player API") keep
  it in `calls`. The Config tab edits the flat object; any `calls` that are left show as read-only.
- **Q-2 End-to-end → KISS.** The workbench is `player.html`, and `index.html` redirects to it. The
  fixture, the old links and the request checks (lazy player) see the same page as before, so the
  tests stay unchanged. Further test changes only where a test breaks.
- **Q-3 Descriptions → yes.** The preset comments explain what to look for, so they move to a
  `description` field on `Preset` and show under the title.
- **Q-4 Several players → show each setup.** Each player of a preset shows a different setup, so
  the stage does not hide it: one player per row, with a `label` (a new field on each player) and
  the settings that differ from the other players (options, public ID, calls) beside it, below it
  on a narrow stage. No grid of small players.
- **Q-5 `docs/` → remove the v4 pages now.** Nothing on `v5` uses them: the v4 configuration
  samples are already in `test/fixtures/v4-configs/`, and `master` keeps the pages. Keep
  `docs/es-modules/netlify.toml` and `docs/es-modules/package.json` (the Netlify site's base
  directory, which builds the v5 preview). This moves rewrite task T121 into this feature; its
  coverage check (every kept v4 feature has a preset, SC-003) uses the page list on `master`.
- **Q-6 Code colors → Monokai.** A small tokenizer (spans and text nodes, no dependency) colors the
  Code tab and the player setup. Monokai colors with a lighter comment grey for AA; dark theme on
  the panel background, light theme in a dark block. The mockup's `schemes.html` compares others.
