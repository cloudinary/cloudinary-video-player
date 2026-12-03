import { readFileSync } from 'node:fs';
import { expect, test } from './fixtures/example-page.ts';
import { expectPlays } from './fixtures/media.ts';
import { startingWith } from './fixtures/player.ts';

const { version } = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8')) as { version: string };
const USAGE_REPORT = startingWith('https://analytics-api-s.cloudinary.com/video_player_source?');

type Player = { on(type: string, handler: (event: { eventData?: { percent?: number } }) => void): unknown; source(publicId: string): unknown; play(): unknown };

// S17 (US9-1/2): listeners added right after creation get the load events; each milestone fires once per source.
test('events: a new player sends playerload, ready and videoload, and each played percent once @smoke', async ({ examplePage, page }) => {
  // The whole video (15.2 s) plays at 1×
  test.setTimeout(60_000);
  await examplePage.open('minimal-v4');
  await page.evaluate(() => {
    // One media on the page: Linux WebKit stalled this one while the preset's player held the same source
    (window.examples.players[0] as { dispose(): void }).dispose();
    const media = Object.assign(document.createElement('video'), { id: 'events-player', className: 'cld-video-player', controls: true, muted: true, defaultMuted: true });
    document.getElementById('players')?.append(media);
    const api = (window as unknown as { cloudinary: { videoPlayer(id: string, options: object): Player } }).cloudinary;
    const player = api.videoPlayer('events-player', { cloudName: 'demo' });
    const events: string[] = [];
    Object.assign(window, { playerEvents: events });
    for (const type of ['playerload', 'ready', 'videoload', 'percentsplayed']) {
      player.on(type, ({ eventData }) => events.push(eventData?.percent === undefined ? type : `${type} ${eventData.percent}`));
    }
    player.source('sea_turtle');
    Object.assign(window, { eventsPlayer: player });
  });
  const events = (): Promise<string[]> => page.evaluate(() => (window as unknown as { playerEvents: string[] }).playerEvents);
  await expect.poll(events, { timeout: 20_000 }).toEqual(['playerload', 'ready', 'videoload']);

  const video = page.locator('video#events-player');
  await page.evaluate(() => (window as unknown as { eventsPlayer: Player }).eventsPlayer.play());
  await expectPlays(video);
  const percents = ['percentsplayed 25', 'percentsplayed 50', 'percentsplayed 75', 'percentsplayed 100'];
  await expect.poll(events, { timeout: 30_000 }).toEqual(['playerload', 'ready', 'videoload', ...percents]);

  // Again over 25 %: no second event for the source
  await video.evaluate(async (media: HTMLVideoElement) => {
    media.currentTime = media.duration * 0.2;
    await media.play();
  });
  await expect.poll(() => video.evaluate((media: HTMLVideoElement) => media.currentTime / media.duration)).toBeGreaterThan(0.35);
  expect(await events()).toEqual(['playerload', 'ready', 'videoload', ...percents]);
});

// S18 (US9-3, FR-028): the report of a source has the version, the cloud name and the features in use, nothing else.
test('events: the usage report sends only the version, the cloud name and the features in use', async ({ examplePage }) => {
  await examplePage.open('chapters');
  await expect.poll(() => examplePage.requests.filter((url) => USAGE_REPORT.test(url))).toHaveLength(1);
  const report = examplePage.requests.find((url) => USAGE_REPORT.test(url)) as string;
  // `controls` and `muted` are the attributes of the page's `<video>`; `inline-chapters` is v4's name for chapters as an object
  expect(Object.fromEntries(new URL(report).searchParams)).toEqual({
    vpVersion: version,
    cloudName: 'demo',
    controls: 'true',
    muted: 'true',
    chaptersButton: 'true',
    chapters: 'inline-chapters',
  });
});
