import { expect, type Locator } from '@playwright/test';

const HAVE_FUTURE_DATA = 3;

/**
 * Passes when `video` plays: its time moves on by more than 1 s while it is not paused. A live stream
 * starts far from 0, and a new source starts again at 0, so the time is measured from the first sample
 * of the current playback. Every "media plays" check uses this one helper, so a browser that cannot
 * play the test media changes in one place (log.md §9, the WebKit question).
 */
export async function expectPlays(video: Locator): Promise<void> {
  let start: number | undefined;
  await expect
    .poll(
      async () => {
        const media = await video.evaluate(({ currentTime, paused, readyState }: HTMLVideoElement) => ({ currentTime, paused, readyState }));
        if (media.paused || media.readyState < HAVE_FUTURE_DATA) start = undefined;
        else if (start === undefined || media.currentTime < start) start = media.currentTime;
        return start === undefined ? 0 : media.currentTime - start;
      },
      { timeout: 20_000 },
    )
    .toBeGreaterThan(1);
}
