import type { Locator, Page } from '@playwright/test';
import { assets } from './assets.ts';
import { expect, NO_STREAMING_PLAYBACK, noStreamingPlayback, test } from './fixtures/example-page.ts';
import { expectPlays } from './fixtures/media.ts';
import { callPlayer, playerRegion, playerVideo } from './fixtures/player.ts';

test.skip(({ browserName }) => noStreamingPlayback(browserName), NO_STREAMING_PLAYBACK);

const region = (page: Page, n: number): Locator => playerRegion(page, `Adaptive streaming ${n}`);

/** The adaptive feature chunk: `chunks/` on the CDN, `assets/` in the npm build of the examples. */
const ADAPTIVE_CHUNK = /\/(chunks|assets)\/adaptive-[\w-]+\.js$/;

/** Opens the settings menu of player `n`, then one of its parts, and returns the choices in it. With one part only,
 *  the first click opens its list (v4), so the part's row is clicked only when the list is not open yet. */
async function openSettings(page: Page, n: number, part: 'Quality' | 'Audio'): Promise<Locator> {
  // The controls hide while the pointer is away from the player: a pointer move over it shows them.
  // `force`: the controls on top of the video take the pointer, which is the point.
  await playerVideo(page, n).hover({ force: true });
  const settings = region(page, n).getByRole('button', { name: 'Settings' });
  await expect(settings).toBeVisible();
  await settings.click();
  const choices = region(page, n).getByRole('menuitemradio');
  await choices.first().waitFor({ timeout: 2000 }).catch(() => region(page, n).getByRole('menuitem', { name: new RegExp(`^${part}`) }).click());
  return choices;
}

/** The video heights in an HLS multivariant playlist or a DASH manifest, smallest first. */
async function manifestHeights(page: Page, url: string): Promise<number[]> {
  const manifest = await (await page.request.get(url)).text();
  return [...manifest.matchAll(/RESOLUTION=\d+x(\d+)|height="(\d+)"/g)].map((match) => Number(match[1] ?? match[2])).sort((a, b) => a - b);
}

async function expectQualityMenus(page: Page, requests: string[]): Promise<void> {
  for (const [n, extension] of [[1, 'm3u8'], [2, 'mpd']] as const) {
    await callPlayer(page, n, 'play');
    await expectPlays(playerVideo(page, n));
    // The first manifest request of a stream is its multivariant playlist or its MPD
    const manifest = requests.find((url) => url.includes(`/${assets.seaTurtle.publicId}.${extension}`)) ?? '';
    const heights = await manifestHeights(page, manifest);
    expect(heights.length).toBeGreaterThan(1);

    const choices = await openSettings(page, n, 'Quality');
    await expect(choices.first()).toHaveText(/^\s*Auto/);
    await expect(choices).toHaveCount(heights.length + 1);
    expect((await choices.allInnerTexts()).slice(1).map((label) => Number.parseInt(label, 10))).toEqual(heights);
    await page.keyboard.press('Escape');
  }
}

// S6 (US3): HLS through hls.js and MPEG-DASH through dash.js, on one page.
for (const delivery of ['cdn', 'npm', 'element'] as const) {
  test(`adaptive-streaming: HLS and DASH play with delivery=${delivery} @smoke`, async ({ examplePage, page }) => {
    await examplePage.open('adaptive-streaming', delivery);
    await callPlayer(page, 1, 'play');
    await callPlayer(page, 2, 'play');
    await expectPlays(playerVideo(page, 1));
    await expectPlays(playerVideo(page, 2));
    // Streaming engines, not the progressive file: each player loaded its manifest
    expect(examplePage.requests.some((url) => url.includes(`/${assets.seaTurtle.publicId}.m3u8`))).toBe(true);
    expect(examplePage.requests.some((url) => url.includes(`/${assets.seaTurtle.publicId}.mpd`))).toBe(true);
    expect(await examplePage.axe()).toEqual([]);
  });

  test(`adaptive-streaming: the Quality menu lists Auto and every manifest rendition with delivery=${delivery} @smoke [qa:VIDEO-21423/quality-menu-lists-renditions risk:high]`, async ({ examplePage, page }) => {
    await examplePage.open('adaptive-streaming', delivery);
    await expectQualityMenus(page, examplePage.requests);
    expect(await examplePage.axe()).toEqual([]);
  });
}

