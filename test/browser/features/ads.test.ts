// Ads (T103–T105, R-04, US5) on the real layer with live `demo` media and a fake `google.ima`: the tests drive the IMA
// events. No request goes to Google.
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { PlayerEventName } from '../../../src/core/events.ts';
import type { AdOptions, PlayerOptions } from '../../../src/core/options/types.ts';
import { PlaylistController } from '../../../src/shell/playlist.ts';
import { DEMO, LIVE, LIVE_TEST, type MountedLayer, mountLayer, nameOf, scroll, unmountLayers } from '../helpers/layer.ts';

const TAG = 'https://ads.example/vast.xml';
const AD_EVENTS: ReadonlySet<PlayerEventName> = new Set(['adstart', 'adend', 'ads-ad-started', 'adserror', 'adtimeout']);

type Listener = (event: unknown) => void;

/** One fake SDK for the file: the ads chunk keeps the first `google.ima` it finds. */
const fake = {
  calls: [] as string[],
  loader: {} as Record<string, Listener>,
  manager: {} as Record<string, Listener>,
  cues: [] as number[],
  custom: false,
  // IMA's area, as `<width>x<height>`
  sizes: [] as string[],
};

const manager = {
  addEventListener: (type: string, listener: Listener) => (fake.manager[type] = listener),
  getCuePoints: () => fake.cues,
  init: () => fake.calls.push('init'),
  start: () => fake.calls.push('start'),
  pause: () => fake.calls.push('pause'),
  resume: () => fake.calls.push('resume'),
  resize: (width: number, height: number) => fake.sizes.push(`${width}x${height}`),
  setVolume: (volume: number) => fake.calls.push(`volume ${volume}`),
  isCustomPlaybackUsed: () => fake.custom,
  destroy: () => fake.calls.push('manager.destroy'),
};

(window as unknown as { google: unknown }).google = {
  ima: {
    settings: { setLocale: (locale: string) => fake.calls.push(`locale ${locale}`) },
    AdDisplayContainer: class {
      initialize = (): number => fake.calls.push('initialize');
      destroy = (): number => fake.calls.push('display.destroy');
    },
    AdsLoader: class {
      addEventListener = (type: string, listener: Listener): Listener => (fake.loader[type] = listener);
      requestAds = (request: { adTagUrl: string }): number => fake.calls.push(`requestAds ${request.adTagUrl}`);
      contentComplete = (): number => fake.calls.push('contentComplete');
      destroy = (): number => fake.calls.push('loader.destroy');
    },
    AdsRequest: class {
      setAdWillAutoPlay = (): void => {};
      setAdWillPlayMuted = (): void => {};
    },
    AdsRenderingSettings: class {},
    AdsManagerLoadedEvent: { Type: { ADS_MANAGER_LOADED: 'adsManagerLoaded' } },
    AdErrorEvent: { Type: { AD_ERROR: 'adError' } },
    AdEvent: {
      Type: {
        CONTENT_PAUSE_REQUESTED: 'contentPauseRequested',
        CONTENT_RESUME_REQUESTED: 'contentResumeRequested',
        LOADED: 'loaded',
        STARTED: 'start',
        PAUSED: 'pause',
        RESUMED: 'resume',
        ALL_ADS_COMPLETED: 'allAdsCompleted',
      },
    },
    UiElements: { AD_ATTRIBUTION: 'adAttribution', COUNTDOWN: 'countdown' },
    ViewMode: { NORMAL: 'normal' },
  },
};

/** The ad tag answers: an ads manager with these cue points (none: a VAST pre-roll; -1: a post-roll). */
const load = (cues: number[]): void => {
  fake.cues = cues;
  fake.loader.adsManagerLoaded?.({ getAdsManager: () => manager });
};
const fire = (type: string): void => fake.manager[type]?.({});
const adError = { getError: () => ({ getErrorCode: () => 1009, getMessage: () => 'No ads' }) };

/** A player with the controls and ads on `sea_turtle` (MP4), and the ad request sent. */
async function withAds(ads: AdOptions = {}, controls = true, options: PlayerOptions = {}): Promise<MountedLayer> {
  const mounted = mountLayer({ controls, ads: { adTagUrl: TAG, ...ads }, ...options });
  mounted.layer.source(DEMO.seaTurtle, { sourceTypes: ['mp4'] });
  await expect.poll(() => fake.calls).toContain(`requestAds ${TAG}`);
  return mounted;
}

