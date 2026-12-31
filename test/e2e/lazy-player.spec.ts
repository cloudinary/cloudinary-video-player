import { readFileSync } from 'node:fs';
import { dirname, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assets } from './assets.ts';
import { expect, test } from './fixtures/example-page.ts';
import { expectPlays } from './fixtures/media.ts';
import { playerRegion, playerVideo, startingWith } from './fixtures/player.ts';

const dist = fileURLToPath(new URL('../../dist/', import.meta.url));

/** `esm/options.js`, `esm/poster.js` and every module they import statically, as paths of the built `dist/` (which the examples site serves at `/`). */
function beforeClickModules(): Set<string> {
  const found = new Set<string>();
  const visit = (path: string): void => {
    if (found.has(path)) return;
    found.add(path);
    for (const [, specifier] of readFileSync(dist + path, 'utf8').matchAll(/(?:from|import)\s*["'](\.{1,2}\/[^"']+)["']/g)) {
      visit(posix.join(dirname(path), specifier as string));
    }
  };
  visit('esm/options.js');
  visit('esm/poster.js');
  return found;
}

// S14 (US4-1, SC-005): before a click, the lazy player loads the loader, its CSS, the options and poster modules and the poster only.
test('lazy-player: only the poster loads before the click, and the player loads and plays after it', async ({ examplePage, page }) => {
  await examplePage.open('lazy-player');
  const region = playerRegion(page, 'Lazy player');
  const play = region.getByRole('button', { name: 'Play video' });
  await expect(play).toBeVisible();
  await expect(playerVideo(page)).toHaveAttribute('poster', startingWith(`${assets.seaTurtle.savedPoster}?`));
  await expect.poll(() => examplePage.requests.some((url) => url.startsWith(assets.seaTurtle.savedPoster))).toBe(true);

  const origin = new URL(page.url()).origin;
  const allowed = new Set(['/player.min.js', '/player.min.css', ...[...beforeClickModules()].map((path) => `/${path}`)]);
  const before = [...examplePage.requests];
  const files = before.filter((url) => url.startsWith(origin)).map((url) => new URL(url).pathname);
  // The examples page itself (player.html and its bundle), then the player files
  const playerFiles = files.filter((path) => path !== '/player.html' && !path.startsWith('/assets/'));
  expect(playerFiles.filter((path) => !allowed.has(path))).toEqual([]);
  expect(playerFiles).not.toContain('/esm/player.js');
  // From Cloudinary, the saved poster and the image it redirects to only: no manifest, video or configuration
  const cloudinary = before.filter((url) => url.startsWith('https://res.cloudinary.com/'));
  expect(before.filter((url) => !url.startsWith(origin) && !cloudinary.includes(url))).toEqual([]);
  expect(cloudinary.filter((url) => !url.startsWith(assets.seaTurtle.savedPoster) && !/\/video\/upload\/[^?]+\.(jpg|png|webp|avif)(\?|$)/.test(url))).toEqual([]);
  expect(await examplePage.axe()).toEqual([]);

  await play.click();
  await expectPlays(playerVideo(page));
  expect(examplePage.requests.map((url) => (url.startsWith(origin) ? new URL(url).pathname : url))).toContain('/esm/player.js');
});
