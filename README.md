# cloudinary-video-player

Cloudinary Video Player is a JavaScript-based HTML video player bundled with many valuable customization and integration capabilities, and is monetization and analytics-ready. The player is fully responsive for use in any device or screen size, and is integrated with Cloudinary's video delivery and manipulation solution.

This README includes basic information for installation and getting started. View the [documentation](https://cloudinary.com/documentation/cloudinary_video_player) for comprehensive guidance on integration and all the available features.

## Installation

### NPM
1. Install using:

   ```shell
   npm install cloudinary-video-player
   ```
2. Import the package:

   ```js
   import cloudinary from 'cloudinary-video-player';
   import 'cloudinary-video-player/player.min.css';
   ```

### CDN

Cloudinary Video Player can also be included directly from the [jsDelivr CDN](https://www.jsdelivr.com/), optional plugins will be lazy-loaded on demand:

```html
<link href="https://cdn.jsdelivr.net/npm/cloudinary-video-player/dist/player.min.css" rel="stylesheet">

<script src="https://cdn.jsdelivr.net/npm/cloudinary-video-player/dist/player.min.js" type="text/javascript"></script>
```


## Getting started

Create a video tag containing `cld-video-player` class and a supported skin class:
```html
<video
  id="player"
  controls
  autoplay
  data-cld-public-id="dog"
  class="cld-video-player cld-fluid">
</video>
```

Instantiate a new cloudinary Video Player:
```javascript
cloudinary.videoPlayer('player', {
   cloudName: 'demo',
   publicId: 'cld-sample-video'
});
```

## Documentation
- [Documentation](https://cloudinary.com/documentation/cloudinary_video_player)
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