/** The public ad events and the play events, in order. */
const PLAY_EVENTS: ReadonlySet<PlayerEventName> = new Set(['play', 'pause', 'ended']);
const story = ({ emitted }: MountedLayer): PlayerEventName[] =>
  emitted.filter(({ type }) => AD_EVENTS.has(type) || PLAY_EVENTS.has(type)).map(({ type }) => type);

const host = ({ root }: MountedLayer): HTMLElement | null => root.querySelector('.cld-ads');

/** The ad bar's buttons, by their names. */
const barNames = ({ root }: MountedLayer): string[] => [...root.querySelectorAll('.cld-ads-bar > button')].map(nameOf);
const barButton = ({ root }: MountedLayer, name: 'pause' | 'mute'): HTMLButtonElement =>
  root.querySelector(`.cld-ads-${name}`) as HTMLButtonElement;

/** The parts of the player that the keyboard cannot reach: every part beside the ad host, and the container. */
const held = ({ root }: MountedLayer): [boolean, number] => {
  const container = root.querySelector('media-container') as HTMLElement;
  const others = [...container.children].filter((element) => !element.classList.contains('cld-ads')) as HTMLElement[];
  return [others.every((element) => element.inert), container.tabIndex];
};

/** A pre-roll break that IMA has started. */
async function inBreak(mounted: MountedLayer): Promise<void> {
  void mounted.media.play().catch(() => {});
  load([0]);
  await expect.poll(() => fake.calls).toContain('start');
  fire('contentPauseRequested');
  fire('start');
}

/** IMA starts a non-linear ad over the playing content, shown `seconds` (its minimum suggested duration). */
async function withOverlay(mounted: MountedLayer, seconds: number): Promise<void> {
  void mounted.media.play().catch(() => {});
  load([]);
  await expect.poll(() => fake.calls).toContain('start');
  loadNonLinear(seconds);
  fire('start');
}

const loadNonLinear = (seconds: number): void =>
  fake.manager.loaded?.({ getAd: () => ({ isLinear: () => false, getMinSuggestedDuration: () => seconds }) });

const size = (element: HTMLElement): string => `${element.clientWidth}x${element.clientHeight}`;

beforeEach(() => {
  Object.assign(fake, { calls: [], loader: {}, manager: {}, cues: [], custom: false, sizes: [] });
});

afterEach(() => {
  unmountLayers();
  vi.restoreAllMocks();
});

it('holds a play that comes before the ads chunk loads, plays the pre-roll, then the content', LIVE_TEST, async () => {
  const mounted = mountLayer({ ads: { adTagUrl: TAG } });
  const { layer, media } = mounted;
  layer.source(DEMO.seaTurtle, { sourceTypes: ['mp4'] });
  layer.play();
  await expect.poll(() => fake.calls).toContain(`requestAds ${TAG}`);
  load([]);
  expect(fake.calls).toEqual(['locale en', `requestAds ${TAG}`, 'initialize', 'init', 'volume 0', 'start']);

  fire('contentPauseRequested');
  fire('start');
  expect([media.paused, host(mounted)?.hidden, story(mounted)]).toEqual([true, false, ['adstart', 'ads-ad-started']]);

  fire('contentResumeRequested');
  fire('allAdsCompleted');
  // The time can be above 0 from the moment before the hold: the `play` event tells that the content plays
  await expect.poll(() => story(mounted), LIVE).toEqual(['adstart', 'ads-ad-started', 'adend', 'play']);
  await expect.poll(() => media.currentTime, LIVE).toBeGreaterThan(0);
  expect(host(mounted)?.hidden).toBe(true);
});

it('keeps the scroll control of `autoplayMode: "on-scroll"` through a pre-roll', LIVE_TEST, async () => {
  const spacer = Object.assign(document.createElement('div'), { style: `height: ${2 * window.innerHeight}px` });
  document.body.prepend(spacer);
  try {
    const mounted = await withAds({ prerollTimeout: 60_000 }, true, { autoplayMode: 'on-scroll' });
    const { media } = mounted;
    mounted.root.style.width = '320px';
    await expect.poll(() => media.readyState, LIVE).toBeGreaterThanOrEqual(HTMLMediaElement.HAVE_METADATA);
    // The scroll plays it, and the gate holds it for the pre-roll
    await scroll(mounted, true);
    load([0]);
    await expect.poll(() => fake.calls, LIVE).toContain('start');
    fire('contentPauseRequested');
    fire('contentResumeRequested');
    await expect.poll(() => media.currentTime, LIVE).toBeGreaterThan(0);
    await scroll(mounted, false);
    expect(media.paused).toBe(true);
    await scroll(mounted, true);
    expect(media.paused).toBe(false);
  } finally {
    spacer.remove();
    window.scrollTo(0, 0);
  }
});

