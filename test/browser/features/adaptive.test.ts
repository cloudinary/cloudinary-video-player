// Adaptive streaming (T071) on live `demo` media: the v4 ABR strategy the layer gives hls.js, and the
// feature: the settings menu, the DASH audio tracks and `qualitychanged`.
import '@videojs/html/media/dash-video';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { hlsJsConfig } from '../../../src/core/adaptive.ts';
import type { VideoResolution } from '../../../src/core/events.ts';
import { bridgeDashAudio, type DashVideo } from '../../../src/features/adaptive/dash-audio.ts';
import type { FeatureModule, VideojsPlayer } from '../../../src/player/context.ts';
import { FEATURES, type FeatureLoader } from '../../../src/player/features.ts';
import { DEMO, LIVE, LIVE_TEST, type MountedLayer, mountLayer, unmountLayers } from '../helpers/layer.ts';

/** Six languages of one forest video, one audio adaptation set (DASH-IF test vectors). */
const MULTI_LANGUAGE_DASH = 'https://dash.akamaized.net/dash264/TestCases/10a/1/iis_forest_short_poem_multi_lang_480p_single_adapt_aaclc_sidx.mpd';
/** Five video sizes and audio in five languages (Shaka Player demo assets). */
const QUALITIES_AND_LANGUAGES_DASH = 'https://storage.googleapis.com/shaka-demo-assets/angel-one/dash.mpd';

interface Hls {
  readonly config: Readonly<Record<string, unknown>>;
  readonly levels: ReadonlyArray<{ readonly height: number }>;
  readonly autoLevelCapping: number;
}

interface HlsJsVideo extends HTMLElement {
  readonly engine: Hls | null;
  source: { readonly src?: string; readonly minAutoResolution?: string } | null;
  src: string;
}

type Store = VideojsPlayer['store'] & {
  readonly videoRenditionList: ReadonlyArray<{ readonly id: string; readonly height?: number; readonly selected: boolean }>;
  selectVideoRendition(id: string): void;
};

const store = (mounted: MountedLayer): Store => (mounted.layer.videojs as VideojsPlayer).store as Store;
const wrapper = (mounted: MountedLayer): HlsJsVideo => mounted.media.parentElement as HlsJsVideo;
const settingsButtons = (mounted: MountedLayer): NodeListOf<HTMLButtonElement> => mounted.root.querySelectorAll('.media-settings-button');
const qualityItems = (mounted: MountedLayer): number => mounted.root.querySelectorAll('media-quality-radio-group media-menu-radio-item').length;
const nextTask = (): Promise<void> => new Promise((resolve) => setTimeout(resolve));

/** A layer playing `publicId` as `sourceType`, and the hls.js engine of each load. */
function play(publicId: string, sourceType: string, options = {}): { mounted: MountedLayer; engines: unknown[] } {
  const mounted = mountLayer(options);
  const engines: unknown[] = [];
  // <hlsjs-video> fires `loadstart` once per load, with the engine it built
  mounted.root.addEventListener(
    'loadstart',
    ({ target }) => (target as Element).localName === 'hlsjs-video' && engines.push((target as HlsJsVideo).engine),
    { capture: true },
  );
  mounted.layer.source(publicId, { sourceTypes: [sourceType] });
  return { mounted, engines };
}

const loaded = (mounted: MountedLayer): Promise<void> => expect.poll(() => mounted.media.readyState, LIVE).toBeGreaterThanOrEqual(HTMLMediaElement.HAVE_METADATA);

const features = FEATURES as Record<string, FeatureLoader>;
const adaptive = features.adaptiveStreaming as (typeof features)[string];

/** Holds the adaptive chunk of the next layer until the returned function runs. */
function holdAdaptive(): () => void {
  let release = (): void => {};
  features.adaptiveStreaming = (options, source) => {
    const module = adaptive(options, source);
    return module && new Promise<FeatureModule>((resolve) => (release = () => resolve(module)));
  };
  return () => release();
}

afterEach(() => {
  features.adaptiveStreaming = adaptive;
  unmountLayers();
});

