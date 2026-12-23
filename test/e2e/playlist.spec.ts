import { assets } from './assets.ts';
import { expect, test } from './fixtures/example-page.ts';
import { expectPlays } from './fixtures/media.ts';
import { callPlayer, playerRegion, playerVideo } from './fixtures/player.ts';

const isTagList = (url: URL): boolean => url.pathname.endsWith(`/video/list/${assets.videoRaceTag.tag}.json`);

// S12 (US6-1): a move made before the list is in applies once it loads.
test('playlist: playNext() before the tag list loads applies once it loads', async ({ examplePage, page }) => {
  let release = (): void => {};
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  // The list is live: its second item, in list order
  let second = '';
  await page.route(isTagList, async (route) => {
    await released;
    const response = await route.fetch();
    const { resources } = (await response.json()) as { resources: Array<{ public_id: string }> };
    second = resources[1]?.public_id ?? '';
    await route.fulfill({ response });
  });
  await examplePage.open('playlist');
  await callPlayer(page, 2, 'playNext');
  release();
  await expect.poll(() => second, { timeout: 15_000 }).not.toBe('');
  await expect.poll(() => callPlayer(page, 2, 'currentPublicId'), { timeout: 15_000 }).toBe(second);
});

// S12 (US6-2): the "Next up" card 5 s before the end, then the next video plays.
test('playlist: the upcoming card shows before the end, and the next video plays @smoke [qa:VIDEO-21423/playlist-upcoming-then-next risk:medium]', async ({ examplePage, page }) => {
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

// The page's own styles must not beat the widget's: with the custom element, the vertical list was 0 px tall.
for (const delivery of ['cdn', 'npm', 'element'] as const) {
  test(`playlist widget: the vertical and the horizontal tiles show with ${delivery} delivery [qa:VIDEO-21618/playlist-widget-visible-${delivery} risk:medium]`, async ({ examplePage, page }) => {
    await examplePage.open('playlist-widget', delivery);
    const box = async (n: number, part: string) => page.locator(`#players > section:nth-of-type(${n}) ${part}`).first().boundingBox();
    await expect.poll(async () => (await box(1, '.cld-plw-panel'))?.height ?? 0, { timeout: 15_000 }).toBeGreaterThan(100);
    await expect.poll(async () => (await box(2, '.cld-plw-panel'))?.height ?? 0, { timeout: 15_000 }).toBeGreaterThan(50);
    // Beside the player, not under it
    const [player, list] = [await box(1, 'cld-videojs-player'), await box(1, '.cld-plw-panel')];
    expect(list?.x).toBeGreaterThanOrEqual((player?.x ?? 0) + (player?.width ?? Infinity) - 1);
  });
}
