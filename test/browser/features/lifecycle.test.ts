// Every feature of `FEATURES` (T112, US7-1, US7-2) on the real layer: it sets up for a source that needs it, a source
// without it leaves no part of it (and no second copy of a player-wide feature), and dispose leaves nothing that acts.
// The overlay, the playlist and the ads attach to the layer, not to a source: their own tests cover dispose.
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import type { PlayerOptions, SourceOptions } from '../../../src/core/options/types.ts';
import { FEATURES, type FeatureLoader } from '../../../src/player/features.ts';
import { DEMO, LIVE, type MountedLayer, mountLayer, unmountLayers } from '../helpers/layer.ts';

const features = FEATURES as Record<string, FeatureLoader>;
const original = { ...features };

/** Per feature: the setups that ran, and the setups whose teardown has not run yet. */
const setups = new Map<string, number>();
const live = new Map<string, number>();
let pending = 0;
const add = (counts: Map<string, number>, name: string, by: number): void => {
  counts.set(name, (counts.get(name) ?? 0) + by);
};

beforeAll(() => {
  for (const [name, loader] of Object.entries(original)) {
    features[name] = (options, source) => {
      const module = loader(options, source);
      if (!module) return undefined;
      pending++;
      return module.then(({ setup }) => ({
        setup: async (context) => {
          try {
            const teardown = await setup(context);
            add(setups, name, 1);
            add(live, name, 1);
            return () => {
              add(live, name, -1);
              teardown?.();
            };
          } finally {
            pending--;
          }
        },
      }));
    };
  }
});

afterAll(() => {
  Object.assign(features, original);
});

afterEach(() => {
  unmountLayers();
  vi.restoreAllMocks();
  setups.clear();
  live.clear();
});

/** The player as elements, `<track>` children and media attributes: what a feature adds and must remove. */
const signature = ({ layer, media }: MountedLayer): string[] => [
  ...[...layer.videojs.querySelectorAll('*')].map((element) => `${element.localName}.${element.getAttribute('class') ?? ''}${element.hasAttribute('hidden') ? '[hidden]' : ''}`),
  ...[...media.querySelectorAll('track')].map((track) => `track ${track.kind} ${track.label}`),
  `video ${media.getAttributeNames().filter((name) => name !== 'src' && name !== 'poster').sort().join(' ')}`,
];

const frame = (): Promise<unknown> => new Promise((resolve) => requestAnimationFrame(resolve));

/** Loads a source and waits until its metadata is in and every feature it needs is set up. */
async function load(mounted: MountedLayer, [publicId, options]: Item): Promise<void> {
  const loads = mounted.count('videoload');
  mounted.layer.source(publicId, options);
  await expect.poll(() => mounted.count('videoload') > loads && pending === 0, LIVE).toBe(true);
  await frame();
  await frame();
}

type Item = [publicId: string, options: SourceOptions];

const MP4: SourceOptions = { sourceTypes: ['mp4'] };
const PLAIN: Item = [DEMO.dog, MP4];
// No sprite and no graph for an audio source
const AUDIO: Item = [DEMO.dog, { sourceTypes: ['audio'] }];

interface Case {
  readonly feature: string;
  readonly options?: PlayerOptions;
  /** A source that needs the feature. */
  readonly needs: Item;
  /** A source that does not need it (a player-wide feature: one that needs it too). */
  readonly plain?: Item;
}

