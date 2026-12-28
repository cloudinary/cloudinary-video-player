# Contract: public JavaScript API

**Requirements**: FR-001 to FR-005, FR-034, FR-035, FR-039, US1-4, US3-4/5, US6-2. **Decision**: D-07 (v4 shapes), D-30 (`player.videojs` hatch, minimal).

## 1. Entry points

| Function | Signature | Returns | Saved config (FR-010) |
|---|---|---|---|
| `videoPlayer` | `(target: string \| HTMLVideoElement \| CldVideoPlayer, options?: PlayerOptions, ready?: (player) => void)` | `VideoPlayer`, synchronously | Not requested (v4). `profile` set → console warning, as v4. |
| `videoPlayers` | `(selector: string, options?, ready?)` | `VideoPlayer[]`, synchronously | Not requested. |
| `player` | `(target, options?, ready?)` | `Promise<VideoPlayer>`; resolves after the saved profile / per-asset config is applied | Requested unless `videoConfig: false`. |
| `players` | `(selector, options?, ready?)` | `Promise<VideoPlayer[]>` | Requested per player. |
| `<cld-video-player>` | attributes, see `contracts/element.md` | `element.player: VideoPlayer` | Requested unless `video-config="false"` (spec assumption). |
| `defineElement()` | `(): void` | — | Registers `<cld-video-player>` once (npm). |

- `target` as a string is an element ID (v4), with or without `#`.
- Target not found, or not a `<video>` / `<cld-video-player>`: `videoPlayer()` throws `Error('cloudinary: element "<id>" not found or not a video element')`; `player()` rejects with the same error. No partial player.
- `lazy` and `schedule`: every entry point returns the **same** `VideoPlayer` object (not a stub, fixes audit D); its state is `waiting`, and calls queue as in §2.
- `Cloudinary.new()` and `videoPlayerWithProfile` (declared in v4 types, never shipped): removed (FR-034).

## 2. Before ready (FR-003, US1-4)

`VideoPlayer` is a real class in the ≤ 10 KB shell. The Video.js 10 player and the features load behind it.

| Call kind | Before `ready` | After `ready` |
|---|---|---|
| Actions and setters (`source`, `play`, `pause`, `stop`, `mute`, `unmute`, `set*`, `seek`, `playlist`, `playlistByTag`, `playNext`, `playPrevious`, `maximize`, `exitMaximize`, `addOverlay`) | Queued in call order, applied once at `ready`. Return value as after ready (chainable `this`, or a Promise that settles after the call runs). | Run at once. |
| `on`, `one`, `off`, `trigger` | Run at once on the shell's event target. Listeners get `playerload`, `ready`, `videoload` (FR-027). | Same. |
| Getters | Answer from the known state (table below). Never return the player object (fixes audit D). | Live values. |
| `dispose()` | Cancels setup, aborts fetches, drops the queue. Idempotent. | Full clean-up (FR-005). |

The options are read by code that loads on demand (`esm/options.js`, decided 2026-12-23: it keeps the loader small). Until it loads, `options` is `undefined` and the getters answer as for a player without options; use them from `ready`.

Getter answers before `ready`, once the options load: `currentPublicId()` → last requested public ID; `currentSourceUrl()` → `''`; `currentPoster()` → poster URL (known synchronously, FR-038); `duration()` → `NaN`; `getCurrentTime()` → `0`; `getVolume()` → `1` (`0.4` if `muted`); `isMuted()` → `options.muted`; `isMaximized()` → `false`; `el()` → the root element; `videojs` → `undefined`.

**Chaining.** Every action and setter returns the `VideoPlayer` (fixes the v4 chain bug, audit D).

## 3. `VideoPlayer` methods

**Policy** (FR-004): one purpose and one typed signature per method. Combined v4 getter/setters are split or removed (decided 2026-11-12); action methods keep their v4 names.