describe('adaptive streaming', () => {
  it.each(['fastStart', 'balanced', 'highQuality'] as const)(
    'builds hls.js once, with the v4 %s settings and no 720p floor',
    LIVE_TEST,
    async (strategy) => {
      const { mounted, engines } = play(DEMO.seaTurtle, 'hls', { adaptiveStreaming: { strategy } });
      await loaded(mounted);
      const { engine, source } = wrapper(mounted);
      expect(new Set(engines)).toEqual(new Set([engine]));
      expect(engine?.config).toMatchObject(hlsJsConfig(strategy));
      expect(source?.minAutoResolution).toBe('270p');
    },
  );

  it('takes the strategy of the source, else of the player', LIVE_TEST, async () => {
    const { mounted } = play(DEMO.seaTurtle, 'hls', { adaptiveStreaming: { strategy: 'highQuality' } });
    await loaded(mounted);
    expect(wrapper(mounted).engine?.config).toMatchObject(hlsJsConfig('highQuality'));

    mounted.layer.source(DEMO.dog, { sourceTypes: ['hls'], adaptiveStreaming: { strategy: 'fastStart' } });
    await expect.poll(() => wrapper(mounted).engine?.config, LIVE).toMatchObject(hlsJsConfig('fastStart'));
    mounted.layer.source(DEMO.seaTurtle, { sourceTypes: ['hls'], adaptiveStreaming: {} });
    await expect.poll(() => wrapper(mounted).engine?.config, LIVE).toMatchObject(hlsJsConfig('highQuality'));
  });

  it('caps a 640 px player to its size, as v4 did', LIVE_TEST, async () => {
    const { mounted } = play(DEMO.seaTurtle, 'hls');
    await loaded(mounted);
    const hls = wrapper(mounted).engine as Hls;
    await expect.poll(() => hls.autoLevelCapping, LIVE).toBeGreaterThanOrEqual(0);
    expect(hls.levels[hls.autoLevelCapping]?.height).toBeLessThan(720);
  });

  // The layer gives hls.js its settings with the src, so a late feature chunk never rebuilds it
  it.each(['loadstart', 'playing'])('builds hls.js once, with the settings, when the chunk comes at %s', LIVE_TEST, async (event) => {
    const release = holdAdaptive();
    const { mounted, engines } = play(DEMO.seaTurtle, 'hls');
    mounted.media.addEventListener(event, release, { once: true });
    mounted.layer.play();
    await expect.poll(() => settingsButtons(mounted).length, LIVE).toBe(1);
    const playing = mounted.count('timeupdate');
    await expect.poll(() => mounted.count('timeupdate'), LIVE).toBeGreaterThan(playing + 10);
    const { engine, source } = wrapper(mounted);
    expect(new Set(engines)).toEqual(new Set([engine]));
    expect(engine?.config).toMatchObject(hlsJsConfig('balanced'));
    expect(source?.minAutoResolution).toBe('270p');
  });

  it('adds the settings menu with the HLS renditions, once per source, before fullscreen (v4 order)', LIVE_TEST, async () => {
    const { mounted } = play(DEMO.seaTurtle, 'hls', { pictureInPictureToggle: true });
    await loaded(mounted);
    await expect.poll(() => qualityItems(mounted), LIVE).toBe(store(mounted).videoRenditionList.length + 1);
    const [button] = settingsButtons(mounted);
    expect(button?.hidden).toBe(false);
    expect(button?.type).toBe('button');
    expect(button?.textContent?.trim()).toBe('Settings');
    const order = [...mounted.root.querySelectorAll('.video-controls-row :is(.media-settings-button, .media-pip-button, .media-fullscreen-button, .cld-logo)')];
    expect(order.map((control) => control.className.match(/media-settings-button|media-pip-button|media-fullscreen-button|cld-logo/)?.[0])).toEqual([
      'media-pip-button',
      'media-settings-button',
      'media-fullscreen-button',
      'cld-logo',
    ]);

    mounted.layer.source(DEMO.dog, { sourceTypes: ['hls'] });
    // The new source's menu: its setup ran (the module comes through `import()` again)
    await expect.poll(() => qualityItems(mounted), LIVE).toBeGreaterThan(1);
    expect(settingsButtons(mounted)).toHaveLength(1);
  });

  it('opens with the keyboard and picks a quality through the store', LIVE_TEST, async () => {
    const { mounted } = play(DEMO.seaTurtle, 'hls', { controls: true });
    await loaded(mounted);
    await expect.poll(() => qualityItems(mounted), LIVE).toBeGreaterThan(2);
    // The Compat skin shows the control bar once playback starts
    await mounted.media.play();
    const [button] = settingsButtons(mounted) as unknown as [HTMLButtonElement];
    await expect.poll(() => getComputedStyle(button).visibility, LIVE).toBe('visible');
    button.focus();
    await userEvent.keyboard('{Enter}'); // opens the qualities (no audio to choose: one click, as v4), on Auto
    const quality = mounted.root.querySelector('.media-settings-button ~ .media-menu-popup [id$="-quality"]') as HTMLElement;
    await expect.poll(() => quality.hasAttribute('data-open'), LIVE).toBe(true);
    await expect.poll(() => quality.querySelector('[data-highlighted]')?.getAttribute('data-rendition'), LIVE).toBe('auto');
    expect((quality.querySelector('.media-menu-back-item') as HTMLElement).hidden).toBe(true);
    await userEvent.keyboard('{ArrowDown}'); // the lowest rendition
    await userEvent.keyboard('{Enter}');
    const [lowest] = store(mounted).videoRenditionList;
    await expect.poll(() => store(mounted).videoRenditionList.find(({ selected }) => selected)?.id, LIVE).toBe(lowest?.id);
    await userEvent.keyboard('{Escape}');
    await expect.poll(() => document.activeElement, LIVE).toBe(button);
  });

  it('keeps the Settings page while there are qualities and audio tracks to choose', LIVE_TEST, async () => {
    const mounted = mountLayer({ controls: true });
    mounted.layer.source(QUALITIES_AND_LANGUAGES_DASH);
    await loaded(mounted);
    const audio = mounted.root.querySelector('[commandfor$="-audio"]') as HTMLElement;
    await expect.poll(() => audio.hidden, LIVE).toBe(false);
    await mounted.media.play();
    const [button] = settingsButtons(mounted) as unknown as [HTMLButtonElement];
    await expect.poll(() => getComputedStyle(button).visibility, LIVE).toBe('visible');
    button.focus();
    await userEvent.keyboard('{Enter}');
    const popup = mounted.root.querySelector('.media-settings-button ~ .media-menu-popup') as HTMLElement;
    // The Settings page, on Quality
    await expect.poll(() => popup.querySelector('[data-highlighted]')?.getAttribute('commandfor') ?? '', LIVE).toMatch(/-quality$/);
    await userEvent.keyboard('{Enter}'); // into Quality: the way back shows
    const quality = popup.querySelector('[id$="-quality"]') as HTMLElement;
    await expect.poll(() => quality.hasAttribute('data-open'), LIVE).toBe(true);
    expect((quality.querySelector('.media-menu-back-item') as HTMLElement).hidden).toBe(false);
  });

  it('shows every quality whole in a 640x360 player after one click (v4)', LIVE_TEST, async () => {
    const { mounted } = play(DEMO.seaTurtle, 'hls', { controls: true });
    await loaded(mounted);
    await expect.poll(() => qualityItems(mounted), LIVE).toBeGreaterThan(5);
    await mounted.media.play();
    const [button] = settingsButtons(mounted) as unknown as [HTMLButtonElement];
    await expect.poll(() => getComputedStyle(button).visibility, LIVE).toBe('visible');
    await userEvent.click(button); // one click, as v4
    const items = [...mounted.root.querySelectorAll('media-quality-radio-group media-menu-radio-item')];
    const popup = (items[0] as Element).closest('.media-menu-popup') as HTMLElement;
    // Settled: the open animation scales the popup
    await expect
      .poll(() => (items.at(-1) as Element).getBoundingClientRect().bottom <= popup.getBoundingClientRect().bottom, LIVE)
      .toBe(true);
    expect(popup.getBoundingClientRect().top).toBeGreaterThanOrEqual(mounted.root.getBoundingClientRect().top);
  });

  it('adds nothing for a progressive source', LIVE_TEST, async () => {
    const { mounted } = play(DEMO.seaTurtle, 'mp4');
    await loaded(mounted);
    expect(mounted.engine()).toBe('native');
    expect(settingsButtons(mounted)).toHaveLength(0);
  });

  // The chunk loads with the first source that needs it, which can be a later one
  it('sets up for an HLS source after an MP4 one, and removes the menu for the next MP4 source', LIVE_TEST, async () => {
    const { mounted } = play(DEMO.seaTurtle, 'mp4');
    await loaded(mounted);
    expect(settingsButtons(mounted)).toHaveLength(0);

    mounted.layer.source(DEMO.dog, { sourceTypes: ['hls'] });
    await expect.poll(() => qualityItems(mounted), LIVE).toBeGreaterThan(1);
    expect(settingsButtons(mounted)).toHaveLength(1);

    mounted.layer.source(DEMO.seaTurtle, { sourceTypes: ['mp4'] });
    await expect.poll(() => mounted.engine(), LIVE).toBe('native');
    await loaded(mounted);
    expect(settingsButtons(mounted)).toHaveLength(0);
  });

  it('emits qualitychanged with the size of each rendition that plays', LIVE_TEST, async () => {
    const { mounted } = play(DEMO.seaTurtle, 'hls');
    await loaded(mounted);
    await mounted.media.play();
    await expect.poll(() => mounted.count('qualitychanged'), LIVE).toBeGreaterThan(0);
    const [first] = mounted.dataOf('qualitychanged') as Array<{ from: VideoResolution | null; to: VideoResolution }>;
    expect(first?.from).toBeNull();

    const current = (mounted.dataOf('qualitychanged').at(-1) as { to: VideoResolution }).to;
    const other = store(mounted).videoRenditionList.find(({ height }) => height && height !== current.height);
    store(mounted).selectVideoRendition(other?.id ?? '');
    await expect.poll(() => mounted.dataOf('qualitychanged').at(-1), LIVE).toEqual({ from: current, to: expect.objectContaining({ height: other?.height }) });
  });

  it('starts qualitychanged over for the next source, with no size from the previous one', LIVE_TEST, async () => {
    const { mounted } = play(DEMO.seaTurtle, 'hls');
    await loaded(mounted);
    await expect.poll(() => mounted.count('qualitychanged'), LIVE).toBeGreaterThan(0);
    const before = mounted.count('qualitychanged');
    const loadstart = new Promise((resolve) => wrapper(mounted).addEventListener('loadstart', resolve, { once: true }));

    // The two ladders can share sizes: the timing tells a stale event, not its size
    mounted.layer.source(DEMO.dog, { sourceTypes: ['hls'] });
    await loadstart;
    await nextTask();
    expect(mounted.count('qualitychanged')).toBe(before);
    await expect.poll(() => mounted.count('qualitychanged'), LIVE).toBeGreaterThan(before);
    expect(mounted.dataOf('qualitychanged')[before]).toMatchObject({ from: null });
  });

  it('shows the DASH renditions in the menu', LIVE_TEST, async () => {
    const { mounted } = play(DEMO.seaTurtle, 'dash');
    await loaded(mounted);
    expect(mounted.engine()).toBe('dash-video');
    await expect.poll(() => qualityItems(mounted), LIVE).toBeGreaterThan(2);
    expect(settingsButtons(mounted)[0]?.hidden).toBe(false);
  });

  it('mirrors the dash.js audio tracks, early or late, follows a selection and cleans up', LIVE_TEST, async () => {
    const element = document.body.appendChild(document.createElement('dash-video'));
    element.appendChild(Object.assign(document.createElement('video'), { slot: 'media', muted: true }));
    await nextTask();
    const teardown = bridgeDashAudio(element as unknown as DashVideo);
    element.src = MULTI_LANGUAGE_DASH;
    await expect.poll(() => element.audioTracks.length, LIVE).toBeGreaterThan(1);
    const tracks = [...element.audioTracks];
    expect(tracks.filter((track) => track.enabled)).toHaveLength(1);

    // As the store's selectAudioTrack does it
    const next = tracks.find((track) => !track.enabled);
    for (const track of tracks) track.enabled = track === next;
    await expect.poll(() => element.engine.getCurrentTrackFor('audio')?.lang, LIVE).toBe(next?.language);

    teardown();
    expect(element.audioTracks.length).toBe(0);

    // Bridged after dash.js started: the tracks show at once
    const late = bridgeDashAudio(element as unknown as DashVideo);
    expect([...element.audioTracks].map(({ language }) => language)).toEqual(tracks.map(({ language }) => language));
    late();
    element.remove();
  });
});
