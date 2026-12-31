import { assets } from './assets.ts';
import { expect, test } from './fixtures/example-page.ts';
import { callPlayer, playerVideo, startingWith, waitForReady } from './fixtures/player.ts';

// S5 (US2-6, SC-012): the saved configuration is held back, as on a slow network.
test('poster: the saved poster is painted first and does not change when the configuration arrives', async ({ examplePage, page }) => {
  let release = (): void => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route('**/_applet_/video_service/video_player_config/**', async (route) => {
    await held;
    await route.continue();
  });

  // `ready` waits for player(), which waits for the configuration: do not await it yet
  const opened = examplePage.open('poster');
  const saved = startingWith(`${assets.seaTurtle.savedPoster}?`);
  await expect(playerVideo(page)).toHaveAttribute('poster', saved);
  const first = await playerVideo(page).getAttribute('poster');
  release();
  await opened;
  await waitForReady(page);

  // The player shows the same poster, and no other poster URL was ever requested
  await expect(playerVideo(page)).toHaveAttribute('poster', first ?? '');
  expect(await callPlayer(page, 1, 'currentPoster')).toBe(first);
  expect(new Set(examplePage.requests.filter((url) => url.includes('/video_service/elements/')))).toEqual(new Set([first]));
  expect(await examplePage.axe()).toEqual([]);
});