const CASES: Case[] = [
  { feature: 'adaptiveStreaming', needs: [DEMO.seaTurtle, { sourceTypes: ['hls'] }] },
  { feature: 'title', needs: [DEMO.seaTurtle, { ...MP4, info: { title: 'Turtle', subtitle: 'Swims' } }] },
  // No default track, so no caption file loads
  { feature: 'captions', needs: [DEMO.seaTurtle, { ...MP4, textTracks: { captions: { url: 'https://captions.example.com/en.vtt' } } }] },
  { feature: 'sourceSwitcher', needs: [DEMO.seaTurtle, { ...MP4, videoSources: [{ publicId: DEMO.dog, ...MP4 }, { publicId: DEMO.seaTurtle, ...MP4 }] }] },
  { feature: 'chapters', options: { chaptersButton: true }, needs: [DEMO.seaTurtle, { ...MP4, chapters: { 0: 'One', 5: 'Two' } }] },
  // The sprite and the graph load after setup: a late answer must not come back with the next source
  { feature: 'thumbnails', options: { seekThumbnails: true }, needs: [DEMO.seaTurtle, MP4], plain: AUDIO },
  { feature: 'highlightsGraph', options: { aiHighlightsGraph: true }, needs: [DEMO.seaTurtle, MP4], plain: AUDIO },
  { feature: 'download', needs: [DEMO.seaTurtle, { ...MP4, download: true }] },
  // The end screen is made at the first end: its own test covers it
  { feature: 'recommendations', options: { autoShowRecommendations: true }, needs: [DEMO.seaTurtle, { ...MP4, recommendations: [{ publicId: DEMO.dog }] }] },
  { feature: 'playbackRates', options: { playbackRates: [1, 2] }, needs: [DEMO.seaTurtle, MP4] },
  { feature: 'logo', needs: [DEMO.seaTurtle, MP4] },
  { feature: 'cloudinaryAnalytics', options: { cloudinaryAnalytics: true }, needs: [DEMO.seaTurtle, MP4] },
  { feature: 'analytics', options: { analytics: true }, needs: [DEMO.seaTurtle, MP4] },
  { feature: 'floating', options: { floatingWhenNotVisible: 'right' }, needs: [DEMO.seaTurtle, MP4] },
  { feature: 'autoplayOnScroll', options: { autoplayMode: 'on-scroll' }, needs: [DEMO.seaTurtle, MP4] },
  { feature: 'contextMenu', needs: [DEMO.seaTurtle, MP4] },
];

it('has a case for every feature', () => {
  expect(CASES.map(({ feature }) => feature).sort()).toEqual(Object.keys(original).sort());
});

/** The page outside the players. */
const page = (): string[] =>
  [...document.head.children, ...document.body.children]
    .filter((element) => !element.matches('.cld-video-player'))
    .map((element) => [element.localName, ...element.getAttributeNames().map((name) => `${name}=${element.getAttribute(name)}`)].join(' '));

for (const { feature, options, needs, plain = PLAIN } of CASES) {
  it(`${feature}: sets up, leaves nothing after a source without it, and nothing that acts after dispose`, { timeout: 60_000 }, async () => {
    const gtag = vi.fn();
    Object.assign(window, { gtag });
    const reported = vi.spyOn(window, 'reportError');
    const before = page();
    const mounted = mountLayer({ controls: true, seekThumbnails: false, ...options });

    await load(mounted, plain);
    const clean = signature(mounted);
    const wide = live.get(feature) ?? 0;

    await load(mounted, needs);
    expect([setups.get(feature), live.get(feature)]).toEqual([wide + 1, 1]);

    await load(mounted, plain);
    await expect.poll(() => signature(mounted), LIVE).toEqual(clean);
    expect(live.get(feature) ?? 0).toBe(wide);

    const { layer, media, root, emitted } = mounted;
    layer.dispose();
    expect([...live.values()].every((count) => count === 0)).toBe(true);
    expect(page()).toEqual(before);

    // Nothing left listens: no event, request, hit or change on the page
    const events = emitted.length;
    const fetches = vi.spyOn(window, 'fetch');
    const beacons = vi.spyOn(navigator, 'sendBeacon');
    const changes: MutationRecord[] = [];
    const observer = new MutationObserver((records) => changes.push(...records));
    observer.observe(document, { subtree: true, childList: true, attributes: true, characterData: true });
    gtag.mockClear();
    for (const type of ['loadedmetadata', 'play', 'playing', 'timeupdate', 'pause', 'seeking', 'seeked', 'volumechange', 'ended']) media.dispatchEvent(new Event(type));
    for (const type of ['scroll', 'resize']) window.dispatchEvent(new Event(type));
    document.dispatchEvent(new Event('visibilitychange'));
    root.dispatchEvent(new KeyboardEvent('keydown', { key: 'c', bubbles: true }));
    const menu = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
    root.dispatchEvent(menu);
    await frame();
    await frame();
    observer.disconnect();
    expect([emitted.length - events, fetches.mock.calls.length, beacons.mock.calls.length, gtag.mock.calls.length, changes.length, menu.defaultPrevented]).toEqual([0, 0, 0, 0, 0, false]);
    expect(reported).not.toHaveBeenCalled();
  });
}
