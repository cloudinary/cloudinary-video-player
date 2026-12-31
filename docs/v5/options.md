# Player options

Generated from `schema.json` by `npm run schema`: do not edit. The nested types are in [schema.json](../../schema.json).
For v4 names, see the [migration guide](MIGRATION.md).

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `cloudName` | string |  | Cloudinary cloud name. Alias: `cloud_name`. |
| `cloud_name` | string |  | Alias of `cloudName`. |
| `secure` | boolean | `true` | Use HTTPS URLs. |
| `privateCdn` | boolean |  | Deliver from a private CDN distribution. Alias: `private_cdn`. |
| `private_cdn` | boolean |  | Alias of `privateCdn`. |
| `secureDistribution` | string |  | Custom domain for HTTPS delivery. Alias: `secure_distribution`. |
| `secure_distribution` | string |  | Alias of `secureDistribution`. |
| `cname` | string |  | Custom domain (CNAME) for HTTP delivery. |
| `cdnSubdomain` | boolean |  | Spread HTTP delivery over CDN subdomains. Alias: `cdn_subdomain`. |
| `cdn_subdomain` | boolean |  | Alias of `cdnSubdomain`. |
| `secureCdnSubdomain` | boolean |  | Spread HTTPS delivery over CDN subdomains. Alias: `secure_cdn_subdomain`. |
| `secure_cdn_subdomain` | boolean |  | Alias of `secureCdnSubdomain`. |
| `useRootPath` | boolean |  | Use the root path (images only; a video URL with it fails, as in v4). Alias: `use_root_path`. |
| `use_root_path` | boolean |  | Alias of `useRootPath`. |
| `urlSuffix` | string |  | SEO suffix added to the URL. Alias: `url_suffix`. |
| `url_suffix` | string |  | Alias of `urlSuffix`. |
| `shorten` | boolean |  | Use the short `/iu/` URL form for image uploads. |
| `publicId` | string |  | Public ID of the video, or an absolute media URL. |
| `source` | SourceOptions |  | The source object (v4 `player()` configurations). |
| `cloudinaryConfig` | CloudinaryConfig |  | Cloudinary settings for this source; snake_case or camelCase keys. |
| `type` | string | `"upload"` | Delivery type, for example `upload`, `private`, `authenticated` or `live`. |
| `resourceType` | string | `"video"` | Resource type. Alias: `resource_type`. |
| `transformation` | Transformation |  | Transformation of this source only. The next source does not inherit it. |
| `sourceTransformation` | object |  | Transformation per source type, for example `{ "hls": [...] }`. |
| `rawTransformation` | string |  | Raw transformation string added to the URL. Alias: `raw_transformation`. |
| `sourceTypes` | array | `["auto"]` | Source types in order of preference: `auto`, `hls`, `dash`, `mp4`, `webm/vp9`, `audio`, and so on. |
| `breakpoints` | boolean | `false` | Choose the resolution from the player width and the device pixel ratio. |
| `maxDpr` | number | `2` | Maximum device pixel ratio for `breakpoints` (1, 1.5 or 2). |
| `aspectRatio` | string |  | Aspect ratio of the delivered video, for example `16:9`. |
| `cropMode` | "fill" \| "pad" \| "smart" |  | How `aspectRatio` resizes: `fill`, `pad` or `smart` (automatic gravity). |
| `cropPadColor` | string |  | Background color for `cropMode: 'pad'`, for example `#000000`. |
| `hdr` | boolean | `false` | Deliver HDR where the device supports it. |
| `poster` | any |  | Poster: an image URL or public ID, `{ publicId, transformation }`, `true` for the saved poster, or `false` for none. Default: the poster saved for the video in Cloudinary. |
| `posterOptions` | PosterOptions |  | Poster settings. |
| `textTracks` | TextTracks |  | Captions and subtitles. |
| `chapters` | any |  | Chapters: `true` (from Cloudinary), a VTT URL, `{ "url": "…" }`, or `{ "<seconds>": "<title>" }`. |
| `title` | string \| boolean |  | Title: text, or `true` to read it from the asset metadata. |
| `description` | string \| boolean |  | Description: text, or `true` to read it from the asset metadata. |
| `info` | SourceInfo |  | Title, subtitle and description. |
| `download` | boolean | `false` | Show a download button. |
| `recommendations` | array |  | Sources recommended at the end of this source, or a function that returns them. |
| `autoShowRecommendations` | boolean | `false` | Show the recommendations when the source ends. |
| `videoSources` | array |  | Sources for the source switcher. |
| `queryParams` | object |  | Query parameters added to every media URL. |
| `withCredentials` | boolean | `false` | Send cookies with every request for this source. |
| `adaptiveStreaming` | AdaptiveStreamingOptions | `{"strategy":"balanced"}` | Adaptive streaming settings. |
| `allowUsageReport` | boolean | `true` | Send the anonymous usage report and `_s=vp` on video-service requests. |
| `autoplay` | boolean | `false` | Start playback when the player loads. |
| `autoplayMode` | "always" \| "on-scroll" \| "never" |  | When to start playback: `always`, `on-scroll` (when the player is visible) or `never`. |
| `muted` | boolean | `false` | Start muted. The volume is preset to 0.4, so that unmuting is not at full volume. |
| `loop` | boolean | `false` | Play again from the start at the end. |
| `controls` | boolean | `false` | Show the controls. |
| `playsinline` | boolean |  | Play inline on iPhone. Default: `true` on iOS, `false` elsewhere. |
| `preload` | "auto" \| "metadata" \| "none" | `"metadata"` | How much media to load before play. |
| `fluid` | boolean | `false` | Fill the width of the container and keep the aspect ratio. |
| `width` | number |  | The width of the player, in px, up to the width of its container (Video.js 8 `width`; the `width` attribute of the `<video>` too). Without it, the player fills its container. |
| `height` | number |  | With `width`, the height of the player at that width, in px: the box keeps the ratio `width` / `height` when the container is narrower, until `aspectRatio` sets another ratio. It has no effect without `width`. |
| `bigPlayButton` | any | `true` | Show the large play button: `true`, `false`, or `init` (only before the first play). |
| `playbackRates` | array |  | Playback speeds in the speed menu, for example `[0.5, 1, 1.5, 2]`. Empty: no menu. |
| `skin` | "dark" \| "light" | `"dark"` | Skin. |
| `colors` | Colors |  | Player colors. A color that is not set comes from the skin. |
| `fontFace` | string | `"Inter"` | Font of the player UI. Any Google font. |
| `showLogo` | boolean | `true` | Show the Cloudinary logo. |
| `logoImageUrl` | string |  | Logo image URL (http or https). Default: the Cloudinary logo. |
| `logoOnclickUrl` | string | `"https://cloudinary.com/"` | Page opened by a click on the logo (http or https). |
| `showJumpControls` | boolean | `false` | Show the 10-second jump buttons. |
| `seekOnDoubleTap` | "touch" \| "all" \| false | `"touch"` | A double tap on the left or right third of the video seeks 10 seconds: `'touch'` on touch screens only (a mouse double click goes fullscreen anywhere, as v4), `'all'` for the mouse too, `false` never. |
| `pictureInPictureToggle` | boolean | `false` | Show the picture-in-picture button. |
| `controlBar` | any | `true` | `false` shows no control bar, only the large play and pause button in the center, also during play; the keyboard shortcuts and the gestures still work. There is then no visible sound button: a muted autoplay video stays muted unless the viewer presses `m` or the page has its own button. An object keeps the bar: `fullscreenToggle: false` hides the fullscreen button (the built-in `cld-adaptive-stream` profile sets it). |
| `chaptersButton` | boolean | `false` | Show the chapters menu button. |
| `seekThumbnails` | boolean | `true` | Show thumbnails over the seek bar. |
| `aiHighlightsGraph` | boolean | `false` | Show the AI highlights graph over the seek bar. |
| `hideContextMenu` | boolean | `false` | Disable the browser context menu on the player. |
| `floatingWhenNotVisible` | "left" \| "right" \| "none" | `"none"` | Float the player in a corner when it scrolls out of view. |
| `playlistWidget` | PlaylistWidgetOptions |  | Playlist widget. |
| `ads` | AdOptions |  | Video ads (IMA). |
| `analytics` | boolean | `false` | Send events to Google Analytics. |
| `cloudinaryAnalytics` | any | `true` | Send Cloudinary analytics: `true`, `false`, or custom data. |
| `playedEventPercents` | array | `[25,50,75,100]` | Percentages of the video that send `percentsplayed`. |
| `playedEventTimes` | array |  | Seconds of playback that send `timeplayed`. |
| `profile` | string |  | Player profile: built-in name, saved name or URL. `player()` and the element only. |
| `videoConfig` | boolean | `true` | Apply the configuration saved for the video in Cloudinary. `player()` and the element only. |
| `lazy` | any | `false` | Load the player on click (or on scroll); show the poster until then. |
| `schedule` | ScheduleOptions |  | Weekly schedule: outside it, the player shows the poster only. |
| `debug` | boolean | `false` | Report unknown, renamed, removed and invalid options in the console. |
| `maxTries` | number | `3` | Number of "video not ready" checks before the error. |
| `videoTimeout` | number | `55000` | Milliseconds between "video not ready" checks. |
| `fetchErrorUsingGet` | boolean | `false` | Read the Cloudinary error with a one-byte `GET` instead of `HEAD` (cookies only with `withCredentials`). |
