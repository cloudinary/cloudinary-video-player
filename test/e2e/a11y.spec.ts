import { expect, test } from './fixtures/example-page.ts';
import { expectPlays } from './fixtures/media.ts';
import { callPlayer, playerVideo } from './fixtures/player.ts';

// SC-009 on the default skin. The seek thumb once failed `target-size` only at some positions, so axe runs at several.
test('a11y: the default skin has no axe violations at the start, middle and end of the video @smoke', async ({ examplePage, page }) => {
  await examplePage.open('minimal-v4');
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
