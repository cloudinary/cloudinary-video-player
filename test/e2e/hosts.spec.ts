import { expect, test } from './fixtures/example-page.ts';
import { expectPlays } from './fixtures/media.ts';
import { callPlayer, playerVideo } from './fixtures/player.ts';

// S20 (SC-013): with default options the player talks only to the page host and Cloudinary (media, analytics)
const ALLOWED = /^(localhost:4173|[a-z0-9-]+\.cloudinary\.com)$/;

test('[qa:VIDEO-21579/default-hosts-only risk:high] default options request only the page host and Cloudinary hosts', async ({ examplePage, page }) => {
  await examplePage.open('minimal-v4');
  await callPlayer(page, 1, 'mute');
  await callPlayer(page, 1, 'play');
  await expectPlays(playerVideo(page));
  const hosts = new Set(examplePage.requests.filter((url) => /^https?:/.test(url)).map((url) => new URL(url).host));
  expect([...hosts].filter((host) => !ALLOWED.test(host))).toEqual([]);
});
