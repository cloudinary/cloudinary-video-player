import { expect, NO_STREAMING_PLAYBACK, noStreamingPlayback, test } from './fixtures/example-page.ts';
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
    // autoplay-on-scroll pauses a player that is out of view, once its code loads
    await playerVideo(page).scrollIntoViewIfNeeded();
    await callPlayer(page, 1, 'mute');
    await callPlayer(page, 1, 'play');
    await expectPlays(playerVideo(page));
  });
}

for (const delivery of ['cdn', 'npm', 'element'] as const) {
  test(`google-analytics sends the player's hits to the page's gtag with ${delivery} delivery [qa:VIDEO-21618/ga-hits-${delivery} risk:medium]`, async ({ examplePage, page, browserName }) => {
    test.skip(noStreamingPlayback(browserName), NO_STREAMING_PLAYBACK);
    await examplePage.open('google-analytics', delivery);
    // The Code tab defines `gtag` before the player, and after the imports of a module
    await expect(page.locator('#code')).toHaveText(delivery === 'npm' ? /import [\s\S]*window\.gtag = [\s\S]*videoPlayer\(/ : /window\.gtag = [\s\S]*(videoPlayer\(|<cld-video-player)/);
    const hits = (): Promise<unknown[]> => page.evaluate(() => ((window as Window & { dataLayer?: unknown[][] }).dataLayer ?? []).map((hit) => hit[1]));
    // The feature loads on demand: a play before it loaded sends no "Play" hit
    await expect.poll(hits).toContain('Player Load');
    await callPlayer(page, 1, 'mute');
    await callPlayer(page, 1, 'play');
    await expectPlays(playerVideo(page));
    await expect.poll(hits).toEqual(expect.arrayContaining(['Player Load', 'Video Load', 'Play', 'Start']));
    await expect(page.locator('#events-body tr', { hasText: 'Player Load' })).toContainText('gtag');
    // The player never loads Google's script (SC-013), and the page does not either
    expect(examplePage.requests.filter((url) => /google/.test(new URL(url).hostname))).toEqual([]);
  });
}
