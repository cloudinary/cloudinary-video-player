# Migrate from v4 to v5

v5 is a rewrite of the Cloudinary Video Player on Video.js 10. Most v4 pages work with no change: the v4 CDN
snippet (`player.min.css`, `player.min.js`, `cloudinary.videoPlayer('id', {...})`) still works, and the option names
are the same. This guide lists every change that can break a v4 page.

v5 is a pre-release. v4 stays on the npm `latest` tag until 5.0.0.

**Tip:** set `debug: true` while you migrate. The player then writes one console warning, with the prefix
`[cloudinary-video-player]`, for each removed, unknown or invalid option (also a nested one, such as
`controlBar.volumePanel`), and names the fix or the values the option takes:

```text
[cloudinary-video-player] Option "videojs" is removed: Video.js 10 takes no options object. Use `player.videojs` for advanced Video.js settings.
[cloudinary-video-player] Unknown option "qualitySelector": it is ignored.
[cloudinary-video-player] Unknown option "controlBar.volumePanel": it is ignored.
[cloudinary-video-player] Option "analytics" has an invalid value: {"events":["play"]}. Use a boolean.
```

The debug report checks options only. It does not report removed methods, events or CSS selectors: use the tables below.

## Install

### CDN

Pin the exact version. jsDelivr URLs with no version (or with a range such as `@4`) stay on v4 until 5.0.0.

```html
<link href="https://cdn.jsdelivr.net/npm/cloudinary-video-player@5.0.0-alpha.1/dist/player.min.css" rel="stylesheet">
<script src="https://cdn.jsdelivr.net/npm/cloudinary-video-player@5.0.0-alpha.1/dist/player.min.js"></script>
```

`cld-video-player.min.js` and `player-full.min.js` are copies of `player.min.js`: every file is the small loader, and
features load on demand from the same folder. These v4 files are removed:

- `cld-video-player.light.js`, `cld-video-player.light.min.js`
- every non-minified file (`player.js`, `cld-video-player.js`, ...)
- the named feature chunks (`adaptive-streaming.js`, `ima.js`, `playlist.js`, ...). Chunk names in `dist/chunks/` can
  change in any release: do not link to them.

### npm

```shell
npm install cloudinary-video-player@alpha
```

```js
import { videoPlayer } from 'cloudinary-video-player';
import 'cloudinary-video-player/cld-video-player.min.css';
```

| v4 | v5 |
|---|---|
| `import cloudinary from 'cloudinary-video-player'` | Works unchanged: the default export has `videoPlayer`, `videoPlayers`, `player` and `players`. Named imports (`import { videoPlayer } from 'cloudinary-video-player'`) tree-shake better. |
| The npm import set `window.cloudinary` | The npm import sets no global. Only the CDN script sets `window.cloudinary`. |
| `import 'cloudinary-video-player/player.min.css'` | Works unchanged (same file as `cld-video-player.min.css`). |
| Subpaths `/full`, `/all`, `/videoPlayer`, `/player`, `/light/*`, `/*` | Removed. Import from `cloudinary-video-player`; features load on demand. |
| `require('cloudinary-video-player')` (CommonJS) | ESM only. Use `import`, or a dynamic `import()` from CommonJS. |
| Types in `types/cld-video-player.d.ts` | Types ship with the package (`PlayerOptions`, `PlayerEventMap`, ...). |

The options schema is at `cloudinary-video-player/schema.json` (also `dist/schema.json` on the CDN).

## Quick checklist

1. Pin the CDN URLs to the v5 version, or install `cloudinary-video-player@alpha`.
2. npm: optional, change to named imports (they tree-shake better). The default import and the CSS import work unchanged.
3. Set `debug: true` and fix each console warning.
4. Replace split getters and setters: `volume(v)` becomes `getVolume()` / `setVolume(v)`, `currentTime(t)` becomes
   `getCurrentTime()` / `seek(t)` (full list below).
5. Remove CSS that targets `.vjs-*` classes or the `{id}_html5_api` element. Use `colors`, `skin` and the `--color-*`
   variables.
