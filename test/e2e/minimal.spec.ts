import { createRequire } from 'node:module';
import { assets } from './assets.ts';
import { expect, NO_STREAMING_PLAYBACK, noStreamingPlayback, test } from './fixtures/example-page.ts';
import { expectPlays } from './fixtures/media.ts';
import { callPlayer, playerVideo, startingWith } from './fixtures/player.ts';

const hlsScript = createRequire(import.meta.url).resolve('hls.js/dist/hls.min.js');

// Walking skeleton (T028): the built loader runs on the examples page, and this browser can
// decode the live H.264 HLS media that the player will use (hls.js on a plain <video>).
test('minimal-v4: the loader runs @smoke', async ({ examplePage, page }) => {
  await examplePage.open('minimal-v4');
  expect(await page.evaluate(() => typeof (window as Window & { cloudinary?: object }).cloudinary)).toBe('object');
  expect(await examplePage.axe()).toEqual([]);
});

test('minimal-v4: live HLS media plays in this browser @smoke', async ({ examplePage, page, browserName }) => {
  test.skip(noStreamingPlayback(browserName), NO_STREAMING_PLAYBACK);
  await examplePage.open('minimal-v4');
  await page.addScriptTag({ path: hlsScript });
  await page.evaluate((src) => {
    const video = Object.assign(document.createElement('video'), { id: 'probe', muted: true });
    document.body.append(video);
    const { Hls } = window as unknown as { Hls: new () => { loadSource(url: string): void; attachMedia(media: HTMLVideoElement): void } };
    const hls = new Hls();
    hls.loadSource(src);
    hls.attachMedia(video);
    void video.play();
  }, assets.seaTurtle.hls);
  await expectPlays(page.locator('#probe'));
});

// S1 (v4 snippet, classic script) and S2 (custom element): the saved poster, then playback.
for (const delivery of ['cdn', 'npm', 'element'] as const) {
  // [qa:options-on-demand/v4-snippet-plays risk:high]
  test(`minimal-v4 renders and plays with delivery=${delivery} @smoke`, async ({ examplePage, page }) => {
    await examplePage.open('minimal-v4', delivery);
    await expect(page.getByRole('region', { name: 'Minimal setup' })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Delivery' }).locator('[aria-current="page"]')).toHaveAttribute('href', `?preset=minimal-v4&delivery=${delivery}`);
    // Called before the player files load: the shell queues them (contracts/public-api.md)
    await page.evaluate(() => {
      const [player] = window.examples.players as Array<{ mute(): unknown; play(): unknown }>;
      player.mute();
      player.play();
    });
    // The poster the player shows: the shell paints it on the <video>, the skin's <media-poster> once the layer is up
    await expect.poll(() => callPlayer(page, 1, 'currentPoster')).toMatch(startingWith(`${assets.seaTurtle.savedPoster}?`));
    await expectPlays(playerVideo(page));
    // Every skin element is defined: a bundler once dropped the skin's side-effect imports
    await expect(page.locator('.cld-video-player :not(:defined)')).toHaveCount(0);
    expect(await examplePage.axe()).toEqual([]);
  });
}

// T083 (FR-041): the font file next to the player CSS loads in each delivery mode (a relative URL resolves
// against the CSS file on a CDN, and a bundler copies it for npm).
for (const delivery of ['cdn', 'npm'] as const) {
  test(`minimal-v4 loads the shipped Inter font with delivery=${delivery}`, async ({ examplePage, page }) => {
    const font = page.waitForResponse((response) => response.url().includes('inter-latin-wght-normal'));
    await examplePage.open('minimal-v4', delivery);

    expect((await font).status()).toBe(200);
    await expect
      .poll(() => page.evaluate(() => [...document.fonts].some(({ family, status }) => family.includes('Inter Variable') && status === 'loaded')))
      .toBe(true);
  });
}