// The chunk (menus and ABR) loads with the first HLS or DASH source: an MP4 player never downloads it.
for (const delivery of ['cdn', 'npm'] as const) {
  test(`adaptive-streaming: the chunk loads for HLS and DASH sources only, delivery=${delivery}`, async ({ examplePage, page }) => {
    await examplePage.open('minimal-v4', delivery);
    await callPlayer(page, 1, 'mute');
    await callPlayer(page, 1, 'play');
    await expectPlays(playerVideo(page));
    expect(examplePage.requests.filter((url) => ADAPTIVE_CHUNK.test(url))).toEqual([]);

    await examplePage.open('adaptive-streaming', delivery);
    await expect.poll(() => examplePage.requests.some((url) => ADAPTIVE_CHUNK.test(url))).toBe(true);
  });
}

// The Cloudinary MPD gives codecs="vp9", which the Media Capabilities API rejects: dash.js uses the MSE check (v4).
test('[qa:VIDEO-21423/docs-adaptive-streaming risk:high] the DASH VP9 preset plays in Chromium', async ({ examplePage, page }) => {
  await examplePage.open('adaptive-streaming');
  await callPlayer(page, 2, 'source', assets.seaTurtle.publicId, { sourceTypes: ['dash/vp9'], transformation: { streaming_profile: 'full_hd_vp9' } });
  await callPlayer(page, 2, 'play');
  await expectPlays(playerVideo(page, 2));
  expect(examplePage.requests.some((url) => url.includes('sp_full_hd_vp9') && url.includes('.mpd'))).toBe(true);
});

// Formats that Cloudinary has no public sample of: third-party test streams (assets.ts).
test('adaptive-streaming: AES-128 encrypted HLS with TS segments plays', async ({ examplePage, page }) => {
  await examplePage.open('adaptive-streaming');
  await callPlayer(page, 1, 'source', assets.thirdParty.aes128Hls);
  await callPlayer(page, 1, 'play');
  await expectPlays(playerVideo(page, 1));
  // The key was fetched: the segments really were encrypted
  expect(examplePage.requests.some((url) => url.endsWith('.key'))).toBe(true);
  expect(await examplePage.axe()).toEqual([]);
});

test('adaptive-streaming: live HLS with TS segments plays, and with one level and one audio track the Settings button is hidden', async ({ examplePage, page }) => {
  // No live host (the v4 live demo URL answers 404, and a third-party channel can go away): the Cloudinary playlist
  // without its end tag, which is how hls.js tells a live stream (v4 too). It does not grow; playing is enough here.
  await page.route(assets.seaTurtle.hlsMedia, async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()).replace('#EXT-X-ENDLIST', '') });
  });
  await examplePage.open('adaptive-streaming');
  await callPlayer(page, 1, 'source', assets.seaTurtle.hlsMedia);
  await callPlayer(page, 1, 'play');
  await expectPlays(playerVideo(page, 1));
  expect(await callPlayer(page, 1, 'duration')).toBe(Number.POSITIVE_INFINITY);
  // The `hidden` property, not the rendered state: the whole control bar may be hidden for other reasons
  await expect(region(page, 1).locator('.media-settings-button')).toHaveJSProperty('hidden', true);
  expect(await examplePage.axe()).toEqual([]);
});

test('adaptive-streaming: HLS with two audio renditions plays, and the Audio menu lists both', async ({ examplePage, page }) => {
  await examplePage.open('adaptive-streaming');
  await callPlayer(page, 1, 'source', assets.thirdParty.multiAudioHls);
  await callPlayer(page, 1, 'play');
  await expectPlays(playerVideo(page, 1));
  const choices = await openSettings(page, 1, 'Audio');
  await expect(choices).toHaveText(['BipBop Audio 1', 'BipBop Audio 2']);
  await page.keyboard.press('Escape');
  expect(await examplePage.axe()).toEqual([]);
});