it('pauses the content after the pre-roll when the player went out of view meanwhile (`on-scroll`)', LIVE_TEST, async () => {
  const spacer = Object.assign(document.createElement('div'), { style: `height: ${2 * window.innerHeight}px` });
  document.body.prepend(spacer);
  try {
    const mounted = await withAds({ prerollTimeout: 60_000 }, true, { autoplayMode: 'on-scroll' });
    mounted.root.style.width = '320px';
    await expect.poll(() => mounted.media.readyState, LIVE).toBeGreaterThanOrEqual(HTMLMediaElement.HAVE_METADATA);
    await scroll(mounted, true);
    load([0]);
    await expect.poll(() => fake.calls, LIVE).toContain('start');
    fire('contentPauseRequested');
    await scroll(mounted, false);
    fire('contentResumeRequested');
    await expect.poll(() => story(mounted), LIVE).toEqual(['adstart', 'adend', 'play', 'pause']);
  } finally {
    spacer.remove();
    window.scrollTo(0, 0);
  }
});

it('calls IMA in the user gesture: a click on the player initializes it, and `play()` starts the loaded pre-roll', async () => {
  const mounted = await withAds();
  load([0]);
  mounted.layer.videojs.dispatchEvent(new MouseEvent('click'));
  expect(fake.calls.slice(-1)).toEqual(['initialize']);
  mounted.layer.play();
  expect(fake.calls.slice(-3)).toEqual(['init', 'volume 0', 'start']);
});

it('keeps the content under a mid-roll: its media events are not public, and a play during the ad is paused again', LIVE_TEST, async () => {
  const mounted = await withAds();
  const { media } = mounted;
  load([30]);
  expect(fake.calls.at(-1)).toBe('start');
  await media.play();
  await expect.poll(() => media.currentTime, LIVE).toBeGreaterThan(0);

  fire('contentPauseRequested');
  expect(media.paused).toBe(true);
  await media.play().catch(() => {});
  await expect.poll(() => media.paused).toBe(true);

  fire('contentResumeRequested');
  await expect.poll(() => story(mounted)).toEqual(['play', 'adstart', 'adend', 'play']);
});

it('plays the content when the pre-roll does not come in `prerollTimeout`, and drops the ads that come later (v4)', LIVE_TEST, async () => {
  const mounted = await withAds({ prerollTimeout: 300 });
  void mounted.media.play().catch(() => {});
  // Well before the default 5 s
  await expect.poll(() => story(mounted), { timeout: 2000 }).toEqual(['adtimeout', 'play']);

  load([0]);
  expect([fake.calls.includes('start'), fake.calls.includes('manager.destroy'), host(mounted)]).toEqual([false, true, null]);
});

it('reports an ad error and plays the held content', LIVE_TEST, async () => {
  const mounted = await withAds();
  void mounted.media.play().catch(() => {});
  fake.loader.adError?.(adError);
  await expect.poll(() => story(mounted), LIVE).toEqual(['adserror', 'play']);
  expect([mounted.dataOf('adserror'), host(mounted)]).toEqual([[{ code: 1009, message: 'No ads' }], null]);
});

it('delays the public `ended` until the post-roll ends', LIVE_TEST, async () => {
  const mounted = await withAds();
  const { media } = mounted;
  load([-1]);
  await media.play();
  media.currentTime = media.duration - 0.3;
  await expect.poll(() => fake.calls, LIVE).toContain('contentComplete');
  expect(story(mounted)).toEqual(['play', 'pause']);

  fire('contentPauseRequested');
  fire('contentResumeRequested');
  fire('allAdsCompleted');
  await expect.poll(() => story(mounted)).toEqual(['play', 'pause', 'adstart', 'adend', 'ended']);
});

