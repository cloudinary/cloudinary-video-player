# Implementation Plan: v5 examples workbench

**Spec**: `spec.md` | **Date**: 2026-12-13 | **Status**: Done (Phases 1–4)

## Summary

Replace the body of `examples/player.html` with one workbench page (and redirect `examples/index.html` to it),
built from the Compare Lab design but for one player family (v5): title bar, preset rail, stage,
inspector (Code, Events, Config, Console), status bar. The presets stay typed data; the page keeps
its test contract.

## What comes from the Compare Lab, and what does not

| Lab part | In the v5 examples | Why |
|---|---|---|
| Tokens and flat dark look (`lab.css`) | Yes, as the one token set in `examples/src/workbench.css`, plus a light set | One system; light is a token override only |
| Rail with groups, filter, arrow keys | Yes | Presets already have `feature` |
| Inspector tabs, status bar, shortcuts dialog | Yes: Code (new), Events, Config, Console | Decided with the developer |
| Config in the address (base64url JSON) | Yes | Shareable edits |
| Sandboxed frames, memory storage, postMessage | **No** | One player family, in the page: simpler, and the code panel shows what runs |
| Two sides, wipe, shared transport, sync, drift | **No** | Comparison stays in the Compare Lab |
| Metrics tab | **Not now** | Can follow later; not asked |

## Structure

```text
examples/
├── index.html            # redirects to player.html
├── player.html           # the workbench (rail + stage + inspector); `?preset=&delivery=&config=`
├── presets/              # flat options per player (Q-1), `description` (Q-3), player `label` (Q-4)
└── src/
    ├── workbench.css     # tokens (dark default, [data-theme="light"]) and the workbench layout
    ├── player-page.ts    # address, rail, runs (load per delivery mode, create players, window.examples), tabs, keys, theme
    ├── inspector.ts      # Events and Console tabs, status bar count
    ├── snippet.ts        # code per delivery mode; JavaScript literals (`pretty`)
    ├── highlight.ts      # Monokai tokenizer (text nodes and spans)
    └── dom.ts            # `el`, `byId`, icons from constant path data
```

The workbench stays at `player.html`, so the test fixture, old links and the lazy-player request
check see the same page; no test changes.

## Key decisions

- **In-page player, run again on change.** A run disposes the old players (`dispose()`), clears
  the stage and the inspector, then creates the new ones. "Run again" and a Config edit run in the
  page; the rail and the delivery links are plain links (a page load), so each delivery mode
  loads the player once, as a customer page does.
- **Rail keyboard**: one tab stop (the current example), arrow keys in the list, so Tab reaches the
  player soon (the a11y tests press Tab at most 60 times).
- **Errors**: a player that fails to start logs with `console.error`: the Console tab shows it, and
  the e2e fixture still fails on it.
- **Events**: a fixed list of public v5 events (from `contracts/events`) plus the `<video>` media
  events, recorded with a time from the run start. The time line shows player events as diamonds
  and media events as ticks, as in the lab.
- **Console**: wrap `console.error` and `console.warn` and listen to `error` and
  `unhandledrejection` for the page; the page has one player family, so no side column.
- **Theme**: `<html data-theme="dark|light">`; dark when nothing is stored. The switch is one
  button in the title bar with `aria-pressed`. Contrast is measured for both sets (see the mockup
  CSS header).
- **Security**: the config is `JSON.parse`d and passed to the public factory; text goes through
  `textContent`; icons are constant markup.

## Phases

1. **Mockup** (this step): static `examples/mockup/` page with the real v5 build (`dist/` from
   commit `cb5b2fc`), all presets, the four tabs, both themes. Not wired into Vite or the tests.
2. **Page** (done): move the mockup into `examples/src/*.ts` on the Vite site; `index.html` redirect;
   presets in the flat form (Q-1) with a `description` (Q-3) and a `label` per player (Q-4).
   Remove the v4 pages from `docs/` and `docs/es-modules/`, keeping the two Netlify files (Q-5).
3. **Tests** (done): the e2e suite runs unchanged on the new page (Phase 2). `test/e2e/workbench.spec.ts`
   adds the rail filter, a Config edit (invalid JSON, run again, the link, Reset) and the theme switch
   with axe on each tab panel in the light theme; the other specs run axe on the dark theme.
4. **Docs** (done): README sections "Development" (`npm run dev`) and "Examples". Netlify check: the
   `docs/es-modules` build steps give `index.html` (redirect) and `player.html`; the preview smoke spec passes on it.

## Risks

- `layout: 'scroll'` presets in a fixed-height stage: the stage scrolls for those presets.
- Running again in the same page can leak listeners if a feature does not clean up; the run uses
  `dispose()`, which the v5 teardown contract covers, and the Console shows what is left.
- The mockup uses an older build (`cb5b2fc`); behavior can differ from the branch tip.
