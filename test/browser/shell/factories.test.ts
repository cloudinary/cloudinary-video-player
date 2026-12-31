// Factories (contracts/public-api.md §1, FR-003), with a fake layer and a fake video service.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '../../../src/shell/shell.css';
import { defineElement } from '../../../src/shell/element.ts';
import { player, players, videoPlayer, videoPlayers } from '../../../src/shell/factories.ts';
import type { PlayerOptions } from '../../../src/core/options/types.ts';
import { VideoPlayer } from '../../../src/shell/video-player.ts';
import { addVideo, cleanPage, nextEvent, page, resetFakeModules, stubVideoService, useFakeModules } from '../helpers/shell.ts';

useFakeModules();
defineElement();

beforeEach(resetFakeModules);
afterEach(() => {
  vi.restoreAllMocks();
  cleanPage();
});

// The per-asset configuration of the video service (contracts/video-service.md): the public ID in base64.
const configPath = (publicId: string): string => `/demo/_applet_/video_service/video_player_config/video/upload/${btoa(publicId)}.json`;
const notFound = (id: string): string => `cloudinary: element "${id}" not found or not a video element`;

describe('videoPlayer()', () => {
  it.each(['', '#'])('finds a <video> by ID with prefix "%s", and returns the player at once', (prefix) => {
    const video = addVideo();
    const result = videoPlayer(`${prefix}${video.id}`, { cloudName: 'demo' });

    expect(result).toBeInstanceOf(VideoPlayer);
    expect(result.el().firstElementChild).toBe(video);
  });

  it('takes the <video> element itself', () => {
    const video = addVideo();

    expect(videoPlayer(video, { cloudName: 'demo' }).el().firstElementChild).toBe(video);
  });

  it('throws the contract error for a missing target or a non-video element, and changes nothing', () => {
    const div = page().appendChild(Object.assign(document.createElement('div'), { id: 'not-a-video' }));
    expect(() => videoPlayer('missing', { cloudName: 'demo' })).toThrow(new Error(notFound('missing')));
    expect(() => videoPlayer('not-a-video', { cloudName: 'demo' })).toThrow(new Error(notFound('not-a-video')));
    expect(() => videoPlayer(div, { cloudName: 'demo' })).toThrow(new Error(notFound('not-a-video')));
    // No wrapper: the div is still the only child of the page, and it is empty
    expect([...page().children]).toEqual([div]);
    expect(div.childElementCount).toBe(0);
  });

  it('returns the player of a <cld-video-player>', () => {
    const element = document.createElement('cld-video-player') as HTMLElement & { player?: VideoPlayer };
    element.setAttribute('video-config', 'false');
    page().append(element);

    expect(videoPlayer(element)).toBe(element.player);
  });

  it('calls the ready callback once, with the player', async () => {
    const ready = vi.fn();
    const result = videoPlayer(addVideo(), { cloudName: 'demo' }, ready);
    await nextEvent(result, 'ready');
    result.trigger('ready');

    expect(ready).toHaveBeenCalledExactlyOnceWith(result);
  });

  it('does not request the saved configuration, and warns about `profile` (v4)', async () => {
    const requests = stubVideoService({});
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const result = videoPlayer(addVideo({ 'data-cld-public-id': 'sea_turtle' }), { cloudName: 'demo', profile: 'my-profile' });
    await nextEvent(result, 'ready');

    expect(requests).toHaveLength(0);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('"profile" is ignored by videoPlayer()'));
  });

  it('[qa:VIDEO-21423/docs-debug risk:medium] debug: true prints the option report for a bad option', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    videoPlayer(addVideo(), { cloudName: 'demo', debug: true, colours: {} } as PlayerOptions);
    await expect.poll(() => warn.mock.calls.flat().join('\n')).toContain('Unknown option "colours"');
  });

  it('[qa:VIDEO-21423/width-height-debug-layers risk:low] reports the option layers together: a `width` attribute with a `height` option gives no warning', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    // The bad option shows when the report is printed
    videoPlayer(addVideo({ width: '500' }), { cloudName: 'demo', debug: true, height: 500, colours: {} } as PlayerOptions);
    await expect.poll(() => warn.mock.calls.flat().join('\n')).toContain('Unknown option "colours"');
    expect(warn.mock.calls.flat().join('\n')).not.toContain('"height" has no effect');
  });

  it('prints no option report without debug', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await nextEvent(videoPlayer(addVideo(), { cloudName: 'demo', colours: {} } as PlayerOptions), 'ready');
    expect(warn).not.toHaveBeenCalled();
  });

  it('[qa:VIDEO-21423/width-height-options risk:medium] width and height size the box as on v4, and it scales down', async () => {
    page().style.width = '800px';
    const size = async (element: HTMLVideoElement, options: PlayerOptions = {}) => {
      const root = videoPlayer(element, { cloudName: 'demo', ...options }).el();
      await new Promise((resolve) => setTimeout(resolve));
      const { width, height } = root.getBoundingClientRect();
      return { width, height };
    };
    // The JS options and the <video> attributes
    expect(await size(addVideo(), { width: 500 })).toEqual({ width: 500, height: 281.25 });
    expect(await size(addVideo({ width: '640', height: '360' }))).toEqual({ width: 640, height: 360 });
    expect(await size(addVideo(), { width: 500, height: 100 })).toEqual({ width: 500, height: 100 });
    // A narrower container keeps the ratio; aspectRatio wins over height
    page().style.width = '320px';
    expect(await size(addVideo(), { width: 640, height: 480 })).toEqual({ width: 320, height: 240 });
    expect(await size(addVideo(), { width: 640, height: 480, aspectRatio: '1:1' })).toEqual({ width: 320, height: 320 });
    // A parent that takes the size of its content (v4: a fixed box)
    page().style.width = '800px';
    for (const css of ['display: inline-block', 'float: left', 'display: table-cell']) {
      const parent = page().appendChild(Object.assign(document.createElement('div'), { style: css }));
      const video = addVideo({ width: '640', height: '360' });
      parent.append(video);
      expect(await size(video), css).toEqual({ width: 640, height: 360 });
    }
    // An option that is `undefined` leaves the attribute, also before the options code loads
    const root = videoPlayer(addVideo({ width: '500' }), { cloudName: 'demo', width: undefined }).el();
    expect(root.getBoundingClientRect().width).toBe(500);
    page().style.width = '320px';
    // A percent width (v4 docs: "20%") and a height alone do not size it
    expect(await size(addVideo({ width: '20%' }))).toEqual({ width: 320, height: 180 });
    expect(await size(addVideo(), { height: 100 })).toEqual({ width: 320, height: 180 });
  });
});

