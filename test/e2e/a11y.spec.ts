import { expect, test } from './fixtures/example-page.ts';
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

// SC-009 on the feature presets: axe once each feature's control or part is in the player. Not `error-message`: the
// browser logs the 404 of its missing asset as console errors, which fail the fixture.
const FEATURES = [
  { preset: 'captions', part: '.media-captions-button' },
  { preset: 'chapters', part: '.media-chapters-button' },
  { preset: 'playlist', part: '.cld-playlist-next' },
  { preset: 'source-switcher', part: '.cld-source-switcher-button' },
  { preset: 'download', part: '.cld-download-button' },
  { preset: 'logo', part: '.cld-logo' },
  { preset: 'ads', part: '.cld-ads' },
];

for (const { preset, part } of FEATURES) {
  test(`a11y: the ${preset} preset has no axe violations`, async ({ examplePage, page }) => {
    await examplePage.open(preset);
    await expect(page.locator(part).first()).toBeAttached({ timeout: 15_000 });
    await page.locator('.media-container').first().hover();
    expect(await examplePage.axe()).toEqual([]);
  });
}

// The skin's high-contrast tokens win over the v4 colors: an opaque bar, and a fill in the text color.
test('a11y: with prefers-contrast: more, the light skin has an opaque bar and a black fill', async ({ examplePage, page }) => {
  await page.emulateMedia({ contrast: 'more' });
  await examplePage.open('light-skin');
  await expect(page.locator('.video-controls-bottom').first()).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await expect(page.locator('.media-time-slider-fill').first()).toHaveCSS('background-color', 'rgb(0, 0, 0)');
});
