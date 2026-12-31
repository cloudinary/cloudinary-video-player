// The v4 layout (FR-040): one control bar under the time slider. Every control that shows fits in the bar, also on a
// narrow player, none covers another, and the focus ring of each stays in the player. The base controls stay on one
// line; with many feature buttons (playlist, menus, download), also while the player floats, the bar wraps, and the big
// play button stays above it. Known limit (log.md, T081 layout): at 15–16rem every feature button takes three lines.
import { afterEach, describe, expect, it } from 'vitest';
import '../../../src/shell/shell.css';
import type { PlayerOptions, SourceOptions } from '../../../src/core/options/types.ts';
import { PlaylistController } from '../../../src/shell/playlist.ts';
import { DEMO, LIVE, LIVE_TEST, type MountedLayer, mountLayer, scroll, unmountLayers } from '../helpers/layer.ts';

let spacer: HTMLElement | undefined;
afterEach(() => {
  unmountLayers();
  spacer?.remove();
  spacer = undefined;
});

it('is black until the layer loads, so the page does not show through before the poster', () => {
  const root = document.body.appendChild(document.createElement('div'));
  root.className = 'cld-video-player';
  root.append(document.createElement('video'));
  expect(getComputedStyle(root).backgroundColor).toBe('rgb(0, 0, 0)');
  root.remove();
  // Then the skin has its own background, and the place of a floating player stays empty
  expect(getComputedStyle(mountLayer().root).backgroundColor).toBe('rgba(0, 0, 0, 0)');
});

/** The focus ring: 2 px offset and 2 px width. */
const FOCUS_RING = 4;

const BASE: PlayerOptions = { controls: true, showJumpControls: true, pictureInPictureToggle: true, playbackRates: [1, 2] };

type Item = SourceOptions & { publicId: string };
const ITEM = {
  publicId: DEMO.dog,
  sourceTypes: ['mp4'],
  title: 'A dog runs on the grass, from one side of the field to the other',
  download: true,
  chapters: { 0: 'One', 3: 'Two' },
  textTracks: { captions: { label: 'English', language: 'en', default: true } },
  videoSources: [{ publicId: DEMO.dog, label: 'Dog', sourceTypes: ['mp4'] }, { publicId: DEMO.seaTurtle, sourceTypes: ['mp4'] }],
} as Item;

const overlaps = (a: DOMRect, b: DOMRect): boolean =>
  a.right > b.left + 0.5 && b.right > a.left + 0.5 && a.bottom > b.top + 0.5 && b.bottom > a.top + 0.5;

/** The shown controls of the bar, each with its box. */
function controlsOf({ root }: MountedLayer): { name: string; rect: DOMRect }[] {
  const all = [...root.querySelectorAll<HTMLElement>('.video-controls-row :is(.media-button, .media-time-group)')];
  return all
    .filter((control) => control.checkVisibility() && !all.some((other) => other !== control && other.contains(control)))
    .map((control) => ({ name: control.getAttribute('aria-label') ?? control.className, rect: control.getBoundingClientRect() }));
}

/**
 * Each control in the bar, in the player with room for its focus ring, and clear of the time slider track and of the
 * other controls (the slider target goes 6 px into the control boxes, above their icons); the time slider in the player; the floating close button and the big play button clear of
 * them.
 */
