import { expect, type Locator } from '@playwright/test';

/**
 * Passes when `video` plays: its time goes past 1 s. Every "media plays" check uses this one helper,
 * so a browser that cannot play the test media changes in one place (log.md §9, the WebKit question).
 */
export async function expectPlays(video: Locator): Promise<void> {
  await expect.poll(() => video.evaluate((media: HTMLVideoElement) => media.currentTime), { timeout: 20_000 }).toBeGreaterThan(1);
}
