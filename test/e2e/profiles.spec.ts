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

// FR-037: with only a public ID, player() applies the configuration saved for the video; the page's own options win.
test('saved-config: player() applies the configuration saved for the video, and the own options win', async ({ examplePage, page }) => {
  // The saved `title: true` asks for the video's metadata, which this video does not have (a 404 is a console error)
  await page.route('**/_applet_/video_service/video_metadata/**', (route) => route.fulfill({ json: { title: 'Metadata title' } }));
  await examplePage.open('saved-config');
  await waitForReady(page, 1);
  await waitForReady(page, 2);
  expect(examplePage.requests.some((url) => url.startsWith(assets.prodSavedConfig.configUrl))).toBe(true);

  const options = await page.evaluate(() =>
    window.examples.players.map((player) => {
      const { colors, chapters, title } = (player as { options: Record<string, unknown> }).options;
      return { colors, chapters, title };
    }),
  );
  expect(options).toEqual([
    { colors: assets.prodSavedConfig.colors, chapters: true, title: true },
    { colors: { base: '#22004D', accent: '#FA65C7' }, chapters: true, title: 'Own title' },
  ]);

  await callPlayer(page, 1, 'mute');
  await callPlayer(page, 1, 'play');
  await expectPlays(playerVideo(page, 1));
  await expect(playerRegion(page, 'Saved video configuration 1')).toContainText('Metadata title');
  await expect(playerRegion(page, 'Saved video configuration 2')).toContainText('Own title');
  expect(await examplePage.axe()).toEqual([]);
});
