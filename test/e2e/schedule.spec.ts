import type { Page } from '@playwright/test';
import { assets } from './assets.ts';
import { expect, test } from './fixtures/example-page.ts';
import { expectPlays } from './fixtures/media.ts';
import { callPlayer, playerVideo, startingWith, waitForReady } from './fixtures/player.ts';

// The preset opens its window at the next whole minute at least 30 s away, in local time (loading.ts)
const NOW = new Date('2026-11-30T10:00:25Z'); // a Monday
const OPENS = new Date('2026-11-30T10:01:00Z');

test.use({ timezoneId: 'UTC' });

/** Still waiting for the schedule: the poster only, and the player files were never asked for. */
async function expectWaiting(page: Page, requests: string[]): Promise<void> {
  await expect(playerVideo(page)).toHaveAttribute('poster', startingWith(`${assets.seaTurtle.savedPoster}?`));
  expect(requests.filter((url) => url.endsWith('/esm/player.js'))).toEqual([]);
  expect(await page.evaluate(() => (window.examples.players[0] as { videojs?: unknown }).videojs === undefined)).toBe(true);
}

// S15 (US4-2): the poster until the weekly window opens, then the player, without a reload.
test('schedule: the poster shows until the window opens, then the player loads and plays', async ({ examplePage, page }) => {
  await page.clock.install({ time: NOW });
  await examplePage.open('schedule');
  const { schedule } = await page.evaluate(() => (window.examples.players[0] as { options: { schedule: unknown } }).options);
  expect(schedule).toEqual({ weekly: [{ day: 'Monday', start: '10:01', duration: 1 }] });
  await expectWaiting(page, examplePage.requests);

  // A second before the window: still the poster (no timers run while the clock is paused)
  await page.clock.pauseAt(OPENS.getTime() - 1000);
  await expectWaiting(page, examplePage.requests);

  // The window opens: the player loads with the clock running again
  await page.clock.fastForward(1000);
  await page.clock.resume();
  await waitForReady(page);
  await callPlayer(page, 1, 'play');
  await expectPlays(playerVideo(page));
  expect(await examplePage.axe()).toEqual([]);
});
