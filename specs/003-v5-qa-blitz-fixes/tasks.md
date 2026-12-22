# Tasks: v5 QA blitz fixes

## PR 1: accessibility and memory (`fix/v5-qa-a11y-memory`)

- [x] F1 `src/player/create.ts`: `media.tabIndex = -1`; test `test/browser/skin/keyboard.test.ts` (Firefox) and
      `test/e2e/a11y.spec.ts` (captions, chapters, seek thumbnails, AI highlights; ads already covered).
- [x] F2 `src/player/create.ts`, `src/player/element.ts`: controls lock while keyboard focus is in the controls;
      test `test/browser/skin/keyboard.test.ts`.
- [x] F3 `src/player/create.ts`: clear `<img>` `src` before removal; test `test/e2e/dispose.spec.ts` disposes after
      the poster loads.
- [x] F5 `src/player/create.ts`, `src/skins/v4/skin.css`: preview after a seeking key; test
      `test/browser/skin/time-slider.test.ts`.

## PR 2: layout and skin (`fix/v5-qa-layout-skin`)

- [ ] F4 `src/skins/v4/skin.css`, `src/features/playlist/upcoming.ts`, `src/features/overlay/index.ts`.
- [ ] F6 `src/features/captions/index.ts`.
- [ ] F7 `src/skins/v4/skin.css`.
- [ ] F8 `src/player/create.ts` (`load()`).
- [ ] F9 `src/skins/v4/template.ts`.

## PR 3: debug and docs (`fix/v5-qa-debug-docs`)

- [ ] F10 `src/core/options/validate.ts`; test `test/unit/options/debug-report.test.ts`.
- [ ] F11 `src/core/options/validate.ts`, `docs/v5/MIGRATION.md`.
- [ ] F12 `README.md`.
- [ ] `docs/v5/MIGRATION.md`: end-screen controls stay usable; jump buttons hide under 30rem.