async function expectFit(mounted: MountedLayer): Promise<void> {
  // Measure the bar at its place: while it shows or hides, it moves by up to 4 px.
  const bottom = mounted.root.querySelector('.video-controls-bottom') as HTMLElement;
  await expect.poll(() => getComputedStyle(bottom).transform, LIVE).toBe('none');
  // The big play button, paused, at its full size: while it shows, it grows from 90%
  const center = mounted.root.querySelector('.video-controls-center') as HTMLElement;
  const play = center.querySelector('.video-controls-center-play') as HTMLElement;
  await expect.poll(() => play.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && new DOMMatrix(getComputedStyle(center).transform).a, LIVE).toBe(1);
  const bar = (mounted.root.querySelector('.video-controls-row') as HTMLElement).getBoundingClientRect();
  const player = (mounted.root.querySelector('media-container') as HTMLElement).getBoundingClientRect();
  const slider = (mounted.root.querySelector('media-time-slider') as HTMLElement).getBoundingClientRect();
  const track = (mounted.root.querySelector('.media-time-slider-track') as HTMLElement).getBoundingClientRect();
  const controls = controlsOf(mounted);
  expect(controls.length).toBeGreaterThan(3);
  expect([slider.top >= player.top, slider.bottom <= player.bottom], 'time slider').toEqual([true, true]);
  // The floating close button and the big play button, while they show
  const others = [...mounted.root.querySelectorAll<HTMLElement>('.cld-floating-close, .video-controls-center-play')]
    .filter((control) => control.checkVisibility({ visibilityProperty: true, opacityProperty: true }))
    .map((control) => ({ name: control.className, rect: control.getBoundingClientRect() }));
  for (const other of others) {
    expect(overlaps(other.rect, slider), other.name).toBe(false);
    for (const { name, rect } of controls) expect(overlaps(rect, other.rect), `${name} / ${other.name}`).toBe(false);
  }
  for (const [index, { name, rect }] of controls.entries()) {
    expect([rect.left >= bar.left - 0.5, rect.right <= bar.right + 0.5, rect.top >= player.top, rect.bottom <= player.bottom + 0.5], name).toEqual([true, true, true, true]);
    // The player clips its content
    expect(Math.min(rect.left - player.left, player.right - rect.right, player.bottom - rect.bottom), `${name} focus ring`).toBeGreaterThanOrEqual(FOCUS_RING - 0.5);
    expect(overlaps(rect, track), name).toBe(false);
    for (const other of controls.slice(index + 1)) expect(overlaps(rect, other.rect), `${name} / ${other.name}`).toBe(false);
  }
}

/** A layer with a playlist of `ITEM`s: every feature button of the control bar. */
async function loadEveryFeature(width: number, options: PlayerOptions = {}): Promise<MountedLayer> {
  const mounted = mountLayer({ ...BASE, chaptersButton: true, ...options });
  mounted.root.style.width = `${width}px`;
  const { layer } = mounted;
  const playlist = new PlaylistController({ player: null, load: (item: Item) => layer.source(item.publicId, item), created: () => {} }, {});
  layer.attachPlaylist(playlist);
  playlist.ready([ITEM, { ...ITEM, publicId: DEMO.seaTurtle }]);
  await expect.poll(() => mounted.media.readyState, LIVE).toBeGreaterThanOrEqual(HTMLMediaElement.HAVE_METADATA);
  const buttons = '.cld-playlist-next, .cld-download-button, .cld-source-switcher-button, .media-chapters-button, .media-captions-button, .cld-logo';
  await expect.poll(() => mounted.root.querySelectorAll(buttons).length, LIVE).toBe(6);
  return mounted;
}

