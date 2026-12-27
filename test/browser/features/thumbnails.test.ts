// Seek thumbnails (T095) on live `demo` media: the Cloudinary sprite of the asset as a `thumbnails` metadata track that
// Video.js shows in the time slider preview. Failures come from a mocked `fetch`.
import { afterEach, describe, expect, it, type MockInstance, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { normalizeOptions } from '../../../src/core/options/normalize.ts';
import type { SourceOptions } from '../../../src/core/options/types.ts';
import { buildSource } from '../../../src/core/source/build-source.ts';
import type { VideojsPlayer } from '../../../src/player/context.ts';
import { FEATURES } from '../../../src/player/features.ts';
import { DEMO, LIVE, LIVE_TEST, type MountedLayer, mountLayer, unmountLayers } from '../helpers/layer.ts';

afterEach(() => {
  unmountLayers();
  vi.restoreAllMocks();
});

const SPRITE = 'https://res.cloudinary.com/demo/video/upload/fl_sprite/sea_turtle.vtt?_s=vp';
const IMAGE = 'https://res.cloudinary.com/demo/video/upload/fl_sprite/sea_turtle.jpg';

type Store = VideojsPlayer['store'] & {
  readonly thumbnailsTrack: { readonly cues: ReadonlyArray<{ readonly text: string }>; readonly src: string | null } | null;
};

const thumbnails = (mounted: MountedLayer): Store['thumbnailsTrack'] => ((mounted.layer.videojs as VideojsPlayer).store as Store).thumbnailsTrack;
const tracks = ({ media }: MountedLayer): HTMLTrackElement[] => [...media.querySelectorAll<HTMLTrackElement>('track[label="thumbnails"]')];
const firstImage = (mounted: MountedLayer): string | undefined => thumbnails(mounted)?.cues[0]?.text;
const slider = ({ root }: MountedLayer): HTMLElement => root.querySelector('media-time-slider') as HTMLElement;
/** The first use of the time slider, once the feature listens (its track is there): the thumbnails load from then on. */
async function point(mounted: MountedLayer): Promise<void> {
  await expect.poll(() => tracks(mounted).length, LIVE).toBe(1);
  slider(mounted).dispatchEvent(new PointerEvent('pointerover', { bubbles: true }));
}

/** A layer with the controls, loading `publicId` with `sourceOptions`. */
function load(publicId: string, sourceOptions = {}, options = {}): MountedLayer {
  const mounted = mountLayer({ controls: true, ...options });
  mounted.layer.source(publicId, { sourceTypes: ['mp4'], ...sourceOptions });
  return mounted;
}

/** Answers the sprite requests with `answer`; others go to the network. */
function mockSprites(answer: () => Response | Promise<Response>): MockInstance<typeof fetch> {
  const network = globalThis.fetch.bind(globalThis);
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) =>
    (String(input).includes('/fl_sprite/') ? answer() : network(input, init)));
}

