import { NO_STREAMING_PLAYBACK, noStreamingPlayback, test } from './fixtures/example-page.ts';
import { expectPlays } from './fixtures/media.ts';
import { callPlayer, playerVideo } from './fixtures/player.ts';

// The presets that no other spec opens. An integrator copies a preset: it must render and play, and the fixture
// fails the test on any console error. error-message is left out: it shows errors by design.
const PRESETS = [
  'colors',
  'font-face',
  'title',
  'speed-and-big-play',
  'all-controls',
  'seek-thumbnails',
  'ai-highlights-graph',
  'autoplay-on-scroll',
  'google-analytics',
  'cloudinary-analytics',
];

for (const preset of PRESETS) {
  test(`${preset} renders and plays with no console error [qa:VIDEO-21423/every-preset-plays-without-errors risk:high]`, async ({ examplePage, page, browserName }) => {
    test.skip(noStreamingPlayback(browserName), NO_STREAMING_PLAYBACK);
    await examplePage.open(preset);
    await callPlayer(page, 1, 'mute');
    await callPlayer(page, 1, 'play');
    await expectPlays(playerVideo(page));
  });
}
