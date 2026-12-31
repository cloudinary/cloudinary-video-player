// The layer sends the usage report (T111, FR-028) for each source: the features of the player and of the source, and
// `playlist` while an attached playlist plays the source.
import { afterEach, expect, it, vi } from 'vitest';
import { VERSION } from '../../../src/core/version.ts';
import { PlaylistController } from '../../../src/shell/playlist.ts';
import { DEMO, mountLayer, unmountLayers } from '../helpers/layer.ts';

const REPORT_URL = 'https://analytics-api-s.cloudinary.com/video_player_source';

afterEach(() => {
  unmountLayers();
  vi.restoreAllMocks();
});

it('sends a report for each source, with `playlist` while a playlist plays it', () => {
  const requests = vi.spyOn(window, 'fetch');
  const reports = () =>
    requests.mock.calls
      .map(([input]) => new URL(String(input)))
      .filter(({ origin, pathname }) => `${origin}${pathname}` === REPORT_URL)
      .map(({ searchParams }) => Object.fromEntries(searchParams));

  const mounted = mountLayer({ publicId: DEMO.dog, controls: true });
  mounted.layer.source(DEMO.seaTurtle, { chapters: true });
  const playlist = new PlaylistController({ player: null, load: (item) => mounted.layer.source(item.publicId, item), created: () => {} });
  mounted.layer.attachPlaylist(playlist);
  playlist.ready([{ publicId: DEMO.dog }, { publicId: DEMO.seaTurtle }]);
  playlist.end();
  mounted.layer.source(DEMO.dog);

  // `muted`: the test layers play muted
  const player = { vpVersion: VERSION, cloudName: DEMO.cloudName, controls: 'true', muted: 'true' };
  expect(reports()).toEqual([player, { ...player, chapters: 'auto' }, { ...player, playlist: 'true' }, player]);
});