it('auto-advances a playlist after the post-roll', LIVE_TEST, async () => {
  const mounted = await withAds();
  const { layer, media } = mounted;
  const playlist = new PlaylistController(
    {
      player: null,
      load: (item, play) => {
        layer.source(item.publicId, item);
        if (play) layer.play();
      },
      created: () => {},
    },
    { autoAdvance: 0 },
  );
  layer.attachPlaylist(playlist);
  playlist.ready([
    { publicId: DEMO.seaTurtle, sourceTypes: ['mp4'] },
    { publicId: DEMO.dog, sourceTypes: ['mp4'] },
  ]);
  load([-1]);
  await media.play();
  media.currentTime = media.duration - 0.3;
  await expect.poll(() => fake.calls, LIVE).toContain('contentComplete');
  expect(layer.state.currentPublicId).toBe(DEMO.seaTurtle);

  fire('contentPauseRequested');
  fire('contentResumeRequested');
  await expect.poll(() => layer.state.currentPublicId).toBe(DEMO.dog);
});

it('sends the public `ended` after `postrollTimeout` when the post-roll does not come', LIVE_TEST, async () => {
  const mounted = await withAds({ postrollTimeout: 300 });
  const { media } = mounted;
  load([-1]);
  await media.play();
  media.currentTime = media.duration - 0.3;
  await expect.poll(() => fake.calls, LIVE).toContain('contentComplete');
  // Well before the default 5 s
  await expect.poll(() => story(mounted), { timeout: 2000 }).toEqual(['play', 'pause', 'adtimeout', 'ended']);
});

it('leaves the content at its end after a post-roll that comes after `postrollTimeout`', LIVE_TEST, async () => {
  const mounted = await withAds({ postrollTimeout: 300 });
  const { media } = mounted;
  load([-1]);
  await media.play();
  media.currentTime = media.duration - 0.3;
  await expect.poll(() => story(mounted), LIVE).toContain('ended');

  fire('contentPauseRequested');
  fire('contentResumeRequested');
  expect([media.ended, media.paused, story(mounted).slice(-3)]).toEqual([true, true, ['ended', 'adstart', 'adend']]);
});

it('plays the content on after a break in a replay', LIVE_TEST, async () => {
  const mounted = await withAds();
  const { media } = mounted;
  load([30]);
  await media.play();
  media.currentTime = media.duration - 0.3;
  await expect.poll(() => story(mounted), LIVE).toContain('ended');

  await media.play();
  fire('contentPauseRequested');
  fire('contentResumeRequested');
  await expect.poll(() => media.currentTime, LIVE).toBeGreaterThan(0.5);
  expect(media.paused).toBe(false);
});

it('ends the ads with a source change after they started: the next source plays at once (v4: ads once per page)', LIVE_TEST, async () => {
  const mounted = await withAds();
  const { layer, media } = mounted;
  void media.play().catch(() => {});
  load([0]);
  await expect.poll(() => fake.calls).toContain('start');
  fire('contentPauseRequested');

  layer.source(DEMO.dog, { sourceTypes: ['mp4'] });
  expect([fake.calls.includes('manager.destroy'), host(mounted)]).toEqual([true, null]);
  layer.play();
  await expect.poll(() => media.currentTime, LIVE).toBeGreaterThan(0);
  expect([layer.state.currentPublicId, story(mounted).filter((type) => AD_EVENTS.has(type))]).toEqual([DEMO.dog, ['adstart', 'adend']]);
});

it('removes the ads on dispose during an ad', async () => {
  const mounted = await withAds();
  void mounted.media.play().catch(() => {});
  load([0]);
  await expect.poll(() => fake.calls).toContain('start');
  fire('contentPauseRequested');
  mounted.layer.dispose();
  expect(fake.calls.slice(-3)).toEqual(['manager.destroy', 'loader.destroy', 'display.destroy']);
});

it('iPhone: lets the ad play in the content `<video>` and hides its media events and `ended`', LIVE_TEST, async () => {
  const mounted = await withAds();
  const { media } = mounted;
  fake.custom = true;
  void media.play().catch(() => {});
  load([0]);
  await expect.poll(() => fake.calls).toContain('start');
  fire('contentPauseRequested');
  await media.play();
  media.dispatchEvent(new Event('ended'));
  expect([media.paused, fake.calls.includes('contentComplete'), story(mounted)]).toEqual([false, false, ['adstart']]);
});

