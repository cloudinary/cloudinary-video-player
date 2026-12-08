import type { BrowserContext, Page } from '@playwright/test';
import { expect, test } from './fixtures/example-page.ts';
import { expectPlays } from './fixtures/media.ts';
import { callPlayer, playerVideo, waitForReady } from './fixtures/player.ts';

const SDK = 'https://imasdk.googleapis.com/js/sdkloader/ima3.js';
const AD_EVENTS = ['adstart', 'ads-ad-started', 'adend', 'adserror', 'adtimeout'];
// IMA needs https: the examples site, served again on an https origin
const HTTPS_ORIGIN = 'https://examples.test';
// Google's sample non-linear tag: a 480×70 overlay with a 5 s minimum suggested duration
const NON_LINEAR_TAG =
  'https://pubads.g.doubleclick.net/gampad/ads?sz=480x70&iu=/124319096/external/single_ad_samples&ciu_szs=300x250&impl=s&gdfp_req=1&env=vp&output=vast&unviewed_position_start=1&cust_params=deployment%3Ddevsite%26sample_ct%3Dnonlinear&correlator=';

type Listener = { on(type: string, handler: () => void): unknown };

/** From now on, records the ad events of player 1 in order. */
async function recordAdEvents(page: Page): Promise<() => Promise<string[]>> {
  await page.evaluate((types) => {
    const events: string[] = [];
    Object.assign(window, { adEvents: events });
    for (const type of types) (window.examples.players[0] as Listener).on(type, () => events.push(type));
  }, AD_EVENTS);
  return () => page.evaluate(() => (window as unknown as { adEvents: string[] }).adEvents);
}

// S11 (US5-2): an ad blocker. The script loads empty: a blocked request would log a console error of its own.
test('ads: with the IMA SDK blocked, the content plays and no ad event fires @smoke', async ({ examplePage, page }) => {
  await page.route(SDK, (route) => route.fulfill({ contentType: 'text/javascript', body: '' }));
  await examplePage.open('ads');
  const adEvents = await recordAdEvents(page);
  await callPlayer(page, 1, 'play');
  await expectPlays(playerVideo(page));
  expect(await adEvents()).toEqual([]);
  await expect(page.locator('.cld-ads')).toBeHidden();
});

/** The `ads` preset on the https origin, ready, with its ad events recorded; then a click: the gesture IMA needs. */
async function playOnHttps(page: Page, context: BrowserContext): Promise<{ adEvents: () => Promise<string[]>; until: (types: string[], timeout: number) => Promise<void> }> {
  await context.route(`${HTTPS_ORIGIN}/**`, async (route) => {
    const { pathname, search } = new URL(route.request().url());
    // Firefox keeps the `examples.test` host header, which the preview server refuses
    const headers = { ...route.request().headers(), host: 'localhost:4173' };
    await route.fulfill({ response: await route.fetch({ url: `http://localhost:4173${pathname}${search}`, headers }) });
  });
  await page.goto(`${HTTPS_ORIGIN}/player.html?preset=ads`);
  await page.waitForFunction(() => window.examples !== undefined);
  await page.evaluate(() => window.examples.ready);
  const adEvents = await recordAdEvents(page);
  await waitForReady(page);

  const box = await playerVideo(page).boundingBox();
  if (!box) throw new Error('the player has no box');
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);

  // On a timeout, the message shows the events seen
  const until = async (types: string[], timeout: number): Promise<void> => {
    await expect.poll(adEvents, { timeout }).toEqual(expect.arrayContaining([expect.stringMatching(new RegExp(`^(${types.join('|')})$`))]));
  };
  return { adEvents, until };
}

// S11 (US5-1): Google's sample VMAP tag. It depends on Google's ad server: no ad from it skips the test.
test('ads: a pre-roll from the sample VMAP tag plays, then the content [qa:VIDEO-21423/preroll-then-content risk:high]', async ({ examplePage: _failsOnConsoleErrors, page, context }) => {
  test.setTimeout(120_000);
  const { adEvents, until } = await playOnHttps(page, context);
  const video = playerVideo(page);
  await until(['adstart', 'adserror', 'adtimeout'], 30_000);
  await until(['adend', 'adserror', 'adtimeout'], 60_000);
  const events = await adEvents();
  test.skip(events.includes('adserror') || events.includes('adtimeout'), `no ad from Google's sample tag: ${events.join(', ')}`);
  // Later breaks (the mid-roll at 15 s) may follow
  expect(events.slice(0, 3)).toEqual(['adstart', 'ads-ad-started', 'adend']);
  await expect(page.locator('.cld-ads')).toBeHidden();
  await expectPlays(video);
});

// Google's sample non-linear tag, in place of the preset's: IMA shows the ad in the player's band with no break. It
// depends on Google's ad server: no ad from it skips the test. An error after the ad started fails it (AdError 501: the
// band is too small for the ad).
test('ads: a non-linear ad plays over the content in a band clear of the control bar, then goes', async ({ examplePage: _failsOnConsoleErrors, page, context }) => {
  test.setTimeout(60_000);
  await context.route(
    (url) => url.hostname === 'pubads.g.doubleclick.net' && url.pathname === '/gampad/ads',
    async (route) => route.fulfill({ response: await route.fetch({ url: `${NON_LINEAR_TAG}${Date.now()}` }) }),
  );
  const { adEvents, until } = await playOnHttps(page, context);
  await until(['ads-ad-started', 'adserror', 'adtimeout'], 30_000);
  const events = await adEvents();
  test.skip(!events.includes('ads-ad-started'), `no ad from Google's sample tag: ${events.join(', ')}`);
  expect(events).toEqual(['ads-ad-started']);
  const band = page.locator('.cld-ads');
  await expect(band).toHaveAttribute('data-overlay', '');
  await expectPlays(playerVideo(page));

  // With the controls shown, the band sits above the control bar
  const box = await playerVideo(page).boundingBox();
  if (!box) throw new Error('the player has no box');
  await page.mouse.move(box.x + box.width / 2, box.y + 20);
  await expect
    .poll(() =>
      page.evaluate(() => {
        const ad = document.querySelector('.cld-ads')?.getBoundingClientRect();
        const bar = document.querySelector('.video-controls-bottom')?.getBoundingClientRect();
        return ad && bar && ad.bottom <= bar.top;
      }),
    )
    .toBe(true);

  // After the ad's 5 s
  await expect(band).toBeHidden({ timeout: 15_000 });
  expect(await adEvents()).toEqual(['ads-ad-started']);
});
