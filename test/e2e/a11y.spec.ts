import type { Locator, Page } from '@playwright/test';
import { expect, test } from './fixtures/example-page.ts';
import { FAKE_IMA, IMA_SDK } from './fixtures/fake-ima.ts';
import { expectPlays } from './fixtures/media.ts';
import { callPlayer, playerVideo } from './fixtures/player.ts';

const SKINS = [
  { name: 'default (dark)', preset: 'minimal-v4', tag: ' @smoke' },
  { name: 'light', preset: 'light-skin', tag: '' },
];

// SC-009 on both skins (`@smoke` on the default). The seek thumb once failed `target-size` only at some positions,
// so axe runs at several.
for (const { name, preset, tag } of SKINS) {
  test(`a11y: the ${name} skin has no axe violations at the start, middle and end of the video${tag}`, async ({ examplePage, page }) => {
    await examplePage.open(preset);
    await callPlayer(page, 1, 'mute');
    await callPlayer(page, 1, 'play');
    const video = playerVideo(page);
    await expectPlays(video);
    await callPlayer(page, 1, 'pause');
    for (const at of [0, 0.01, 0.5, 0.99]) {
      await video.evaluate(async (media: HTMLVideoElement, fraction) => {
        const seeked = new Promise((resolve) => media.addEventListener('seeked', resolve, { once: true }));
        media.currentTime = media.duration * fraction;
        await seeked;
      }, at);
      // The control bar shows while the pointer is over the player
      await page.locator('.media-container').first().hover();
      expect(await examplePage.axe(), `at ${at * 100}%`).toEqual([]);
    }
  });
}

/** Presses Tab from the start of the page until `part` has the focus. False when it never gets it. */
async function tabTo(page: Page, part: Locator): Promise<boolean> {
  for (let presses = 0; presses < 60; presses++) {
    await page.keyboard.press('Tab');
    if (await part.evaluate((element) => element === document.activeElement)) return true;
  }
  return false;
}

// SC-009 on the feature presets: axe once each feature's control is in the player, then the control is reached with
// Tab and shows its focus ring. As v4, the control bar is out of the tab order until the first play, so the player
// plays once first. Not `error-message`: the browser logs the 404 of its missing asset as console errors,
// which fail the fixture. `ads` has its own case below: its bar shows only during a break.
const FEATURES = [
  { preset: 'captions', part: '.media-captions-button' },
  { preset: 'chapters', part: '.media-chapters-button' },
  { preset: 'playlist', part: '.cld-playlist-next' },
  { preset: 'playlist-widget', part: '.cld-plw-panel-item' },
  { preset: 'source-switcher', part: '.cld-source-switcher-button' },
  { preset: 'download', part: '.cld-download-button' },
  { preset: 'logo', part: '.cld-logo' },
];

for (const { preset, part } of FEATURES) {
  test(`a11y: the ${preset} preset has no axe violations, and Tab reaches its control with a focus ring`, async ({ examplePage, page }) => {
    await examplePage.open(preset);
    const control = page.locator(part).first();
    await expect(control).toBeAttached({ timeout: 15_000 });
    await page.locator('.media-container').first().hover();
    expect(await examplePage.axe()).toEqual([]);

    await callPlayer(page, 1, 'play');
    await expect.poll(() => playerVideo(page).evaluate((media: HTMLVideoElement) => media.currentTime), { timeout: 20_000 }).toBeGreaterThan(0);
    await callPlayer(page, 1, 'pause');
    await page.mouse.move(0, 0);
    expect(await tabTo(page, control)).toBe(true);
    await expect(control).toBeVisible();
    await expect(control).toHaveCSS('outline-style', 'solid');
  });
}

