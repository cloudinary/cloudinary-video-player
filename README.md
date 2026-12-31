# cloudinary-video-player

Cloudinary Video Player is a responsive HTML video player for Cloudinary videos, with adaptive streaming, captions,
playlists, ads and analytics. Version 5 is built on [Video.js 10](https://videojs.org/).

> **v5 is a pre-release.** v4 stays on the npm `latest` tag. To upgrade from v4, read the
> [migration guide](docs/v5/MIGRATION.md).

## Installation

### CDN

Pin the exact version: jsDelivr URLs with no version stay on v4 until 5.0.0. Features load on demand from the same
folder.

```html
<link href="https://cdn.jsdelivr.net/npm/cloudinary-video-player@5.0.0-alpha.1/dist/player.min.css" rel="stylesheet">
<script src="https://cdn.jsdelivr.net/npm/cloudinary-video-player@5.0.0-alpha.1/dist/player.min.js"></script>
```

The script sets `window.cloudinary` and registers the `<cld-video-player>` element.

### npm

```shell
npm install cloudinary-video-player@alpha
```

```js
import { videoPlayer, defineElement } from 'cloudinary-video-player';
import 'cloudinary-video-player/cld-video-player.min.css';
```

The package is ESM only. Call `defineElement()` once to use `<cld-video-player>`.

## Getting started

Use the element:

```html
<cld-video-player cloud-name="demo" public-id="cld-sample-video" controls muted></cld-video-player>
```

Or a `<video>` tag and a factory, as in v4:

```html
<video id="player" class="cld-video-player" controls muted></video>
<script>
  cloudinary.videoPlayer('player', {
    cloudName: 'demo',
    publicId: 'cld-sample-video'
  });
</script>
```

With npm, call the imported `videoPlayer('player', { ... })`. The element takes any option as a kebab-case attribute
(`public-id`, `cloud-name`). Object options take JSON, for example `colors='{"accent":"#ff0"}'`. The player fills
its container; set `width` (px) for a smaller player.

### Show the poster sooner

By default, the browser finds the poster only after the player script and its options load. For a video at the top of
the page, put the image URL in the HTML, and the browser loads it with the page:

```html
<video id="player" class="cld-video-player" controls muted width="640" height="360"
  poster="https://res.cloudinary.com/demo/video/upload/c_limit,w_1280/f_auto/q_auto/cld-sample-video.jpg"></video>
```

- This image replaces the poster saved for the video in Cloudinary.
- Use it on a `<video>`, not inside `<cld-video-player>`.
- Without it, the player shows a black box until the saved poster loads.

## Documentation
- [Migration guide (v4 to v5)](docs/v5/MIGRATION.md)
- [Documentation (v4)](https://cloudinary.com/documentation/cloudinary_video_player)
- [API Reference](https://cloudinary.com/documentation/video_player_api_reference)
- [Demos](https://cloudinary.com/demos?filter=videos)
- [Code Examples](https://cloudinary.github.io/cloudinary-video-player/)
- [Video Player Studio](https://studio.cloudinary.com/) 

## Development
In order to run this project locally:
1. Clone this repository
1. `npm install`
1. `npm run dev`, then open the examples page that Vite prints

## Examples
The examples page (`examples/player.html`) runs one example at a time with the player from this repository.

- **Rail**: every example in `examples/presets/`, grouped by feature. Press `/` to filter.
- **Delivery**: the same example as a CDN script, an npm import or a custom element.
- **Inspector**: the code that runs (Code), the player and `<video>` events (Events), the player options as
  JSON (Config) and the console errors and warnings (Console).
- **Link**: the address holds the example, the delivery mode and the edited options, so a link opens the same
  example. For example `player.html?preset=chapters&delivery=npm`.

To add an example, add a preset to a file in `examples/presets/`: flat player options, a `description`, and a
`label` for each player when there are several.

`npm run build && npm run build:examples` builds the site as Netlify serves it (`examples/dist/`); each pull
request gets a deploy preview.
