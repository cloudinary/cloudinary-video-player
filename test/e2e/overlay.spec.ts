import { expect, test } from './fixtures/example-page.ts';
import { callPlayer, playerVideo } from './fixtures/player.ts';

// S13 (US7-3): `addOverlay({ trigger: { at: 3 } })` shows at 3 s, closes with `Escape`, and goes with its source.
test('overlay: a band shows at 3 s, closes with Escape, and goes with the source @smoke', async ({ examplePage, page }) => {
  await examplePage.open('overlay');
  const video = playerVideo(page);
  const band = page.getByRole('dialog', { name: 'Sea turtles' });
  await expect(page.locator('.cld-overlay')).toHaveCount(2);
  await expect(band).toBeHidden();

  await callPlayer(page, 1, 'play');
  await expect(band).toBeVisible({ timeout: 10_000 });
  expect(await video.evaluate((media: HTMLVideoElement) => media.currentTime)).toBeGreaterThanOrEqual(3);
  expect(await examplePage.axe()).toEqual([]);

  await band.getByRole('button', { name: 'Close' }).focus();
  await page.keyboard.press('Escape');
  await expect(band).toBeHidden();

  await callPlayer(page, 1, 'source', 'dog');
  await expect(page.locator('.cld-overlay')).toHaveCount(0);
});
