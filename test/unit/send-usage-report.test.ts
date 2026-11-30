// Sending the usage report (T111, FR-028): one request per source with the version, the cloud name and the features
// in use (player and source options merged); none with `allowUsageReport: false` or without a cloud name; a failed
// request changes nothing.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { normalizeOptions } from '../../src/core/options/normalize.js';
import type { PlayerOptions, SourceOptions } from '../../src/core/options/types.js';
import { mergeOptions } from '../../src/core/source/build-source.js';
import { VERSION } from '../../src/core/version.js';
import { sendUsageReport } from '../../src/player/usage-report.js';

const REPORT_URL = 'https://analytics-api-s.cloudinary.com/video_player_source';

afterEach(() => {
  vi.unstubAllGlobals();
});

/** Sends the report of a source and gives the query of each request. */
function send(own: SourceOptions, player: PlayerOptions = {}, { playlist = false, cloudName = 'demo' as string | undefined, ios = false } = {}) {
  const fetch = vi.fn(() => Promise.resolve(new Response()));
  vi.stubGlobal('fetch', fetch);
  const env = { ios };
  const options = mergeOptions(own, normalizeOptions([{ cloudName: 'demo', ...player }], env));
  sendUsageReport({ options, defaults: normalizeOptions([], env), cloudName, playlist });
  return fetch.mock.calls.map(([url]: unknown[]) => {
    const { origin, pathname, searchParams } = new URL(String(url));
    expect(`${origin}${pathname}`).toBe(REPORT_URL);
    return Object.fromEntries(searchParams);
  });
}

describe('sendUsageReport', () => {
  it('sends only the version and the cloud name with the default options, also where they differ (iOS)', () => {
    expect([...send({}), ...send({}, {}, { ios: true })]).toEqual([
      { vpVersion: VERSION, cloudName: 'demo' },
      { vpVersion: VERSION, cloudName: 'demo' },
    ]);
    expect(send({}, { playsinline: true })).toEqual([{ vpVersion: VERSION, cloudName: 'demo', playsinline: 'true' }]);
  });

  it('sends the features of the player and of the source, and the playlist', () => {
    expect(send({ chapters: true }, { controls: true, analytics: true }, { playlist: true })).toEqual([
      { vpVersion: VERSION, cloudName: 'demo', controls: 'true', analytics: 'true', chapters: 'auto', playlist: 'true' },
    ]);
  });

  it('sends nothing with `allowUsageReport: false` (the source wins) or without a cloud name', () => {
    expect(send({}, { allowUsageReport: false })).toEqual([]);
    expect(send({ allowUsageReport: false })).toEqual([]);
    expect(send({ allowUsageReport: true }, { allowUsageReport: false })).toHaveLength(1);
    expect(send({}, {}, { cloudName: '' })).toEqual([]);
  });

  it('sends nothing and does not throw for an option it cannot read (v4)', () => {
    const textTracks: Record<string, unknown> = { captions: { url: 'captions.vtt' } };
    textTracks.self = textTracks;
    expect(send({ textTracks } as unknown as SourceOptions)).toEqual([]);
  });

  it('changes nothing when the request fails', async () => {
    const fetch = vi.fn(() => Promise.reject(new TypeError('Failed to fetch')));
    vi.stubGlobal('fetch', fetch);
    const options = mergeOptions({}, normalizeOptions([{ cloudName: 'demo' }]));
    expect(() => sendUsageReport({ options, defaults: {}, cloudName: 'demo', playlist: false })).not.toThrow();
    // An unhandled rejection would fail the run
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
