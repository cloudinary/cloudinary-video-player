import { assets } from './assets.ts';
import { expect, test } from './fixtures/example-page.ts';
import { expectPlays } from './fixtures/media.ts';
import { callPlayer, playerVideo } from './fixtures/player.ts';

const CLOUDINARY = /^https:\/\/res\.cloudinary\.com\//;

// S3 (US1-4): the preset calls `source()` and `play()` in the same task as `videoPlayer()`.
test('api: source() and play() called with videoPlayer() take effect once the player is ready', async ({ examplePage, page }) => {
  await examplePage.open('api');
  // No call from the test: the queued calls start playback
  await expectPlays(playerVideo(page));
  expect(await callPlayer(page, 1, 'currentPublicId')).toBe(assets.seaTurtle.publicId);
  expect(await callPlayer(page, 1, 'currentSourceUrl')).toContain(`/demo/video/upload/`);
  expect(await examplePage.axe()).toEqual([]);
});

// S4 (US2-2): source options belong to one source; the next source starts from the player options.
test('api: a source carries no part of the previous source’s transformation, cloud or query parameters', async ({ examplePage, page }) => {
  await examplePage.open('api');
  await expectPlays(playerVideo(page));

  const { cloudName, publicId } = assets.prodSeaTurtle;
  await callPlayer(page, 1, 'source', publicId, { cloudinaryConfig: { cloudName }, transformation: { effect: 'sepia' }, queryParams: { e2e: 'previous' } });
  await expect.poll(() => callPlayer(page, 1, 'currentSourceUrl')).toContain(publicId);
  const previous = String(await callPlayer(page, 1, 'currentSourceUrl'));
  // The parts that must not leak are really in the first source
  expect(previous).toContain(`/${cloudName}/`);
  expect(previous).toContain('e_sepia');
  expect(previous).toContain('e2e=previous');

  const sent = examplePage.requests.length;
  await callPlayer(page, 1, 'source', assets.dog.publicId);
  await expect.poll(() => callPlayer(page, 1, 'currentSourceUrl')).toContain(assets.dog.publicId);
  // A new source loads paused
  await callPlayer(page, 1, 'play');
  await expectPlays(playerVideo(page));
  const urls = [
    String(await callPlayer(page, 1, 'currentSourceUrl')),
    String(await callPlayer(page, 1, 'currentPoster')),
    ...examplePage.requests.slice(sent).filter((url) => CLOUDINARY.test(url)),
  ];
  expect(urls.filter((url) => url.includes(assets.dog.publicId)).length).toBeGreaterThan(1);
  expect(urls.filter((url) => new RegExp(`/${cloudName}/|e_sepia|e2e=`).test(url))).toEqual([]);
  expect(await examplePage.axe()).toEqual([]);
});