| v4 method | v5 | Notes |
|---|---|---|
| `source(publicIdOrUrl, options?)` | Keep | Returns `this`. Last call wins; earlier loads are aborted. The new source loads paused, as in Video.js and v4 (`autoplay` plays it); only a fallback rendition resumes what was playing. |
| `play()`, `pause()`, `stop()` | Keep | `play()` returns `this` (v4); playback errors arrive as `error` events. |
| `mute()`, `unmute()`, `isMuted()` | Keep | |
| `maximize()`, `exitMaximize()`, `isMaximized()` | Keep | Fullscreen. |
| `duration()` | Keep | Getter. |
| `dispose()` | Keep | |
| `loadPlayer()` | Keep | Loads a lazy or scheduled player now; a lazy player then plays, as a click on its poster (v4; 13 Dec 2026, log.md §15). Returns a Promise that resolves at `ready` (at once when ready), and rejects when the player files do not load or on `dispose()` (`AbortError`). After a failed load, another call tries again; a lazy player, or one with controls, also gets the lazy play button back. Kept on 10 Dec 2026 (user decision, log.md). |
| `el()` | Keep | Root element (`<cld-video-player>` or the wrapper around the `<video>`). |
| `currentPublicId()`, `currentSourceUrl()`, `currentPoster()` | Keep | `currentPoster()` returns the URL string (v4 returned an internal `ImageSource`). |
| `on`, `one`, `off`, `trigger` | Keep | Typed by `PlayerEventMap` (`contracts/events.md`). `on`, `one` and `off` take one name or an array of names (v4). |
| `playlist(sources, options?)` | Keep | Returns `this`; `player.playlist()` with no arguments returns the `Playlist` (§4). |
| `playlistByTag(tag, options?)`, `sourcesByTag(tag, options?)` | Keep | Return Promises (v4 docs). They reject when the player files do not load or on `dispose()`. |
| `playNext()`, `playPrevious()` | Keep | Queued while the playlist loads; never recurse (fixes audit D). |
| `volume(v?)` | Split → `getVolume()`, `setVolume(v)` | Fixes `volume(0)` acting as a getter. |
| `currentTime(t?)` | Split → `getCurrentTime()`, `seek(t)` | |
| `loop(b?)`, `controls(b?)`, `fluid(b?)` | Split → `isLooping()`/`setLoop(b)`, `hasControls()`/`setControls(b)`, `isFluid()`/`setFluid(b)` | |
| `width(n?)`, `height(n?)` | Remove | Size is set with CSS (or `fluid`). Fixes `width(0)` acting as a getter. |
| `skin(name?)` | Split → `getSkin()`, `setSkin(name)` | Only `dark`/`light` switch at run time. `setSkin` applies at once, also before `ready`; another name is ignored with a warning. |
| `transformation()`, `sourceTypes()`, `sourceTransformation()`, `posterOptions()`, `autoShowRecommendations()`, `cloudinaryConfig()` | Remove | They changed player-wide source defaults at run time (the root of audit D/E leaks). Pass them as options or per `source()` call. |
| `setTextTracks(conf)` | Remove | Pass `textTracks` to `source()`. |
| `ima()` | Remove | The `videojs-ima` object no longer exists. |
| `getVPInstanceId()`, `reTryVideoStateUntilAvailable()`, `reloadVideoUntilAvailable()`, `options` (mutable) | Remove from public | Internal. `player.options` becomes a frozen, read-only copy, `undefined` until the options code loads (§2). |
| `videojs` | Keep (changed) | The Video.js 10 player (FR-035): escape hatch, no stability promise, `undefined` before `ready`. |

New in v5: `addOverlay(spec)` (§5).

## 4. `Playlist` object

| v4 method | v5 |
|---|---|
| `playAtIndex(i)`, `playFirst()`, `playLast()`, `playNext()`, `playPrevious()`, `list()`, `length()`, `currentSource()`, `player()` | Keep. The moves return the item they go to, or `null` when they do not move (v4). |
| `next()`, `first()`, `last()`, `nextIndex()`, `previousIndex()`, `isFirst()`, `isLast()`, `playItem()`, `enqueue()`, `removeAt()` | Remove: `currentIndex()`, `length()` and `list()` answer them, and `player.playlist(sources)` sets another list |
| `currentIndex(i?)` | `currentIndex()` getter; set with `playAtIndex(i)` |
| `repeat(b?)`, `autoAdvance(delay?)`, `presentUpcoming(delay?)` | Getters keep the name; setters become `setRepeat(b)`, `setAutoAdvance(delay)`, `setPresentUpcoming(delay)` (same policy as §3) |

Decided (T099):

- An item is the source options of `player.source()` with its `publicId` (data-model §8). `list()`, `currentSource()` and the `current` and `next` of `playlistitemchanged` are items, not v4 `VideoSource` objects: v4 `source.publicId()` becomes `item.publicId`.
- `player.playlist()` gives the playlist once its code loads (`esm/playlist.js`, decided 2026-12-20: it keeps the loader small), also before `ready`, or `null` when there is none. Moves and other calls made while the code loads wait, in call order. A playlist ends on the next `playlist()` or `playlistByTag()`, on a `source()` call and on dispose. The handle of an ended playlist does nothing.
- `player()` gives the `VideoPlayer`.
- `playlistByTag()` makes the playlist once its code loads: moves before the list comes wait for it. It rejects, and ends the playlist, when the cloud gives no list. `sourcesByTag()` resolves to items `{ info, ...sourceParams, publicId }` (`info` is the contextual metadata) and waits for `ready`, as the other actions do.
- Without a playlist, `playNext()` and `playPrevious()` of the player do nothing (v4 threw).
- Events: `sourcechanged`, then `playlistitemchanged`, then `playlistcreated` after the first item (v4 order).
- While a playlist exists, the control bar has previous and next buttons around the play button (v4). They are `aria-disabled` at the ends of the list, and hidden below 15rem, as the captions and chapters buttons.

