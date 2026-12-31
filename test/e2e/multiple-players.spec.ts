import type { Page } from '@playwright/test';
import { assets } from './assets.ts';
import { expect, test } from './fixtures/example-page.ts';
import { expectPlays } from './fixtures/media.ts';
import { callPlayer, playerRegion, playerVideo, waitForReady } from './fixtures/player.ts';

const PLAYERS = [1, 2, 3] as const;

/** The same call on every player, in order. */
const callEach = (page: Page, method: string): Promise<unknown[]> => Promise.all(PLAYERS.map((n) => callPlayer(page, n, method)));

// S16 (US1-6): three players with different options on one page; no option, state or action crosses over.
test('multiple-players: each player keeps its own options, state and actions', async ({ examplePage, page }) => {
  await examplePage.open('multiple-players');
  for (const n of PLAYERS) await waitForReady(page, n);

  // Options: loop (1), a source transformation (2), jump buttons and a poster transformation (3)
  expect(await callEach(page, 'currentPublicId')).toEqual([assets.seaTurtle.publicId, assets.dog.publicId, assets.snowHorses.publicId]);
  expect(await callEach(page, 'isLooping')).toEqual([true, false, false]);
  const sources = (await callEach(page, 'currentSourceUrl')).map(String);
  expect(sources.map((url) => url.includes('e_sepia'))).toEqual([false, true, false]);
  // The poster transformation is in the `tx` query parameter of the saved poster URL
  const posters = (await callEach(page, 'currentPoster')).map((url) => decodeURIComponent(String(url)));
  expect(posters.map((url) => url.includes('e_blur'))).toEqual([false, false, true]);
  expect(posters[0]).not.toContain('e_sepia');
  // Counted in the DOM: by role the jump buttons need the skin (see adaptive-streaming.spec.ts)
  for (const [n, count] of [[1, 0], [2, 0], [3, 2]] as const) {
    await expect(playerRegion(page, `Multiple players ${n}`).locator('media-seek-button')).toHaveCount(count);
  }

  // Actions: play and unmute reach one player only
  await callPlayer(page, 1, 'play');
  await expectPlays(playerVideo(page, 1));
  for (const n of [2, 3]) {
    await expect(playerVideo(page, n)).toHaveJSProperty('paused', true);
    await expect(playerVideo(page, n)).toHaveJSProperty('currentTime', 0);
  }
  await callPlayer(page, 2, 'unmute');
  expect(await callEach(page, 'isMuted')).toEqual([true, false, true]);

  // Dispose removes one player; the others go on
  await callPlayer(page, 2, 'dispose');
  await expectPlays(playerVideo(page, 1));
  await expect(playerVideo(page, 3)).toHaveJSProperty('paused', true);
  expect(await examplePage.axe()).toEqual([]);
});