describe('layout', () => {
  for (const width of [640, 320, 240]) {
    it(`keeps the base controls on one line in the control bar at ${width} px`, LIVE_TEST, async () => {
      const mounted = mountLayer(BASE);
      mounted.root.style.width = `${width}px`;
      mounted.layer.source(DEMO.seaTurtle, { sourceTypes: ['mp4'] });
      await mounted.media.play();
      // Started (the bar shows from then on)
      await expect.poll(() => mounted.media.currentTime, LIVE).toBeGreaterThan(0);
      mounted.media.pause();
      await expect.poll(() => mounted.root.querySelector('.media-playback-rate-button'), LIVE).not.toBeNull();

      await expectFit(mounted);
      expect(new Set(controlsOf(mounted).map(({ rect }) => Math.round(rect.top + rect.height / 2))).size).toBe(1);
    });
  }

  // From 360 px down, the two lines would reach the big play button at the center: it moves up, only while the bar
  // shows (before the first play, the bar is hidden)
  for (const width of [640, 360, 320]) {
    it(`wraps the control bar with every feature button at ${width} px [qa:VIDEO-21422/phone-bar-every-control-tappable risk:medium]`, LIVE_TEST, async () => {
      const mounted = await loadEveryFeature(width);
      const player = (mounted.root.querySelector('media-container') as HTMLElement).getBoundingClientRect();
      const play = mounted.root.querySelector('.video-controls-center-play') as HTMLElement;
      const middle = (rect: DOMRect): number => Math.round(rect.top + rect.height / 2);
      await expect.poll(() => middle(play.getBoundingClientRect()), LIVE).toBe(middle(player));

      mounted.media.muted = true;
      await mounted.media.play();
      // Started (the bar shows from then on)
      await expect.poll(() => mounted.media.currentTime, LIVE).toBeGreaterThan(0);
      mounted.media.pause();
      await expectFit(mounted);
    });
  }

  it('wraps the control bar with every feature button while the player floats', LIVE_TEST, async () => {
    spacer = Object.assign(document.createElement('div'), { style: `height: ${2 * window.innerHeight}px` });
    document.body.prepend(spacer);
    const mounted = await loadEveryFeature(640, { floatingWhenNotVisible: 'right' });
    await scroll(mounted, true);
    await mounted.media.play();
    await scroll(mounted, false);
    await expect.poll(() => mounted.root.classList.contains('cld-floating'), LIVE).toBe(true);
    mounted.media.pause();
    await expectFit(mounted);
    // The title bar is the full width of the player: its text ends before the close button
    const close = (mounted.root.querySelector('.cld-floating-close') as HTMLElement).getBoundingClientRect();
    const title = (mounted.root.querySelector('.cld-title-bar-title') as HTMLElement).getBoundingClientRect();
    expect(overlaps(title, close), 'title / close').toBe(false);
  });
});

// One layout for every player (Video.js 10): full width, a 16:9 box until the video gives its ratio.
describe('the player box', () => {
  const loaded = (media: HTMLVideoElement): Promise<void> => expect.poll(() => media.readyState >= HTMLMediaElement.HAVE_METADATA, LIVE).toBe(true);

  it('[qa:VIDEO-21423/aspect-ratio-box-kept-after-load risk:high] aspectRatio 1:1 keeps a square box after loadedmetadata', LIVE_TEST, async () => {
    const mounted = mountLayer({ aspectRatio: '1:1' });
    mounted.layer.source(DEMO.seaTurtle, { sourceTypes: ['mp4'] });
    await loaded(mounted.media);
    expect(mounted.media.videoWidth).not.toBe(mounted.media.videoHeight);
    const { width, height } = mounted.root.getBoundingClientRect();
    expect(height).toBe(width);
  });

  it('[qa:VIDEO-21423/docs-interaction-area risk:low] a player in a centered flex container has a visible size', () => {
    const mounted = mountLayer();
    const flex = document.body.appendChild(document.createElement('div'));
    flex.style.cssText = 'display: flex; justify-content: center; align-items: center; width: 800px';
    mounted.root.style.width = '';
    flex.append(mounted.root);
    expect(mounted.root.getBoundingClientRect()).toMatchObject({ width: 800, height: 450 });
    flex.remove();
  });

  it('[qa:VIDEO-21423/docs-audio risk:medium] an audio source keeps a 16:9 box with the waveform poster', LIVE_TEST, async () => {
    const mounted = mountLayer();
    mounted.layer.source(DEMO.dog, { sourceTypes: ['audio'] });
    await mounted.media.play();
    mounted.media.pause();
    expect(mounted.layer.state.currentPoster).toContain('/fl_waveform/');
    expect(mounted.root.getBoundingClientRect()).toMatchObject({ width: 640, height: 360 });
  });
});
