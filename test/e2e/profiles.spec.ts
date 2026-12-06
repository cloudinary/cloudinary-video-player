import { assets } from './assets.ts';
import { expect, test } from './fixtures/example-page.ts';
import { expectPlays } from './fixtures/media.ts';
import { callPlayer, playerRegion, playerVideo, waitForReady } from './fixtures/player.ts';

// S8 (US2-3): `await player(id, { profile })` settles only after the profile arrives, with its options applied.
test('profiles: player() waits for the profile and applies its options', async ({ examplePage, page }) => {
  let release = (): void => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route('**/_applet_/video_service/video_player_profiles/**', async (route) => {
    await held;
    await route.continue();
  });
  const requested = page.waitForRequest((request) => request.url().startsWith(assets.prodSeaTurtle.profileUrl));

  // `ready` waits for player(), which waits for the profile: do not await it yet
  const opened = examplePage.open('profiles');
  await requested;
  await page.waitForFunction(() => window.examples !== undefined);
  // A microtask after a `then` on `ready`: still false while player() has not settled
  const settled = (): Promise<boolean> =>
    page.evaluate(() => {
      let done = false;
      void window.examples.ready.then(() => (done = true));
      return Promise.resolve().then(() => done);
    });
  expect(await settled()).toBe(false);
  release();
  await opened;
  expect(await settled()).toBe(true);
  await waitForReady(page);

  const options = await page.evaluate(() => {
    const { showJumpControls, colors, transformation } = (window.examples.players[0] as { options: Record<string, unknown> }).options;
    return { showJumpControls, colors, transformation };
  });
  expect(options).toEqual({
    showJumpControls: true,
    colors: { accent: '#FFC661', base: '#FF6B35', text: '#FFFFFF' },
    transformation: [{ effect: 'reverse' }],
  });

  await callPlayer(page, 1, 'play');
  await expectPlays(playerVideo(page));
  expect(await callPlayer(page, 1, 'currentSourceUrl')).toContain('e_reverse');
  // The jump buttons of `showJumpControls`, counted in the DOM: by role they need the skin (see adaptive-streaming.spec.ts)
  await expect(playerRegion(page, 'Player profile').locator('media-seek-button')).toHaveCount(2);
  expect(await examplePage.axe()).toEqual([]);
});
