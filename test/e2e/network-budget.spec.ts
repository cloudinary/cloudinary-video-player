import type { Page } from '@playwright/test';
import { expect, test as base } from './fixtures/example-page.ts';

// What a player downloads from Cloudinary before play: media is billed delivery, and a page with many players pays it
// for each one. `preload: 'none'` loads no media; `metadata` loads a little; a lazy or scheduled player loads no media
// before it opens, then follows `preload`; the seek thumbnail image waits for the first use of the time slider.
//
// A "not loaded" check needs time to pass: each page also has a control player of another asset, made after the tested
// one, and a check waits until the control loaded what the tested player must not.

// The example-page fixture fails a test on console errors; these pages are not presets, so it only listens
const test = base.extend<{ consoleCheck: void }>({
  consoleCheck: [async ({ examplePage }, use) => {
    void examplePage;
    await use();
  }, { auto: true }],
});

const PAGE = '/network-budget.html';
const TESTED = 'sea_turtle';
const CONTROL = 'dog';
const KB = 1024;
const HAVE_NOTHING = 0;
const HAVE_METADATA = 1;
const HAVE_FUTURE_DATA = 3;

interface Transfer {
  url: string;
  bytes: number;
}

type Options = Record<string, unknown>;

/** The tested player (`options`, then `after`), then the control player (`control`), with the CDN build. */
const html = (options: Options, control: Options, after = ''): string => `<!doctype html><html lang="en"><head><title>Network budget</title>
<link rel="stylesheet" href="/player.min.css"><script src="/player.min.js"></script></head>
<body style="width:640px"><video id="player-1"></video><video id="player-2"></video><script>
window.created = cloudinary.player('player-1', ${JSON.stringify({ cloudName: 'demo', publicId: TESTED, ...options })})
  .then(async (player) => {
    window.player = player;
    ${after}
    await cloudinary.player('player-2', ${JSON.stringify({ cloudName: 'demo', publicId: CONTROL, ...control })});
  });
</script></body></html>`;

/** Opens a player page and counts the bytes of every Cloudinary video URL, also of requests still in flight. The list grows with later requests. */
async function open(page: Page, options: Options, control: Options, after?: string): Promise<Transfer[]> {
  await page.route(`**${PAGE}`, (route) => route.fulfill({ contentType: 'text/html', body: html(options, control, after) }));
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.enable');
  const transfers: Transfer[] = [];
  const byId = new Map<string, Transfer>();
  cdp.on('Network.requestWillBeSent', ({ requestId, request }) => {
    if (!request.url.startsWith('https://res.cloudinary.com/demo/video/')) return;
    const transfer = { url: request.url, bytes: 0 };
    byId.set(requestId, transfer);
    transfers.push(transfer);
  });
  cdp.on('Network.dataReceived', ({ requestId, encodedDataLength }) => {
    const transfer = byId.get(requestId);
    if (transfer) transfer.bytes += encodedDataLength;
  });
  await page.goto(PAGE);
  await page.evaluate(() => (window as unknown as { created: Promise<void> }).created);
  return transfers;
}

const IMAGE = /\.(jpe?g|png|webp|avif)(\?|$)|\/f_(jpg|auto:image)|\/so_|\/e_preview/;
const TEXT = /\.(vtt|json)(\?|$)/;
const MANIFEST = /\.m3u8(\?|$)/;
/** Video data of `asset`: the video file, HLS segments and init files; not a poster, sprite, text file or manifest. */
const media = (transfers: Transfer[], asset = TESTED): Transfer[] =>
  transfers.filter(({ url }) => url.includes(asset) && !IMAGE.test(url) && !TEXT.test(url) && !MANIFEST.test(url));
const bytes = (transfers: Transfer[]): number => transfers.reduce((sum, { bytes: size }) => sum + size, 0);
const readyState = (page: Page, n: number): Promise<number> =>
  page.evaluate((id) => (document.querySelector(`#${id} video, video#${id}`) as HTMLVideoElement).readyState, `player-${n}`);
/** The control player has its metadata: the tested player had the time to load as much. */
const controlLoaded = (page: Page): Promise<void> => expect.poll(() => readyState(page, 2)).toBeGreaterThanOrEqual(HAVE_METADATA);
const currentTime = (page: Page): Promise<number> => page.evaluate(() => (document.querySelector('#player-1 video, video#player-1') as HTMLVideoElement).currentTime);
/** A player that loaded nothing still plays. */
async function expectPlaysOnPlay(page: Page): Promise<void> {
  await page.evaluate(() => (window as unknown as { player: { play(): Promise<void> } }).player.play());
  await expect.poll(() => currentTime(page)).toBeGreaterThan(0);
}

