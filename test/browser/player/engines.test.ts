// Engines, fallback and the integrator's <video> (FR-013, S-7), with live `demo` media.
import { afterEach, describe, expect, it } from 'vitest';
import { DEMO, LIVE, LIVE_TEST, mountLayer, unmountLayers, type MountedLayer } from '../helpers/layer.ts';

afterEach(unmountLayers);

/** The `src` of the engine element around the `<video>`, or of the `<video>` itself. */
const srcOf = ({ media, engine }: MountedLayer): string =>
  engine() === 'native' ? media.getAttribute('src') ?? '' : (media.parentElement as HTMLElement & { src: string }).src;

/** The integrator's `<video>` is the only one in the player, in the page, with its own attributes. */
function expectSameVideo({ root, media }: MountedLayer): void {
  expect(root.querySelectorAll('video')).toHaveLength(1);
  expect(root.querySelector('video')).toBe(media);
  expect(media.dataset.owner).toBe('integrator');
}

describe('engine per rendition', () => {
  it.each([
    ['hls', 'hlsjs-video', '/sp_auto/sea_turtle.m3u8'],
    ['dash', 'dash-video', '/sp_auto/sea_turtle.mpd'],
    ['mp4', 'native', '/sea_turtle.mp4'],
  ])('plays a %s rendition with %s', async (sourceType, engine, path) => {
    const mounted = mountLayer();
    mounted.layer.source(DEMO.seaTurtle, { sourceTypes: [sourceType] });
    await expect.poll(() => mounted.count('videoload'), LIVE).toBe(1);

    expect(mounted.engine()).toBe(engine);
    expect(srcOf(mounted)).toContain(path);
    // The rendition's URL, not the `blob:` URL that an engine puts on the <video>
    expect(mounted.layer.state.currentSourceUrl).toMatch(/^https:/);
    expect(mounted.layer.state.currentSourceUrl).toContain(path);
    // hls.js and dash.js take the <video> as their media slot (S-7)
    expect(mounted.media.slot).toBe(engine === 'native' ? '' : 'media');
    expectSameVideo(mounted);
    expect(mounted.count('error')).toBe(0);
  }, LIVE_TEST.timeout);
});

describe('engine switch', () => {
  it('keeps the integrator\'s <video> through every switch', async () => {
    const mounted = mountLayer();
    const steps = [
      ['hls', 'hlsjs-video'],
      ['dash', 'dash-video'],
      ['mp4', 'native'],
      ['hls', 'hlsjs-video'],
    ] as const;

    for (const [index, [sourceType, engine]] of steps.entries()) {
      mounted.layer.source(DEMO.seaTurtle, { sourceTypes: [sourceType] });
      // videoload fires once per source
      await expect.poll(() => mounted.count('videoload'), LIVE).toBe(index + 1);
      expect(mounted.engine()).toBe(engine);
      expectSameVideo(mounted);
    }
    expect(mounted.count('error')).toBe(0);
  }, LIVE_TEST.timeout * 2);

  // Regression: two HLS sources back to back (a `publicId` option, then a queued source() replayed at ready)
  // must end on the second one; the first attach stops once its signal aborts (src/player/media.ts).
  it('plays the last of two HLS sources loaded back to back', async () => {
    const mounted = mountLayer({ publicId: DEMO.seaTurtle, sourceTypes: ['hls'] });
    mounted.layer.source(DEMO.dog, { sourceTypes: ['hls'] });
    await expect.poll(() => mounted.count('videoload'), LIVE).toBe(1);

    expect(srcOf(mounted)).toContain('/sp_auto/dog.m3u8');
  }, LIVE_TEST.timeout);
});

describe('fallback (FR-013)', () => {
  it('plays the next rendition when one fails, and emits no error', async () => {
    const mounted = mountLayer();
    // An invalid effect: Cloudinary answers 400 for the DASH manifest only
    mounted.layer.source(DEMO.seaTurtle, { sourceTypes: ['dash', 'hls', 'mp4'], sourceTransformation: { dash: { effect: 'bad_effect' } } });
    await expect.poll(() => mounted.count('videoload'), LIVE).toBe(1);

    expect(mounted.engines).toEqual(['dash-video', 'hlsjs-video']);
    expect(mounted.engine()).toBe('hlsjs-video');
    expectSameVideo(mounted);
    expect(mounted.count('error')).toBe(0);
  }, LIVE_TEST.timeout);

  it('emits one Cloudinary error after the last rendition fails (missing asset: code 12, 404)', async () => {
    const mounted = mountLayer();
    mounted.layer.source(DEMO.missing, { sourceTypes: ['dash', 'hls', 'mp4'] });
    await expect.poll(() => mounted.count('error'), LIVE).toBe(1);

    expect(mounted.dataOf('error')).toEqual([
      { code: 12, statusCode: 404, message: `Video cannot be played Public ID ${DEMO.missing} not found` },
    ]);
    // Every rendition was tried, the native MP4 last
    expect(mounted.engines).toEqual(['dash-video', 'hlsjs-video']);
    expect(mounted.engine()).toBe('native');
    expect(srcOf(mounted)).toContain(`/${DEMO.missing}.mp4`);
    expect(mounted.count('videoload')).toBe(0);
    expectSameVideo(mounted);
  }, LIVE_TEST.timeout);
});

describe('withCredentials (FR-015)', () => {
  it('plays an MP4 without `crossorigin`, as v4: the host may answer `Access-Control-Allow-Origin: *`', LIVE_TEST, async () => {
    const mounted = mountLayer();
    mounted.layer.source(DEMO.seaTurtle, { sourceTypes: ['mp4'], withCredentials: true });
    await expect.poll(() => mounted.count('videoload'), LIVE).toBe(1);

    expect(mounted.media.hasAttribute('crossorigin')).toBe(false);
  });

  it('sends the cookies of an engine for that source only', LIVE_TEST, async () => {
    const mounted = mountLayer();
    const crossOrigin = () => mounted.media.parentElement?.getAttribute('crossorigin');
    mounted.layer.source(DEMO.seaTurtle, { sourceTypes: ['hls'], withCredentials: true });
    await expect.poll(crossOrigin, LIVE).toBe('use-credentials');

    mounted.layer.source(DEMO.dog, { sourceTypes: ['hls'] });
    await expect.poll(() => mounted.count('videoload'), LIVE).toBe(1);
    expect([mounted.engine(), crossOrigin()]).toEqual(['hlsjs-video', null]);
  });
});

describe('preload', () => {
  it('[qa:VIDEO-21423/hls-preload-handoff risk:medium] gives the hls.js element the player\'s `preload`, which it writes to the <video>', async () => {
    const mounted = mountLayer({ preload: 'none' });
    mounted.layer.source(DEMO.seaTurtle, { sourceTypes: ['hls'] });
    await expect.poll(() => mounted.engine(), LIVE).toBe('hlsjs-video');
    expect((mounted.media.parentElement as HTMLElement & { preload: string }).preload).toBe('none');
    expect(mounted.media.preload).toBe('none');
  });

  it('[qa:VIDEO-21423/schedule-in-slot-preload risk:medium] a lazy or scheduled player keeps its `preload` option once it opens', () => {
    const schedule = { weekly: [{ day: 'Monday', start: '00:00', duration: 1 }] };
    expect(mountLayer().media.preload).toBe('metadata');
    expect(mountLayer({ lazy: true }).media.preload).toBe('metadata');
    expect(mountLayer({ schedule, preload: 'auto' }).media.preload).toBe('auto');
    expect(mountLayer({ schedule, preload: 'none' }).media.preload).toBe('none');
  });
});
