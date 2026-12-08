import { expect, test } from './fixtures/example-page.ts';
import { playerRegion, playerVideo } from './fixtures/player.ts';

const isTranscript = (url: URL): boolean => url.pathname.endsWith('.transcript');

/** Waits for the metadata of `video`, then moves it to `time`. */
async function seekTo(video: ReturnType<typeof playerVideo>, time: number): Promise<void> {
  await expect.poll(() => video.evaluate((media: HTMLVideoElement) => media.readyState), { timeout: 20_000 }).toBeGreaterThan(0);
  await video.evaluate(async (media: HTMLVideoElement, to) => {
    const seeked = new Promise((resolve) => media.addEventListener('seeked', resolve, { once: true }));
    media.currentTime = to;
    await seeked;
  }, time);
}

// S9 (US4-1) and SC-009: a VTT track (the default) and an SRT track; the menu works from the keyboard.
test('captions: the default VTT cue shows, the menu lists every track, and the keyboard picks the SRT track @smoke [qa:VIDEO-21423/captions-listed-and-shown risk:high]', async ({ examplePage, page }) => {
  await examplePage.open('captions');
  const region = playerRegion(page, 'Captions and subtitles 1');
  // Both first cues hold at 1 s
  await seekTo(playerVideo(page), 1);
  const cue = region.locator('.cld-captions-text');
  await expect(cue).toHaveText('Today is gonna be a little something more');

  await region.getByRole('button', { name: 'Captions' }).press('Enter');
  const items = region.getByRole('menuitemradio');
  await expect(items).toHaveText(['Off', 'English', 'SRT sample']);
  const srt = items.filter({ hasText: 'SRT sample' });
  for (let presses = 0; presses < 3 && !(await srt.evaluate((item) => item.contains(document.activeElement))); presses++) {
    await page.keyboard.press('ArrowDown');
  }
  await expect(srt).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(cue).toHaveText('The peach open movie project presents');
});

// S9 (US4-2): the transcript service answers 202 while it generates; the player asks again and shows it.
test('captions: a transcript that is still generating shows once it is ready', async ({ examplePage, page }) => {
  let requests = 0;
  await page.route(isTranscript, async (route) => {
    requests++;
    if (requests === 1) await route.fulfill({ status: 202, headers: { 'access-control-allow-origin': '*' }, body: '' });
    else await route.continue();
  });
  await examplePage.open('captions');
  // The first word is at 12.7 s
  await seekTo(playerVideo(page, 2), 13);
  await expect(playerRegion(page, 'Captions and subtitles 2').locator('.cld-captions-text')).toContainText('Imagine', { timeout: 15_000 });
  expect(requests).toBe(2);
});