test.describe('network budget before play', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'Counts bytes through the Chrome DevTools Protocol');

  test('[qa:VIDEO-21423/preload-none-mp4 risk:high] an MP4 player with `preload: none` loads no video data', async ({ page }) => {
    const transfers = await open(page, { preload: 'none', sourceTypes: ['mp4'] }, { sourceTypes: ['mp4'] });
    await controlLoaded(page);
    expect(media(transfers)).toEqual([]);
    expect(await readyState(page, 1)).toBe(HAVE_NOTHING);
  });

  test('[qa:VIDEO-21423/preload-none-hls risk:high] an HLS player with `preload: none` loads its manifest at most, no segment', async ({ page }) => {
    const transfers = await open(page, { preload: 'none', sourceTypes: ['hls'] }, { sourceTypes: ['hls'] });
    await controlLoaded(page);
    expect(media(transfers)).toEqual([]);
    expect(transfers.filter(({ url }) => url.includes(TESTED) && MANIFEST.test(url)).length).toBeLessThanOrEqual(1);
    await expectPlaysOnPlay(page);
  });

  test('[qa:VIDEO-21423/preload-none-hls-autoplay risk:medium] an HLS player with `preload: none` and `autoplay` plays', async ({ page }) => {
    await open(page, { preload: 'none', sourceTypes: ['hls'], autoplay: true, muted: true }, {});
    await expect.poll(() => currentTime(page)).toBeGreaterThan(0);
  });

  test('[qa:VIDEO-21423/preload-metadata-budget risk:medium] the default player (`preload: metadata`) loads the start of the video only', async ({ page }) => {
    // The control buffers with `preload: auto`: 5 times the budget, slower on a busy network
    const transfers = await open(page, {}, { sourceTypes: ['mp4'], preload: 'auto' });
    await expect.poll(() => bytes(media(transfers, CONTROL)), { timeout: 20_000 }).toBeGreaterThan(1024 * KB);
    // One `f_auto:video` file: 34 to 92 KB measured (v4: 45 to 56 KB)
    expect(media(transfers)).toHaveLength(1);
    expect(bytes(media(transfers))).toBeLessThan(200 * KB);
  });

  test('[qa:VIDEO-21423/preload-metadata-budget-hls risk:medium] an HLS player with `preload: metadata` loads one segment at most', async ({ page }) => {
    const transfers = await open(page, { sourceTypes: ['hls'] }, { sourceTypes: ['hls'], preload: 'auto' });
    await expect.poll(() => media(transfers, CONTROL).length, { timeout: 20_000 }).toBeGreaterThanOrEqual(4);
    // The init file and the first segment of one level (v4: 5 segments, about 470 KB)
    expect(media(transfers).length).toBeLessThanOrEqual(2);
  });

  test('[qa:VIDEO-21423/lazy-player-no-media risk:medium] a lazy player loads no video data before the click', async ({ page }) => {
    const transfers = await open(page, { lazy: true }, {});
    await controlLoaded(page);
    expect(media(transfers)).toEqual([]);
  });

  test('[qa:VIDEO-21423/lazy-player-on-scroll-no-media risk:high] a lazy player with `preload: none` that opens in view loads no video data until play', async ({ page }) => {
    // The control comes once the tested player is ready
    const transfers = await open(page, { lazy: { loadOnScroll: true }, preload: 'none' }, {}, "await new Promise((resolve) => player.one('ready', resolve));");
    await controlLoaded(page);
    expect(media(transfers)).toEqual([]);
    expect(await readyState(page, 1)).toBe(HAVE_NOTHING);
    await expectPlaysOnPlay(page);
  });

  test('[qa:VIDEO-21423/scheduled-player-no-media risk:high] a scheduled player loads no video data outside its slot, nor after `loadPlayer()` with `preload: none`', async ({ page }) => {
    // Wednesday noon, outside the Monday window
    await page.clock.install({ time: new Date('2026-12-16T12:00:00Z') });
    const schedule = { weekly: [{ day: 'Monday', start: '00:00', duration: 1 }] };
    const waiting = await open(page, { schedule }, {});
    await controlLoaded(page);
    expect(media(waiting)).toEqual([]);

    await page.unrouteAll();
    const loaded = await open(page, { schedule, preload: 'none' }, {}, 'await player.loadPlayer();');
    await controlLoaded(page);
    expect(media(loaded)).toEqual([]);
    expect(await readyState(page, 1)).toBe(HAVE_NOTHING);
    await expectPlaysOnPlay(page);
  });

  test('[qa:VIDEO-21423/no-sprite-image-before-use risk:high] the seek thumbnail image loads on the first use of the time slider, not before play nor on play', async ({ page }) => {
    const transfers = await open(page, { sourceTypes: ['mp4'], controls: true }, {});
    const sprite = (): Transfer[] => transfers.filter(({ url }) => url.includes(TESTED) && /\/fl_sprite\/[^?]+\.jpg/.test(url));
    await expect.poll(() => transfers.some(({ url }) => url.includes(TESTED) && /\/fl_sprite\/[^?]+\.vtt/.test(url))).toBe(true);
    await controlLoaded(page);
    expect(sprite()).toEqual([]);

    // The control bar shows from the first play; playing alone loads no image either
    await page.evaluate(() => (window as unknown as { player: { play(): Promise<void> } }).player.play());
    await expect.poll(() => readyState(page, 1)).toBeGreaterThanOrEqual(HAVE_FUTURE_DATA);
    expect(sprite()).toEqual([]);

    // The pointer over the player shows the controls, then over the time slider: its preview reads the thumbnails.
    // The tested player is the first in the page.
    const center = async (selector: string): Promise<void> => {
      const box = await page.locator(selector).first().boundingBox();
      if (box) await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 4 });
    };
    await center('video');
    await expect(page.locator('media-time-slider').first()).toBeVisible();
    await expect.poll(async () => {
      await center('media-time-slider');
      return sprite().length;
    }).toBe(1);
  });
});
