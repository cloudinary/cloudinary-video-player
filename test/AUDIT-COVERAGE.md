# v4 audit defects: v5 test coverage (SC-011)

Each defect, bug, race, leak or risky behaviour in `specs/001-v5-videojs10-rewrite/audit.md` (sections D–L), mapped to the v5 test that covers it, or to "not applicable" with a reason. Checked 2026-12-15. Test titles are quoted; `›` separates a `describe` title from a test title.

| # | v4 defect (audit section) | v5 coverage | Notes |
|---|---|---|---|
| 1 | Cloud settings accepted 3 ways; `cloudinaryConfig` needs snake_case (D) | `test/unit/options/normalize.test.ts` › "lets cloudinaryConfig win over top-level cloud keys (v4)"; `test/unit/source/build-source.test.ts` › "accepts the v4 snake_case names in source options" | snake_case names are aliases (`renames.ts`). |
| 2 | `ima` and `qualitySelector` are never read (D) | `test/unit/options/debug-report.test.ts` › "uses the generic message for options that had no effect in v4" | Debug mode names them as ignored. |
| 3 | Player-level `queryParams` is never read (D) | **GAP** | v5 merges it into each source (contracts/options.md). A test would check that a player-level `queryParams` reaches the media URL, and that a source value wins. |
| 4 | `videojs` vs `videoJS` spelled two ways (D) | `test/unit/options/debug-report.test.ts` › "names removed options and their replacement" and "uses the generic message for options that had no effect in v4" | Both are removed options. |
| 5 | `muted` forces volume 0.4 (D) | `test/browser/shell/video-player.test.ts` › "answer from the known state, never with the player object" | Kept on purpose (v4 default, T030); the test confirms 0.4. |
| 6 | `maxTries` / `videoTimeout` read from Video.js internals (D) | `test/unit/errors.test.ts` › "startNotReadyWatchdog" › "uses the maxTries and videoTimeout options" | |
| 7 | Every `<video>` attribute parsed as an option, also `class` and `id` (D) | `test/unit/options/attributes.test.ts` › "ignores every other attribute" | |
| 8 | Attribute values "0" / "false" stay strings (D) | `test/unit/options/attributes.test.ts` › "parseAttributeValue" table | |
| 9 | `rawTransformation` and `raw_transformation` act differently (D) | `test/unit/options/normalize.test.ts` › "converts aliases and drops removed options"; `test/unit/source/renditions.test.ts` › "joins named transformations to the added step, and puts rawTransformation last (v4)" | One option, one alias. |
| 10 | `info()` gives the description as subtitle too (D) | `test/unit/source/build-source.test.ts` › "falls back to `info.title` and `info.subtitle`, never `info.description` (v4)" | |
| 11 | Public, mutable `options` object (D) | `test/unit/options/normalize.test.ts` › "returns a frozen copy and never changes the input" | |
| 12 | Chaining broken: `source()` and others return the Video.js player (D) | `test/browser/shell/video-player.test.ts` › "returns the player from every action and setter, and applies them at ready in call order" | |
| 13 | `volume(0)`, `width(0)`, `height(0)` act as getters (D) | Not applicable | Combined getter/setters are split (contracts/public-api.md, FR-004). |
| 14 | `playNext()` / `playPrevious()` recurse forever before the playlist loads (D) | `test/browser/shell/playlist.test.ts` › "gives the playlist at once, before ready; the moves apply at ready in call order" and "ends on `source()`: the old handle does nothing, and `playNext()` of the player neither" | |
| 15 | The last source's transformation carries over to the next source (D) | `test/unit/source/build-source.test.ts` › "never carries a transformation over to the next source"; `test/e2e/api.spec.ts` › "api: a source carries no part of the previous source’s transformation, cloud or query parameters" | |
| 16 | 4 return shapes; lazy and scheduled stubs drop `source()` (D) | `test/browser/shell/factories.test.ts` › "finds a <video> by ID ..., and returns the player at once"; `test/browser/shell/lazy.test.ts` › "loads the layer on a click, and plays it after the calls queued before" | One player object; calls queue until ready. |
| 17 | Deferred proxy getters return the proxy; `has` trap always true (D) | `test/browser/shell/video-player.test.ts` › "answer from the known state, never with the player object" | No Proxy in v5. |
| 18 | HLS check fails on a URL with a query string (E) | `test/unit/source/renditions.test.ts` › "types a raw URL by its extension, with a query string or a fragment" | |
| 19 | Poster logic in 5 places (E) | `test/unit/source/poster.test.ts` › "poster precedence (data-model §5, FR-038)" | One resolver. |
| 20 | Error probe: `Content-Range` sent as a request header, `status` read on an array, module constants changed (E) | `test/unit/errors.test.ts` › "sends GET with a one-byte Range header when fetchErrorUsingGet is set", "maps the x-cld-error header of a failed response", "returns null instead of throwing when the request fails" | |
| 21 | Leftover source options leak into the URL options (E) | Not applicable | `mediaUrl` takes named fields only; there is no options bag. |
| 22 | Per-source cloud settings change the player-wide config (E) | `test/unit/source/build-source.test.ts` › "keeps the cloud settings of one source out of the player and of the next source"; `test/unit/options/normalize.test.ts` › "overrides the player settings for one source without changing them (FR-009)" | |
| 23 | Profile URL pattern not anchored (E) | `test/unit/url/media-url.test.ts` › "is true only for an absolute http(s) URL"; `test/unit/video-service.test.ts` › "builds the profile URL: ..." | |
| 24 | `constructor.name` checks break when minified (E) | Not applicable | No `constructor.name` in `src/`. |
| 25 | A scheduled player never starts when its window opens (F) | `test/browser/shell/schedule.test.ts` › "settles when the next range opens, without a reload" and "loads the layer when the window opens, and keeps it at the end"; `test/e2e/schedule.spec.ts` | |
| 26 | Adaptive streaming re-adds listeners on each `loadstart` (G) | `test/browser/features/adaptive.test.ts` › "builds hls.js once, with the settings, when the chunk comes at %s" and "adds the settings menu with the HLS renditions, once per source, ..." | |
| 27 | Adaptive streaming set up only by the first source (G) | `test/browser/features/adaptive.test.ts` › "sets up for an HLS source after an MP4 one, and removes the menu for the next MP4 source" | |
| 28 | Adaptive streaming uses a private tech API and needs `window.videojs` (G) | Not applicable | No Video.js 8 techs or global; Video.js 10 media elements. |
| 29 | AI highlights graph colour is hardcoded (G) | **GAP** | v5 uses `currentColor`. A test would check that the graph fill follows the skin text colour (dark and light). |
| 30 | GA "Ended" fires once per player life (G) | **GAP** | The GA test checks one "Ended" per source, not a second source. A test would check "Ended" again after a new source ends. |
| 31 | GA analytics coupled to shoppable (G) | Not applicable | Shoppable is dropped (`renames.ts`). |
| 32 | Autoplay on scroll: unthrottled scroll listener (G) | Not applicable | v5 uses an IntersectionObserver; behaviour in `test/browser/features/autoplay-on-scroll.test.ts`. |
| 33 | Cloudinary analytics reads the media through a side channel (G) | `test/browser/features/cloudinary-analytics.test.ts` › "sends the views of the real layer; after an HLS source change while playing, the view has the next source" | |
| 34 | Chapters monkey-patch the time tooltips (G) | `test/browser/features/chapters.test.ts` › "shows the video-service chapters as segments, with the title in the preview and the control bar" | Video.js 10 segments; no patch. |
| 35 | Floating player wraps the host DOM (G) | `test/browser/features/floating.test.ts` › "floats in the bottom right corner once played, ..." | Checks that the player's place in the page stays. |
| 36 | Interaction areas: first source only, hardcoded URLs, IE11 code, no keyboard (G) | Not applicable | Feature dropped (`renames.ts`). |
| 37 | Playlist calls `disposePlaylist` / `sourcesByTag`, which do not exist (G) | `test/browser/shell/playlist.test.ts` › "ends on dispose"; "sourcesByTag()" › "gives the items of the layer, also when asked before ready" | |
| 38 | Download: 423 polling (G) | `test/browser/features/download.test.ts` › "waits while Cloudinary prepares the file, then downloads it once" and "goes away on a source without `download`, and stops checking a file of the old source" | |
| 39 | Download: the busy spinner can hang (G) | **GAP** | A test would check that a failed check (network error) or the last 423 try ends the busy state. |
| 40 | Shoppable: new widget per source leaks listeners; `window.open` without `noopener` (G) | Not applicable | Feature dropped (`renames.ts`). |
| 41 | Caption styles: a `<style>` per call; user CSS through `innerHTML` (G) | `test/browser/features/captions.test.ts` › "applies the `textTracks.options` styles through CSSOM"; `test/browser/features/lifecycle.test.ts` › "captions: sets up, leaves nothing after a source without it, ..." | |
| 42 | Text tracks remove every remote track, also chapters (G) | `test/browser/features/captions.test.ts` › "removes its tracks and the overlay on a new source, and keeps the other tracks (FR-018)"; `test/browser/features/text-tracks.test.ts` › "keeps the chapters, the thumbnails and the graph when captions turn off and on (FR-018)" | |
| 43 | Transcripts: 202 polling (G) | `test/unit/tracks/transcript.test.ts` › "asks again after each retry delay while the service answers 202" and "stops polling when the signal aborts during a wait" | |
| 44 | Seek thumbnails: module-global cache (G) | `test/browser/features/thumbnails.test.ts` › "replaces the track for the next source, also when the earlier sprite loads after the change" | |
| 45 | Two source events (`cldsourcechanged`, `sourcechanged`); ~30 untyped events (G) | `test/browser/player/event-bridge.test.ts` › "emits posterchange and sourcechanged { source, sourceOptions } for each source"; `test/unit/events.test.ts` › "leaves internal and removed v4 events out" | |
| 46 | `TitleBar` shadows the Video.js 8 `TitleBar` (G) | Not applicable | No Video.js 8 component registry. |
| 47 | Error display renders HTML (`innerHTML`) (G) | `test/browser/player/error-display.test.ts` › "renders markup in a public ID as text"; `test/browser/features/title.test.ts` › "shows the title and the description as text, never as markup (FR-030)" | |
| 48 | Logo link URL not checked (G) | `test/browser/features/logo.test.ts` › "never uses a URL that is not http or https"; `test/unit/options/debug-report.test.ts` › "accepts only http and https logo URLs" | |
| 49 | Recommendations: misspelled ARIA labels, not a dialog (G) | `test/browser/features/recommendations.test.ts` › "shows four items at the end in a named dialog: ..."; `test/e2e/a11y.spec.ts` › "a11y: the recommendations end screen has no axe violations, ..." | |
| 50 | Init-vs-update races in plugins (G) | `test/browser/player/feature-events.test.ts` › "adds no listener for a feature whose source changed before it set up"; `test/browser/player/late-feature.test.ts` › "keeps playing when the adaptive chunk loads after the media" | |
| 51 | Player and control bar prototypes changed globally at import (G) | Not applicable | No Video.js 8 component registry to change. |
| 52 | Shared state hung on the player object (G) | `test/browser/shell/independence.test.ts` › "gives each player its own root, media, options and layer"; `test/e2e/multiple-players.spec.ts` | |
| 53 | Plugins have no dispose path (G) | `test/browser/features/lifecycle.test.ts` › "${feature}: sets up, leaves nothing after a source without it, and nothing that acts after dispose"; `test/e2e/dispose.spec.ts` › "100 create and dispose cycles leave no listener, interval or element, and free every player" | |
| 54 | Event handlers keyed by their function source text (G) | `test/browser/shell/video-player.test.ts` › "one() runs once; off() removes one handler or every handler of the event" | Two mock handlers on one event; only one is removed. |
| 55 | `removeAllListeners` does nothing (G) | `test/browser/shell/video-player.test.ts` › "one() runs once; off() removes one handler or every handler of the event" and "disposes the layer once, emits dispose once, removes the wrapper and the listeners" | |
| 56 | `playerload` fires before listeners can subscribe (G) | `test/browser/shell/video-player.test.ts` › "attached right after creation get playerload, ready and the events of the layer (FR-027)" | |
| 57 | Focus outline replaced by a text shadow (G, styling) | `test/browser/skin/keyboard.test.ts` › "shows a two-color focus ring on every control in the ${skin} skin (WCAG C40)" | |
| 58 | Google Fonts request by default (G styling, H) | `test/browser/skin/font.test.ts` › "uses the shipped Inter by default, with no request to another host (SC-013)"; `test/e2e/hosts.spec.ts` › "default options request only the page host and Cloudinary hosts" | |
| 59 | Icon font reuses the "VideoJS" family (G, styling) | Not applicable | v5 draws SVG icons. |
| 60 | Internal usage report per source change (H) | `test/unit/usage-report.test.ts` › "never sends a URL, title, description, ID, tag, label, font or color (FR-028)"; `test/unit/send-usage-report.test.ts` › "sends nothing with `allowUsageReport: false` ..." | |
| 61 | `api_secret`, `sign_url`, `auth_token` accepted in the page (H) | `test/unit/options/normalize.test.ts` › "secrets (FR-029)" › "drops a secret in %s with a warning in every mode" | |
| 62 | A raw-URL profile merges any JSON into the options (H) | `test/unit/options/normalize.test.ts` › "applies the precedence options > attributes > saved > defaults"; `test/browser/features/logo.test.ts` › "never uses a URL that is not http or https" | Kept (FR-010): local options win, logo URLs must be http(s). |
| 63 | Per-asset configuration merged silently by default (H) | `test/unit/video-service.test.ts` › "makes no request without a profile and a public ID, or with `videoConfig: false`"; `test/browser/shell/element.test.ts` › "makes no request with video-config=\"false\"" | Kept on by default (FR-010); opt-out tested. |
| 64 | Base64 public ID in the config URL is not URL-safe (H) | `test/unit/video-service.test.ts` › "url-parity: config.json" (case `config-video-private-unicode`) | Kept on purpose: the service reads the standard alphabet. |
| 65 | Profile name not URL-encoded (H) | `test/unit/video-service.test.ts` (profileUrl test) | Fixed in v5: the name is URL-encoded; a space is still `+`, as v4. |
| 66 | Poster `tx` parameter not encoded (H) | `test/unit/video-service.test.ts` › "encodes `tx` also without `_s` ..." | |
| 67 | `withCredentials` / private media regressions (K) | `test/unit/errors.test.ts` › "sends HEAD with credentials when withCredentials is set"; `test/browser/features/chapters.test.ts` › "fetches a chapters file with the source credentials" | |
| 68 | Profile and config merge order regressions (K) | `test/unit/options/normalize.test.ts` › "applies the precedence options > attributes > saved > defaults"; `test/browser/shell/factories.test.ts` › "resolves after the saved configuration applies, under the attributes and the options (FR-010)" | |
| 69 | Poster default changes (K) | `test/unit/source/poster.test.ts` › "poster precedence (data-model §5, FR-038)"; `test/e2e/poster.spec.ts` › "poster: the saved poster is painted first and does not change when the configuration arrives" | |
| 70 | Old e2e: smoke only, empty source switcher spec, skipped console test (I) | `test/browser/features/source-switcher.test.ts` › "source switcher"; `test/e2e/examples.spec.ts` › "${preset} renders and plays with no console error" | |
| 71 | Old validator tests dead, not run in CI (I) | `test/unit/options/validators.test.ts` › "validator primitives (v4 isValidConfig cases)" | |
| 72 | 360 demo needs a plugin that is not in the repo (J) | Not applicable | 360 video is not in 5.0 (spec feature list). |
| 73 | CI runs no lint and no type check; `npm run lint` broken (L) | Not applicable | Not a test: `.github/workflows/v5-pr.yml` runs `typecheck` and `lint`. |

Count: 56 covered / 13 not applicable / 4 gaps.