describe('videoPlayers()', () => {
  it('returns one independent player per matching element', () => {
    const videos = [addVideo({ class: 'many' }), addVideo({ class: 'many' }), addVideo({ class: 'many' })];
    const result = videoPlayers('.many', { cloudName: 'demo' });

    expect(result).toHaveLength(3);
    expect(new Set(result).size).toBe(3);
    expect(result.map((item) => item.el().firstElementChild)).toEqual(videos);
  });
});

describe('player()', () => {
  it('rejects with the contract error for a missing target', async () => {
    await expect(player('missing', { cloudName: 'demo' })).rejects.toThrow(new Error(notFound('missing')));
  });

  // [qa:options-on-demand/saved-config-under-own-options risk:high]
  it('resolves after the saved configuration applies, under the attributes and the options (FR-010)', async () => {
    const requests = stubVideoService();
    const video = addVideo({ 'data-cld-controls': 'false' });
    const pending = player(video, { cloudName: 'demo', publicId: 'sea_turtle', loop: false });
    let settled = false;
    void pending.then(() => (settled = true));
    await expect.poll(() => requests.length).toBe(1);

    expect(requests[0]?.url).toContain(configPath('sea_turtle'));
    expect(settled).toBe(false);
    requests[0]?.respond({ playerOptions: { loop: true, controls: true, muted: true } });
    const result = await pending;
    // options argument > data-cld-* attributes > saved configuration
    expect([result.options?.loop, result.options?.controls, result.options?.muted]).toEqual([false, false, true]);
    expect(result.el().firstElementChild).toBe(video);
  });

  it('sizes the box from width and height before the saved configuration arrives', async () => {
    const requests = stubVideoService();
    page().style.width = '800px';
    const pending = player(addVideo({ width: '640', height: '360' }), { cloudName: 'demo', publicId: 'sea_turtle' });
    await expect.poll(() => requests.length).toBe(1);
    const root = page().querySelector('.cld-video-player') as HTMLElement;
    expect(root.getBoundingClientRect()).toMatchObject({ width: 640, height: 360 });
    requests[0]?.respond({});
    await pending;
  });

  it('calls the ready callback once, with the player', async () => {
    stubVideoService({});
    const ready = vi.fn();
    const result = await player(addVideo(), { cloudName: 'demo', publicId: 'sea_turtle' }, ready);
    await expect.poll(() => ready.mock.calls.length).toBe(1);

    expect(ready).toHaveBeenCalledWith(result);
  });
});

describe('players()', () => {
  it('requests the saved configuration per player and resolves to one player per element', async () => {
    const requests = stubVideoService({});
    const ids = ['sea_turtle', 'dog', 'elephants'];
    for (const id of ids) addVideo({ class: 'saved', 'data-cld-public-id': id });
    const result = await players('.saved', { cloudName: 'demo' });

    expect(result.map((item) => item.options?.publicId)).toEqual(ids);
    expect(requests.map(({ url }) => url)).toEqual(ids.map((id) => expect.stringContaining(configPath(id))));
  });
});