// F1: Firefox gave the <video> a Tab stop of its own, with no focus ring, on these pages. Every stop in the player is
// a control with a ring.
for (const preset of ['captions', 'chapters', 'seek-thumbnails', 'ai-highlights-graph']) {
  // [qa:v5-qa-blitz/no-video-tab-stop risk:high]
  test(`a11y: on the ${preset} preset, every Tab stop in the player is a control with a focus ring`, async ({ examplePage, page }) => {
    await examplePage.open(preset);
    await callPlayer(page, 1, 'play');
    await expect.poll(() => playerVideo(page).evaluate((media: HTMLVideoElement) => media.currentTime), { timeout: 20_000 }).toBeGreaterThan(0);
    await callPlayer(page, 1, 'pause');
    await page.mouse.move(0, 0);
    expect(await tabTo(page, page.locator('.media-container').first())).toBe(true);
    const stops: string[] = [];
    for (;;) {
      const stop = await page.evaluate(() => {
        const focused = document.activeElement as HTMLElement;
        if (!focused.closest('.cld-video-player')) return null;
        const ring = getComputedStyle(focused).outlineStyle;
        return `${focused.localName}.${[...focused.classList].join('.')} ${ring}`;
      });
      if (!stop || stops.includes(stop)) break;
      stops.push(stop);
      await page.keyboard.press('Tab');
    }
    expect(stops.length).toBeGreaterThan(3);
    for (const stop of stops) expect(stop).toMatch(/ solid$/);
    expect(stops.filter((stop) => stop.startsWith('video'))).toEqual([]);
  });
}

// The recommendations end screen shows at the end of the video. Its ring is on the item (the title button's `::after`).
test('a11y: the recommendations end screen has no axe violations, and Tab reaches its items with a focus ring', async ({ examplePage, page }) => {
  await examplePage.open('recommendations');
  await callPlayer(page, 1, 'mute');
  await callPlayer(page, 1, 'play');
  const video = playerVideo(page);
  await expectPlays(video);
  await video.evaluate((media: HTMLVideoElement) => {
    media.currentTime = media.duration - 0.5;
  });
  const item = page.locator('.cld-recommendation-title').first();
  await expect(item).toBeVisible({ timeout: 20_000 });
  expect(await examplePage.axe()).toEqual([]);

  await page.mouse.move(0, 0);
  expect(await tabTo(page, item)).toBe(true);
  expect(await item.evaluate((element) => getComputedStyle(element, '::after').outlineStyle)).toBe('solid');
});

// The floating player's close button shows only while the player floats: played, and out of view (the preset's player
// is under the first screen). It goes back to its place with the focus.
test('a11y: the floating player has no axe violations, and Tab reaches its close button with a focus ring', async ({ examplePage, page }) => {
  await examplePage.open('floating-player');
  await callPlayer(page, 1, 'mute');
  await callPlayer(page, 1, 'play');
  await expectPlays(playerVideo(page));
  const close = page.locator('.cld-floating-close').first();
  await expect(close).toBeVisible();
  expect(await examplePage.axe()).toEqual([]);

  expect(await tabTo(page, close)).toBe(true);
  await expect(close).toHaveCSS('outline-style', 'solid');
  await page.keyboard.press('Enter');
  await expect(page.locator('.cld-video-player').first()).not.toHaveClass(/cld-floating/);
  await expect(page.locator('.media-container').first()).toBeFocused();
});

// The ad bar during a break, with a fake IMA SDK: a real ad depends on Google's ad server, and axe would check Google's
// markup. The real sample tag runs in ads.spec.ts.
test('a11y: during an ad break, the player has no axe violations, and Tab reaches only the ad bar, with a focus ring', async ({ examplePage, page }) => {
  await page.route(IMA_SDK, (route) => route.fulfill({ contentType: 'text/javascript', body: FAKE_IMA }));
  await examplePage.open('ads');
  await callPlayer(page, 1, 'play');
  const pause = page.locator('.cld-ads-pause').first();
  await expect(pause).toBeVisible({ timeout: 15_000 });
  expect(await examplePage.axe()).toEqual([]);

  expect(await tabTo(page, pause)).toBe(true);
  await expect(pause).toHaveCSS('outline-style', 'solid');
  await page.keyboard.press('Tab');
  await expect(page.locator('.cld-ads-mute').first()).toBeFocused();
  // The next stop is out of the player: the parts under the ad are inert
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => document.activeElement?.closest('.cld-video-player') === null)).toBe(true);
});

// The skin's high-contrast tokens win over the v4 colors: an opaque bar, and a fill in the text color.
test('a11y: with prefers-contrast: more, the light skin has an opaque bar and a black fill', async ({ examplePage, page }) => {
  await page.emulateMedia({ contrast: 'more' });
  await examplePage.open('light-skin');
  await expect(page.locator('.video-controls-bottom').first()).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await expect(page.locator('.media-time-slider-fill').first()).toHaveCSS('background-color', 'rgb(0, 0, 0)');
});
