import { expect, test } from './fixtures/example-page.ts';
import { expectPlays } from './fixtures/media.ts';
import { callPlayer, playerRegion, playerVideo } from './fixtures/player.ts';

// The `video_race` tag list of `demo`, in list order: 1cover_races, dirt_bike, surf_competition, finish_line
const isTagList = (url: URL): boolean => url.pathname.endsWith('/video/list/video_race.json');

// S12 (US6-1): a move made before the list is in applies once it loads.
test('playlist: playNext() before the tag list loads applies once it loads', async ({ examplePage, page }) => {
  let release = (): void => {};
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(isTagList, async (route) => {
    await released;
    await route.continue();
  });
  await examplePage.open('playlist');
  await callPlayer(page, 2, 'playNext');
  release();
  await expect.poll(() => callPlayer(page, 2, 'currentPublicId'), { timeout: 15_000 }).toBe('dirt_bike');
});

// S12 (US6-2): the "Next up" card 5 s before the end, then the next video plays.
test('playlist: the upcoming card shows before the end, and the next video plays @smoke', async ({ examplePage, page }) => {
  await examplePage.open('playlist');
  const video = playerVideo(page);
  const card = playerRegion(page, 'Playlist 1').locator('.cld-overlay[data-placement="corner"]');
  await callPlayer(page, 1, 'play');
  await expectPlays(video);
  await expect(card).toBeHidden();

  await video.evaluate((media: HTMLVideoElement) => {
    media.currentTime = media.duration - 6;
  });
  await expect(card).toBeVisible({ timeout: 10_000 });
  await expect(card).toContainText('Next up');
  await expect(card).toContainText('dog');

  await expect.poll(() => callPlayer(page, 1, 'currentPublicId'), { timeout: 15_000 }).toBe('dog');
  await expectPlays(video);
});