6. Do not `await` or `.then()` the result of `videoPlayer()`. Use the `ready` callback, `player.on('ready')`, or
   `await cloudinary.player(...)`.
7. Read error details from `eventData` of the `error` event, not from `player.videojs.error()`.
8. Listen to `sourcechanged`, not `cldsourcechanged`.
9. Remove the `videojs` and `html5` options. Of `controlBar`, only `false`, `true` and `fullscreenToggle` are kept (see [No control bar](#no-control-bar)). Use `player.videojs` for advanced Video.js work.
10. Check the size: every player fills its container. Set `width` (px) for a smaller player.

## Option changes

This table is the rename table of the player (`src/core/options/renames.ts`). Saved profiles and per-asset
configurations go through the same table.

**Aliases.** These v4 names still work, with no message. They are converted to the camelCase name.

| v4 name | v5 name |
|---|---|
| `cloud_name` | `cloudName` |
| `private_cdn` | `privateCdn` |
| `secure_distribution` | `secureDistribution` |
| `cdn_subdomain` | `cdnSubdomain` |
| `secure_cdn_subdomain` | `secureCdnSubdomain` |
| `use_root_path` | `useRootPath` |
| `url_suffix` | `urlSuffix` |
| `resource_type` | `resourceType` |
| `raw_transformation` | `rawTransformation` |

`cloudinaryConfig` now takes snake_case and camelCase keys.

**Removed.** These options are ignored. With `debug: true`, the player warns.

| v4 option | Why, and what to use |
|---|---|
| `interactionAreas`, `interactionDisplay`, `shoppable` | The feature is not in v5. |
| `contextMenu` | It was internal in v4. Use `hideContextMenu`. |
| `videojs`, `html5` | Video.js 10 takes no options object. Use `player.videojs` for advanced Video.js settings. |
| `textTrackSettings` | The caption settings dialog is not in 5.0 (planned for 5.x). Style captions with `textTracks.options`. |
| `disableSeekWhileScrubbingOnMobile` | Video.js 10 seeks while you drag on touch screens. The behavior is gone too. |
| `videoJS`, `qualitySelector`, `ima` | They had no effect in v4. Reported as unknown options. |
| Video.js 8 options at the top level (`language`, `inactivityTimeout`, `autoplay: 'muted'`, ...) | v4 passed them to Video.js 8. v5 ignores them, and says so with `debug: true` only. For a muted autoplay, set `autoplay: true` and `muted: true`. |

**Secrets.** `api_secret`, `sign_url` and `auth_token` are never used. Never put them in a web page: sign URLs on
your server.

**Changed options.**

| Option | v4 | v5 |
|---|---|---|
| `analytics` | `true`, or an object (`category`, `events`, `defaultLabel`) | `true` only, with the v4 default events. An object is an invalid value (debug warning) and turns Google Analytics on with the defaults. The page loads `gtag`; the player never loads it. |
| `cloudinaryAnalytics` | `customData1`...`customData5` in the schema | `{ customData }`: an object with `customData1`...`customData5`, or a function that returns it. |
| `controls` | | With `controls: false` (the default), the player has no interaction: no click to play, no double click, no hotkeys and no Tab stop. |
| `fluid` | Filled the container | No layout effect: every player fills its container. `isFluid()` returns the value you set. |
| `width`, `height` | The player size | `width` (px) is the width of the player, and never more than its container. With `height`, the box ratio is `width` / `height` (unless `aspectRatio` is set). `height` alone has no effect. A value that is not a positive number (`width="20%"`) is ignored. |
| `preload` with `lazy` or `schedule` | `none` after `loadPlayer()` or `loadOnScroll` when no `preload` was set | Before it opens, a lazy or scheduled player shows only its poster and loads no video. After it opens, it uses `preload` (default `metadata`). Set `preload: 'none'` to load no video before play. |
| `fontFace` | Loaded from Google Fonts | Default is Inter, shipped with the player (no request). Another name still loads from Google Fonts. `inherit` uses the page font. |
| `seekOnDoubleTap` | | New. `'touch'` (default): with controls, a double tap on the left or right third seeks 10 s on touch screens, and a mouse double click goes fullscreen anywhere (as v4). `'all'`: the mouse seeks too. `false`: never seek. |
| `poster` | | The default poster is the poster saved for the video in Cloudinary, so the poster URL can change. To show a poster sooner, set an image URL in the `poster` attribute of the `<video>` ([README](../../README.md#show-the-poster-sooner)). |
| `queryParams` | Per source only | Also a player-level default. |
| `<video>` attributes | Every attribute became an option | Only `data-cld-*`, `autoplay`, `muted`, `loop`, `controls`, `playsinline`, `preload`, `poster`, `width` and `height`. The classes `cld-fluid` / `vjs-fluid` and `cld-video-player-skin-dark` / `-light` still set `fluid` and `skin`. `"false"` is now `false`, not a string. |
| `profile` with `videoPlayer()` | Ignored | Ignored with a warning. Use `player()` or `<cld-video-player>`. |

## Removed and changed API

### Factories

| v4 | v5 |
|---|---|
| With `player.min.js` (the lazy entry), `videoPlayer()` for an element that is not in the page failed later, through its Promise | `videoPlayer()` throws at once. Use `try`/`catch`, or create the player when the element is there. `player()` rejects. |
| `videoPlayer()` returned an object with `then()` | Returns the player, not a Promise. Use the `ready` callback, `player.on('ready')`, or `await cloudinary.player()`. |
| `Cloudinary.new(config).videoPlayer(...)` | Removed. Call `cloudinary.videoPlayer(id, { ...config, ...options })`. |
| `videoPlayerWithProfile` (types only) | Removed. Use `player(id, { profile })`. |
| | New: `<cld-video-player>` element (see the README) and `defineElement()` for npm. |

### Player methods

Every action and setter returns the player, so calls chain. Calls made before `ready` are queued.
Getters (`isMuted()`, `getVolume()`, …) and `player.options` give the values of your options from `ready`: just after
`videoPlayer()` returns, the options are not read yet and `player.options` is `undefined`.

| v4 | v5 |
|---|---|
| `volume()` / `volume(v)` | `getVolume()` / `setVolume(v)` |
| `currentTime()` / `currentTime(t)` | `getCurrentTime()` / `seek(t)` |
| `loop()` / `loop(b)` | `isLooping()` / `setLoop(b)` |
| `controls()` / `controls(b)` | `hasControls()` / `setControls(b)` |
| `fluid()` / `fluid(b)` | `isFluid()` / `setFluid(b)` |
| `skin()` / `skin(name)` | `getSkin()` / `setSkin(name)` (`dark` or `light`) |
| `width(n)`, `height(n)` | Removed. Use the `width` and `height` options, or CSS. |
| `transformation()`, `sourceTypes()`, `sourceTransformation()`, `posterOptions()`, `autoShowRecommendations()`, `cloudinaryConfig()` | Removed. Pass them as options, or to `source(id, options)`. |
| `setTextTracks(conf)` | Removed. Pass `textTracks` to `source()`. |
| `ima()` | Removed. |
| `getVPInstanceId()`, `reTryVideoStateUntilAvailable()`, `reloadVideoUntilAvailable()` | Removed (internal). |
| `currentPoster()` returned an object | Returns the URL string. |
| `loadPlayer()` | Loads a lazy player and plays it, as a click on its poster. A scheduled player loads without play. Returns a Promise that resolves at `ready`, and rejects when the player files do not load or the player is disposed. A failed load is final: create the player again to retry. |
| `player.options` (mutable) | A frozen, read-only copy of the normalized options. |
| `player.videojs` (Video.js 8 player) | The Video.js 10 player element. See "Escape hatches". |
| `player.videoElement` | Removed. Use `player.el().querySelector('video')`. |
| Playlist: `currentIndex(i)` | `currentIndex()` reads; `playAtIndex(i)` sets. |
| Playlist: `repeat(b)`, `autoAdvance(d)`, `presentUpcoming(d)` | Getters keep the name. Setters: `setRepeat(b)`, `setAutoAdvance(d)`, `setPresentUpcoming(d)`. |
| Playlist: `next()`, `first()`, `last()`, `nextIndex()`, `previousIndex()`, `isFirst()`, `isLast()` | Removed. Use `currentIndex()`, `length()` and `list()`, for example `list()[currentIndex() + 1]`. |
| Playlist: `playItem(item)` | Removed. Use `playAtIndex(i)`. |
| Playlist: `enqueue(item)`, `removeAt(i)` | Removed. Call `player.playlist(sources)` with the new list. |
| Playlist and source items (`item.publicId()`) | Plain objects: read `item.publicId`. |
| `playNext()` / `playPrevious()` with no playlist | Do nothing (v4 threw). |

New: `addOverlay(spec)` shows your own content over the video.

### Layout

- Every player fills its container. Its ratio is `aspectRatio`, else `width` / `height`, else 16:9 until the video
  gives its own.
- A v4 player without `fluid` or `width` took the size of the video. In v5 it fills its container: set `width` for a
  smaller player.
- A v4 fluid player with a `width` attribute filled its container. In v5 the attribute caps the width: remove it to
  fill the container.
- The control bar stays on one line on a narrow player: the jump buttons hide under 30rem (480 px), picture-in-picture
  under 22.5rem and the speed button under 17.5rem. Their keys and gestures still work.

### No control bar

`controls: true, controlBar: false` works as in v4, with no control bar. What changed:

- The center button is at least 64 px wide.
- It also shows during play, as a pause button, and fades out with the viewer's inactivity. v4 showed it
  only while paused, and touch screens had no way to pause. On a touch screen, the first tap shows the button and a tap
  on it pauses.
- Captions, overlays and the ad label stay at the bottom: they do not move up for a bar.
- `bigPlayButton: 'init'` still shows the button only until the source starts, and `false` removes it. The viewer then
  pauses with a mouse click or the keyboard only, so do not use them with `controlBar: false` for touch screens.
- The features that are only in the bar do not load: the logo, download, speed, source switcher, seek thumbnails and
  highlights graph.
- A muted autoplay video has no visible sound button (`m` still unmutes). Add your own button that calls
  `player.unmute()` if the sound matters.

### Error display

The player shows its own error text. For your own text, listen to `error` and show `eventData.message`.
`player.videojs.error()` is gone.

## Events

The handler shape is the same: `handler(event, eventData)` with `event.type`, `event.Player` and `event.eventData`.
The second argument is `event.eventData`. `on`, `one` and `off` take one event name or an array of names.

| Change | What to do |
|---|---|
| `cldsourcechanged` is removed | Listen to `sourcechanged`. |
| `sourcechanged` sent `{ from, to }` | `eventData` is `{ source, sourceOptions }`. For the earlier source, keep the last one yourself. |
| `videoload` sent `eventData.src` | No `eventData`. Call `player.currentSourceUrl()`. |
| `percentsplayed`, `timeplayed` | Each value is sent once per source. A replay or a seek back does not send it again. |
| `replay`, `firstplay`, `recommendationsshow`, `recommendationshide`, `recommendationschanged`, `recommendationsnoshow` | Not sent. For the first play, use `start`. |
| `enterpictureinpicture`, `leavepictureinpicture` | Not sent. Listen on `player.el().querySelector('video')`. |
| Error details were in `player.videojs.error_` | Read `eventData: { code, message, statusCode? }` of `error`. |
| `adserror` sent IMA objects | `eventData` is `{ code, message }`. |
| `ads-pod-ended`, `adskip` and other IMA events | Not sent. The ad events are `adstart`, `adend`, `ads-ad-started`, `adserror` and `adtimeout`. |
| `seek` | Fires after `seeked`. |
| `ready` | The `ready` callback runs before the `ready` event. |
| `start` | Fires once per source. |
| `eventData.originalType` | Removed. |
| First `volumechange` at start | Not sent. |
| `playerload` | New: the player is created and listeners are attached. |
| Internal events (`refresh`, `refreshTextTracks`, `retryplaylist`, `fluid`, `resize`, ...), shoppable events and Video.js 8 component events (`playerresize`, `useractive`, ...) | Removed. |

`<cld-video-player>` also dispatches each event on the element as a `CustomEvent` with `detail` = `eventData`.

## Keyboard and gestures

With controls and the focus in the player, these keys act: Space and `k` (play, pause), `m` (mute), the left and
right arrows and `j`, `l` (seek), the up and down arrows (volume), `0` to `9`, Home and End (seek to a percent), `>`
and `<` (speed), `f` (fullscreen), `c` (captions) and `i` (picture-in-picture).

A double tap on the left or right third seeks 10 s on touch screens. A mouse double click goes fullscreen (see
`seekOnDoubleTap`).

## Styling

- The Video.js 8 classes (`.vjs-*`) are gone. CSS that targets them has no effect.
- The inner `<video>` has no `{id}_html5_api` id. Your `<video>` keeps its own `id`, `class` and `style`.
- The per-player class `.cld-video-player-{id}` is gone. To style one player, put a wrapper element around it.
- Kept: the root class `.cld-video-player`, the skin classes `.cld-video-player-skin-dark` / `-light`, and
  `.cld-fluid`.
- The public theming API is the `colors` option and the CSS variables `--color-base`, `--color-accent` and
  `--color-text`, set on the player or its root.
- Icons are inline SVG, not an icon font.
- An own caption theme (`textTracks.options.theme: 'my-theme'`) gets the class `.cld-captions-theme-my-theme` on the
  caption layer (v4: `.cld-styled-text-tracks-theme-my-theme`); style its text with `.cld-captions-text`.
- CSS of your page on element names (`button { width: 100% }`, `* { ... }`) does not reach into the player, nor into your
  own overlay content. Use a class: a rule with a class, an attribute or an ID still applies.
- Other inner class names are not a stable API: they can change in a minor release.

## Translation

v4 had no translation option. The Video.js 8 `language` and `languages` options are gone with `videojs`.

- The labels follow the nearest `lang` attribute (usually `<html lang>`). The player loads the Video.js language pack
  on demand.
- To add your own texts, use Video.js `registerI18n(locale, translations)` from `@videojs/html/i18n`. Import the
  language pack first: a registration for a locale stops its pack from loading.

## Ads, analytics and CSP

- **CSP `media-src`:** allow `blob:`. Captions, chapters and seek thumbnails are Blob URL tracks.
- **CSP `script-src`:** with `ads`, the player loads `https://imasdk.googleapis.com/js/sdkloader/ima3.js`.
- **CSP fonts:** a `fontFace` other than `Inter` or `inherit` (also in `textTracks.options`) loads from
  `fonts.googleapis.com`.
- **CDN chunks:** the CDN script loads its modules with `import()` from its own folder. Allow that origin in
  `script-src`.
- **`ads.debug`:** ignored (debug warning). It had no effect in v4 either.
- **Ad locale:** IMA settings are page-wide. With two players, the last `ads.locale` applies to both.
- **Ad gate:** until a pre-roll plays or times out, the player holds the content. Google Analytics does not
  see the play and pause of that hold, nor the ad itself. Cloudinary analytics sees them.
- **Post-roll:** `postrollTimeout` is now used. With a post-roll, `ended` comes after it.
- **Cloudinary analytics:** the analytics library can end a view by itself (page hide on a phone, `beforeunload` on
  a desktop). After a cancelled page leave on a desktop, the player can send no more views for that page.

## Escape hatches

- `player.videojs` is the Video.js 10 player element. It is `undefined` before `ready`. It is not the Video.js 8
  player: v4 calls on it do not work. It has no stability promise and can change in a minor release.
- `player.el()` is the player root. Use `player.el().querySelector('video')` for the media element.