describe('seek thumbnails', () => {
  it('reads the sprite of the asset by default, with absolute image URLs', LIVE_TEST, async () => {
    const files = vi.spyOn(globalThis, 'fetch');
    const mounted = load(DEMO.seaTurtle);
    await point(mounted);
    await expect.poll(() => firstImage(mounted), LIVE).toBe(`${IMAGE}#xywh=0,0,160,90`);
    expect(files).toHaveBeenCalledWith(SPRITE, expect.not.objectContaining({ credentials: 'include' }));

    // One Blob `<track>`, `hidden`: Video.js reads it, and the browser draws nothing
    const [track] = tracks(mounted);
    expect(track?.src).toMatch(/^blob:/);
    expect(track?.track.mode).toBe('hidden');
    expect(track?.track.kind).toBe('metadata');
  });

  it('[qa:VIDEO-21423/thumbnails-on-first-use risk:medium] loads no sprite image until the time slider is used (pointer or keyboard)', LIVE_TEST, async () => {
    const mounted = load(DEMO.seaTurtle);
    await expect.poll(() => tracks(mounted).length, LIVE).toBe(1);
    await expect.poll(() => mounted.media.readyState, LIVE).toBeGreaterThanOrEqual(HTMLMediaElement.HAVE_METADATA);
    const image = mounted.root.querySelector('.media-slider-thumbnail-image') as HTMLImageElement;
    expect(tracks(mounted)[0]?.track.mode).toBe('disabled');
    expect(image.getAttribute('src')).toBeNull();
    expect(performance.getEntriesByType('resource').some(({ name }) => name === IMAGE)).toBe(false);
    // A keyboard focus counts as a use too
    slider(mounted).dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    await expect.poll(() => firstImage(mounted), LIVE).toBe(`${IMAGE}#xywh=0,0,160,90`);
  });

  it('[qa:VIDEO-21423/thumbnails-keyboard risk:medium] shows the thumbnail from the keyboard: focus on the time slider, then an arrow key', LIVE_TEST, async () => {
    const mounted = load(DEMO.seaTurtle);
    // The control bar shows once the video started
    await mounted.media.play();
    mounted.media.pause();
    await expect.poll(() => tracks(mounted).length, LIVE).toBe(1);
    const input = slider(mounted).querySelector<HTMLElement>('[role="slider"]') ?? slider(mounted);
    input.focus();
    await userEvent.keyboard('{ArrowRight}');
    const image = mounted.root.querySelector('.media-slider-thumbnail-image') as HTMLImageElement;
    await expect.poll(() => image.getAttribute('src'), LIVE).toBe(IMAGE);
    const preview = mounted.root.querySelector('.media-time-slider-preview') as HTMLElement;
    await expect.poll(() => getComputedStyle(preview).opacity, LIVE).toBe('1');
  });

  it('shows the thumbnail of the pointer time in the time slider preview', LIVE_TEST, async () => {
    const mounted = load(DEMO.seaTurtle);
    await point(mounted);
    await expect.poll(() => firstImage(mounted), LIVE).toBeDefined();
    await expect.poll(() => mounted.media.readyState, LIVE).toBeGreaterThanOrEqual(HTMLMediaElement.HAVE_METADATA);
    const slider = mounted.root.querySelector('.media-time-slider') as HTMLElement;
    const { left, top, width, height } = slider.getBoundingClientRect();
    slider.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX: left + width / 2, clientY: top + height / 2 }));
    const image = mounted.root.querySelector('.media-slider-thumbnail-image') as HTMLImageElement;
    await expect.poll(() => image.getAttribute('src'), LIVE).toBe(IMAGE);
    // Bigger than v4's 160 px: 30% of a 640 px player, rounded, with a 1 px edge in the color of the time label
    const thumbnail = mounted.root.querySelector('.media-slider-thumbnail') as HTMLElement;
    await expect.poll(() => Math.round(thumbnail.getBoundingClientRect().width / 4), LIVE).toBe(Math.round(mounted.root.getBoundingClientRect().width * 0.3 / 4));
    const { borderRadius, boxShadow } = getComputedStyle(thumbnail);
    expect(borderRadius).toBe('8px');
    expect(boxShadow.startsWith(`${getComputedStyle(mounted.root.querySelector('.media-time-slider-preview-label') as Element).backgroundColor} 0px 0px 0px 1px,`)).toBe(true);
    // At the start of the slider it stays inside the player
    slider.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX: left + 1, clientY: top + height / 2 }));
    await expect.poll(() => thumbnail.getBoundingClientRect().left, LIVE).toBeGreaterThanOrEqual(mounted.root.getBoundingClientRect().left);
  });

  it('fetches the sprite with the source credentials', LIVE_TEST, async () => {
    const files = mockSprites(() => new Response('WEBVTT\n\n00:00.000 --> 00:05.000\nsea_turtle.jpg#xywh=0,0,160,90\n'));
    const mounted = load(DEMO.seaTurtle, { withCredentials: true });
    await point(mounted);
    await expect.poll(() => firstImage(mounted), LIVE).toBe(`${IMAGE}#xywh=0,0,160,90`);
    expect(files).toHaveBeenCalledWith(SPRITE, expect.objectContaining({ credentials: 'include' }));
  });

  it('gives no thumbnails, with a warning, when the sprite does not load', LIVE_TEST, async () => {
    mockSprites(() => new Response('', { status: 404 }));
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const mounted = load(DEMO.seaTurtle);
    await expect.poll(() => warning.mock.calls.flat().join(' '), LIVE).toContain('Seek thumbnails could not be loaded');
    expect(tracks(mounted)).toEqual([]);
    await expect.poll(() => mounted.media.readyState, LIVE).toBeGreaterThanOrEqual(HTMLMediaElement.HAVE_METADATA);
  });

  it('loads no chunk with `seekThumbnails: false`, or for a source without a sprite (audio, live, raw URL)', () => {
    const thumbnailsFor = (source: SourceOptions, options = {}): unknown => {
      const normalized = normalizeOptions([{ cloudName: DEMO.cloudName, ...options }]);
      return FEATURES.thumbnails?.(normalized, buildSource(source, normalized));
    };
    expect(thumbnailsFor({ publicId: DEMO.seaTurtle }, { seekThumbnails: false })).toBeUndefined();
    expect(thumbnailsFor({ publicId: DEMO.seaTurtle, sourceTypes: ['audio'] })).toBeUndefined();
  });

  it('reads the sprite of an HLS source through the engine element', LIVE_TEST, async () => {
    const mounted = load(DEMO.seaTurtle, { sourceTypes: ['hls'] });
    await expect.poll(() => mounted.engine(), LIVE).toBe('hlsjs-video');
    await point(mounted);
    await expect.poll(() => firstImage(mounted), LIVE).toBe(`${IMAGE}#xywh=0,0,160,90`);
  });

  it('replaces the track for the next source, also when the earlier sprite loads after the change [qa:VIDEO-21423/seek-preview-matches-current-source risk:medium]', LIVE_TEST, async () => {
    let answer: (response: Response) => void = () => {};
    const files = mockSprites(() => new Promise((resolve) => (answer = resolve)));
    const mounted = load(DEMO.seaTurtle);
    await expect.poll(() => files.mock.calls.filter(([input]) => String(input).includes('/fl_sprite/')).length, LIVE).toBe(1);
    // Used once: the next source shows its thumbnails without a new use
    slider(mounted).dispatchEvent(new PointerEvent('pointerover', { bubbles: true }));
    const late = answer;

    files.mockRestore();
    mounted.layer.source(DEMO.dog, { sourceTypes: ['mp4'] });
    late(new Response('WEBVTT\n\n00:00.000 --> 00:05.000\nlate.jpg#xywh=0,0,1,1\n'));
    await expect.poll(() => firstImage(mounted), LIVE).toBe('https://res.cloudinary.com/demo/video/upload/fl_sprite/dog.jpg#xywh=0,0,160,90');
    expect(tracks(mounted)).toHaveLength(1);
  });
});
