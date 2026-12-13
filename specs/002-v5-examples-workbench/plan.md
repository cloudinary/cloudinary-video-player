# Implementation Plan: v5 examples workbench

**Spec**: `spec.md` | **Date**: 2026-12-13 | **Status**: Draft (mockup under review)

## Summary

Replace `examples/index.html` and the body of `examples/player.html` with one workbench page,
built from the Compare Lab design but for one player family (v5): title bar, preset rail, stage,
inspector (Code, Events, Config, Console), status bar. The presets stay typed data; the page keeps
its test contract.

## What comes from the Compare Lab, and what does not

| Lab part | In the v5 examples | Why |
|---|---|---|
| Tokens and flat dark look (`lab.css`) | Yes, as the one token set in `examples/src/examples.css`, plus a light set | One system; light is a token override only |
| Rail with groups, filter, arrow keys | Yes | Presets already have `feature` |
| Inspector tabs, status bar, shortcuts dialog | Yes: Code (new), Events, Config, Console | Decided with the developer |
| Config in the address (base64url JSON) | Yes | Shareable edits |
| Sandboxed frames, memory storage, postMessage | **No** | One player family, in the page: simpler, and the code panel shows what runs |
| Two sides, wipe, shared transport, sync, drift | **No** | Comparison stays in the Compare Lab |
| Metrics tab | **Not now** | Can follow later; not asked |

## Structure

```text
examples/
├── index.html            # the workbench (rail + stage + inspector); `?preset=&delivery=&config=`
├── player.html           # kept: redirects to index.html with the same query (old links, tests)
├── presets/              # flat options per player (Q-1), `description` (Q-3), player `label` (Q-4)
└── src/
    ├── examples.css      # tokens (dark default, [data-theme="light"]) and the workbench layout
    ├── workbench.ts      # rail, routing (address ⇄ state), tabs, shortcuts, theme
    ├── run.ts            # load the player per delivery mode, create players, window.examples
    ├── inspector.ts      # events capture (player.on + media events), console capture, tables
    ├── config.ts         # flat JSON ⇄ preset player; encode/decode; validation messages
    └── snippet.ts        # unchanged, plus the edited options
```

`player.html` as a redirect keeps the test fixture and old links working with no test change; a
later step can point the fixture at `index.html` directly.

## Key decisions

- **In-page player, run again on change.** A run disposes the old players (`dispose()`), clears
  the stage and the inspector, then creates the new ones. The npm mode needs a page load (module
  cache), so a delivery change reloads the page; a config edit in cdn and element modes does not.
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
2. **Page**: move the mockup into `examples/src/*.ts` on the Vite site; `player.html` redirect;
   presets in the flat form (Q-1) with a `description` (Q-3) and a `label` per player (Q-4).
   Remove the v4 pages from `docs/` and `docs/es-modules/`, keeping the two Netlify files (Q-5).
3. **Tests**: run the e2e suite against the new page; change what breaks; add one spec for the
   rail filter, the Config edit link and the theme switch; axe in both themes.
4. **Docs**: README section "Examples" and the Netlify preview check.

## Risks

- `layout: 'scroll'` presets in a fixed-height stage: the stage scrolls for those presets.
- Running again in the same page can leak listeners if a feature does not clean up; the run uses
  `dispose()`, which the v5 teardown contract covers, and the Console shows what is left.
- The mockup uses an older build (`cb5b2fc`); behavior can differ from the branch tip.
