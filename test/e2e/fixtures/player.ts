import type { Locator, Page } from '@playwright/test';

type Methods = Record<string, (...args: unknown[]) => unknown>;

/**
 * The `<video>` of player `n` on the examples page (`<video id>` or inside `<cld-video-player id>`). The
 * streaming elements keep an unused `<video part="video">` in their shadow root: not the media.
 */
export const playerVideo = (page: Page, n = 1): Locator => page.locator(`video#player-${n}, #player-${n} video:not([part="video"])`);

/** The section of player `n`: a region named by the preset title (and `n` when the preset has more players). */
export const playerRegion = (page: Page, name: string): Locator => page.getByRole('region', { name, exact: true });

/** A pattern for text that starts with `text`, for example a URL before its query parameters. */
export const startingWith = (text: string): RegExp => new RegExp(`^${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`);

/** Calls a public method of player `n` (`window.examples.players`). Returns the result when it is a plain value. */
export function callPlayer(page: Page, n: number, method: string, ...args: unknown[]): Promise<unknown> {
  return page.evaluate(
    ([index, name, values]) => {
      const result = (window.examples.players[index] as Methods)[name]?.(...values);
      // Actions return the player itself, which cannot leave the page
      return typeof result === 'object' ? undefined : result;
    },
    [n - 1, method, args] as const,
  );
}

/** Settles when player `n` is ready: its Video.js layer is up (`videojs` is set). */
export async function waitForReady(page: Page, n = 1): Promise<void> {
  await page.waitForFunction((index) => (window.examples.players[index] as { videojs?: unknown }).videojs !== undefined, n - 1);
}