it('shows the ad bar during a break: pause and mute act on the ad, and follow IMA and the media', async () => {
  const mounted = await withAds();
  await inBreak(mounted);
  expect([host(mounted)?.hidden, barNames(mounted)]).toEqual([false, ['Pause', 'Unmute']]);

  barButton(mounted, 'pause').click();
  expect(fake.calls.at(-1)).toBe('pause');
  fire('pause');
  expect(barNames(mounted)).toEqual(['Play', 'Unmute']);
  barButton(mounted, 'pause').click();
  expect(fake.calls.at(-1)).toBe('resume');
  fire('resume');
  expect(barNames(mounted)[0]).toBe('Pause');
  // IMA pauses the ad by itself (a click on the ad), and each ad of a pod starts playing
  fire('pause');
  fire('start');
  expect(barNames(mounted)[0]).toBe('Pause');

  barButton(mounted, 'mute').click();
  expect(mounted.media.muted).toBe(false);
  await expect.poll(() => barNames(mounted)[1]).toBe('Mute');
  expect(fake.calls.at(-1)).toBe(`volume ${mounted.media.volume}`);
  mounted.media.muted = true;
  await expect.poll(() => barNames(mounted)[1]).toBe('Unmute');
});

it('keeps the keyboard in the ad bar during a break, and gives the focus back after it', async () => {
  const mounted = await withAds();
  // Video.js focuses the container on a click on the video; the control bar is out of the tab order until the first play
  const container = mounted.root.querySelector('media-container') as HTMLElement;
  container.focus();
  await inBreak(mounted);
  expect([document.activeElement, held(mounted)]).toEqual([barButton(mounted, 'pause'), [true, -1]]);

  // The player's hotkeys do not act behind the bar (`m`: mute)
  barButton(mounted, 'pause').dispatchEvent(new KeyboardEvent('keydown', { key: 'm', bubbles: true, composed: true }));
  expect(mounted.media.muted).toBe(true);

  fire('contentResumeRequested');
  expect([document.activeElement, held(mounted), host(mounted)?.hidden]).toEqual([container, [false, 0], true]);
});

it('[qa:VIDEO-21423/no-controls-after-ad risk:low] keeps a player without controls out of the tab order after a break', async () => {
  const mounted = await withAds({}, false);
  await inBreak(mounted);
  fire('contentResumeRequested');
  expect(held(mounted)).toEqual([false, -1]);
});

it('leaves the focus on the page when it was not in the player', async () => {
  const mounted = await withAds();
  const field = document.body.appendChild(document.createElement('input'));
  try {
    field.focus();
    await inBreak(mounted);
    expect([document.activeElement, held(mounted)]).toEqual([field, [true, -1]]);
  } finally {
    field.remove();
  }
});

it('frees the player when a break ends with a source change or a dispose', async () => {
  const mounted = await withAds();
  await inBreak(mounted);
  mounted.layer.source(DEMO.dog, { sourceTypes: ['mp4'] });
  expect([host(mounted), held(mounted)]).toEqual([null, [false, 0]]);

  const other = await withAds();
  await inBreak(other);
  other.layer.dispose();
  expect(other.media.inert).toBe(false);
});

it('shows a non-linear ad in a band of a third over the playing content, until its minimum suggested duration', LIVE_TEST, async () => {
  const mounted = await withAds({ prerollTimeout: 300 });
  const container = mounted.root.querySelector('media-container') as HTMLElement;
  await withOverlay(mounted, 1);
  const band = host(mounted) as HTMLElement;
  // No bar, and the rest of the player stays the player's
  expect([band.hidden, barButton(mounted, 'pause').checkVisibility(), held(mounted), fake.sizes.at(-1)]).toEqual([false, false, [false, 0], size(band)]);
  expect(Math.abs(band.clientHeight - container.clientHeight / 3)).toBeLessThan(1);
  await expect.poll(() => mounted.media.currentTime, LIVE).toBeGreaterThan(0);

  // IMA takes the ad away then, with no event
  await expect.poll(() => band.hidden, { timeout: 3000 }).toBe(true);
  expect([band.hasAttribute('data-overlay'), fake.sizes.at(-1), story(mounted)]).toEqual([false, size(container), ['ads-ad-started', 'play']]);
});

it('ends a non-linear ad at a linear break, which takes the whole player, and at the end of the ads', async () => {
  const mounted = await withAds();
  await withOverlay(mounted, 60);
  fire('contentPauseRequested');
  const container = mounted.root.querySelector('media-container') as HTMLElement;
  const band = host(mounted) as HTMLElement;
  expect([band.hidden, band.hasAttribute('data-overlay'), held(mounted), fake.sizes.at(-1)]).toEqual([false, false, [true, -1], size(container)]);

  fire('contentResumeRequested');
  loadNonLinear(60);
  fire('allAdsCompleted');
  expect([band.hidden, band.hasAttribute('data-overlay')]).toEqual([true, false]);
});