## 5. Overlay API (FR-039, new)

```ts
player.addOverlay(spec: OverlaySpec): Overlay

interface OverlaySpec {
  id?: string;
  content: HTMLElement | (() => HTMLElement) | { title?: string; text?: string; image?: string; actions?: { label: string; onClick: () => void }[] };
  label?: string;                                                          // the accessible name; default: the text `title` (or a `.media-dialog-title` element)
  trigger?: { at: number } | { beforeEnd: number } | 'ended' | 'manual';   // default 'manual'
  placement?: 'full' | 'bottom' | 'corner';                               // default 'full'
  dismissible?: boolean;                                                   // default true
  pausesPlayback?: boolean;                                                // default false
}

interface Overlay { show(): void; hide(): void; remove(): void; readonly visible: boolean }
```

- Strings are rendered as text, never HTML (FR-030). Elements are inserted as given (the integrator owns their content).
- Keyboard: focus moves into a `full` overlay and returns on close; `Escape` closes a dismissible overlay (FR-019).
- Overlays are removed on source change and on dispose (US7-3). The upcoming-video overlay and the recommendations end screen use this API (FR-021).
- Final shape confirmed by the overlay spike (S-7) and built in T098. Behavior:
  - The handle works at once. Before `ready`, and while the overlay code loads, its calls wait and run in call order; `visible` is `false` until then.
  - A trigger shows the overlay when its condition starts to hold and hides it when the condition stops (a seek back, a replay, or the end for `beforeEnd`). `hide()` hides it until the condition starts to hold again. A close by the user (button or `Escape`) is final for the trigger; `show()` still works.
  - A factory is called on the first show. `label` names the dialog (`role="dialog"`, not modal: the control bar stays usable over it); without it, the `title` of text parts does (`aria-labelledby`), and element content is unnamed (developer, 2026-12-01) unless it has a `.media-dialog-title` element (T102: the recommendations end screen names itself so). `image` is decorative (`alt=""`). Actions do not close the overlay.
  - `pausesPlayback`: pauses while shown, and plays again on `hide()` or a user close, only if the overlay paused it. `remove()` and a source change never resume.
  - Keys and pointer presses in an overlay stay in it: the player's hotkeys and tap-to-play never act behind it.

## 6. `player.videojs` (FR-035, D-30)

The Video.js 10 player element and its store, as created by the layer. Documented as an escape hatch: no types beyond Video.js 10's own, no compatibility with v4 calls, may change in any minor release.

## 7. Translation (developer, 2026-12-01: "translatable, not over complex, Video.js conventions")

The Video.js 10 i18n, unchanged. No player option and no own API.

- The layer puts the Video.js provider `<media-i18n>` (no `lang` of its own) around the skin. The labels follow the nearest `lang` (usually `<html lang>`), else English. A `lang` change applies at once, without a remount.
- The provider loads the Video.js locale pack of that language on demand (53 packs: every Video.js locale but English, which is built in; lazy chunks of the build, about 1.3 KB gzip each). An English page loads none.
- The own labels are Video.js `<media-text token>` texts. Where Video.js has the label, the own UI uses its key, so the pack translates it: `buttons.play`, `buttons.pause`, `buttons.mute`, `buttons.unmute`, `fullscreen.enter`, `fullscreen.exit`, `menu.captions`, `menu.subtitles`, `menu.off`, `status.captionsOn`, `status.captionsOff`.
- The own keys are English until the integrator registers them:

  | Key | English |
  |---|---|
  | `menu.sources` | Sources |
  | `menu.chapters` | Chapters |
  | `menu.player` | Player menu |
  | `playlist.previous` | Previous video |
  | `playlist.next` | Next video |
  | `playlist.nextUp` | Next up |
  | `playlist.list` | Playlist |
  | `playlist.nowPlaying` | Now playing |
  | `recommendations.title` | Recommended videos |
  | `download.start` | Download video |
  | `download.preparing` | Download is being prepared |
  | `loop.enable` | Loop |
  | `loop.disable` | Unloop |
  | `common.close` | Close |
  | `common.newTab` | opens in a new tab |

- Registration: Video.js `registerI18n(locale, translations)`, from `@videojs/html/i18n` 10.7.0 (npm) or the Video.js CDN `i18n.js` of the same version. The registry is one per window, shared by every Video.js copy, so it reaches the copy in the player chunks. Import the locale pack first (`@videojs/html/i18n/locales/<tag>/register`, or the CDN `locales/<tag>.js`): registering any key of a locale stops its pack from loading (Video.js rule).
- Not translated: the integrator's texts (titles, source and track labels, overlay content) and the play button of the lazy start, which shows before the layer loads: `lazy: { label }` sets its name.
- v4 had no translation option: a page could only pass the Video.js 8 `language` and `languages` options through the `videojs` option, which v5 removes (D-30). The migration guide points to `lang` and `registerI18n`.
