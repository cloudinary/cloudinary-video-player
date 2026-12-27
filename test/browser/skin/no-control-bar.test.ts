// `controlBar: false`: no control bar, only the center play button, which is then the pause button too.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { PlayerOptions } from '../../../src/core/options/types.ts';
import { DEMO, LIVE, LIVE_TEST, type MountedLayer, mountLayer, unmountLayers } from '../helpers/layer.ts';

afterEach(() => {
  unmountLayers();
  vi.restoreAllMocks();
});

const find = ({ root }: MountedLayer, selector: string): HTMLElement => root.querySelector(selector) as HTMLElement;
const bar = (mounted: MountedLayer): HTMLElement => find(mounted, '.video-controls-bottom');
const button = (mounted: MountedLayer): HTMLElement => find(mounted, '.video-controls-center-play');
const displayed = (element: HTMLElement): boolean => getComputedStyle(element).display !== 'none';
/** The opacity of the center controls: 0 when the viewer is inactive. */
const opacity = (mounted: MountedLayer): string => getComputedStyle(find(mounted, '.video-controls-center')).opacity;

/** A playing layer with the controls and no control bar. */
async function playing(options: PlayerOptions = {}, sourceOptions = {}): Promise<MountedLayer> {
  const mounted = mountLayer({ controls: true, controlBar: false, loop: true, ...options });
  mounted.layer.source(DEMO.seaTurtle, { sourceTypes: ['mp4'], ...sourceOptions });
  await mounted.layer.play();
  await expect.poll(() => mounted.media.currentTime, LIVE).toBeGreaterThan(0);
  return mounted;
}

describe('controlBar: false', () => {
  it.each(['dark', 'light'] as const)('hides the bar; the center button pauses and plays (%s skin)', LIVE_TEST, async (skin) => {
    const mounted = await playing({ skin });
    expect(displayed(bar(mounted))).toBe(false);
    await expect.poll(() => displayed(button(mounted)), LIVE).toBe(true);
    // From pause, where the button shows: during play it takes no click once it has faded out
    mounted.layer.pause();
    await expect.poll(() => button(mounted).ariaLabel, LIVE).toBe('Play');
    await userEvent.click(button(mounted));
    await expect.poll(() => button(mounted).ariaLabel, LIVE).toBe('Pause');
    expect(mounted.media.paused).toBe(false);
    await userEvent.click(button(mounted));
    await expect.poll(() => mounted.media.paused, LIVE).toBe(true);
  });

  it('fades the button out during play and shows it while paused', LIVE_TEST, async () => {
    const mounted = await playing();
    await expect.poll(() => opacity(mounted), LIVE).toBe('0');
    mounted.layer.pause();
    await expect.poll(() => opacity(mounted), LIVE).toBe('1');
  });

  it('has two Tab stops: the player and the button', LIVE_TEST, async () => {
    const mounted = await playing();
    const before = document.createElement('button');
    const after = document.createElement('button');
    mounted.root.before(before);
    mounted.root.after(after);
    before.focus();
    const stops: Array<Element | null> = [];
    while (document.activeElement !== after && stops.length < 10) {
      await userEvent.tab();
      stops.push(document.activeElement);
    }
    before.remove();
    after.remove();
    expect(stops).toEqual([find(mounted, 'media-container'), button(mounted), after]);
  });

  it('keeps the keys and the click on the video', LIVE_TEST, async () => {
    const mounted = await playing();
    find(mounted, 'media-container').focus();
    await userEvent.keyboard('k');
    await expect.poll(() => mounted.media.paused, LIVE).toBe(true);
    await userEvent.keyboard('m');
    await expect.poll(() => mounted.media.muted, LIVE).toBe(false);
    await userEvent.click(mounted.media, { position: { x: 320, y: 40 } });
    await expect.poll(() => mounted.media.paused, LIVE).toBe(false);
  });

  it('keeps the keyboard focus on the button while the source buffers', async () => {
    const mounted = mountLayer({ controls: true, controlBar: false });
    const buffering = find(mounted, '.video-controls-buffering');
    // After the first render, which sets the attribute from the state
    await expect.poll(() => opacity(mounted)).toBe('1');
    buffering.setAttribute('data-visible', '');
    await expect.poll(() => opacity(mounted)).toBe('0');
    // A tap goes to the player, not to the hidden button
    expect(getComputedStyle(find(mounted, '.video-controls-center')).pointerEvents).toBe('none');
    buffering.removeAttribute('data-visible');
    await userEvent.tab();
    button(mounted).focus();
    buffering.setAttribute('data-visible', '');
    await expect.poll(() => opacity(mounted)).toBe('1');
    expect(document.activeElement).toBe(button(mounted));
    expect(getComputedStyle(find(mounted, '.media-play-button-play-icon')).opacity).toBe('0');
    // The spinner is behind the button
    await expect.poll(() => getComputedStyle(button(mounted)).backgroundColor).toBe('rgba(0, 0, 0, 0)');
  });

  it('keeps the bottom captions in place while the controls show', async () => {
    const offset = (controlBar: boolean): string => {
      const mounted = mountLayer({ controls: true, controlBar });
      const container = find(mounted, 'media-container');
      const style = (): string => getComputedStyle(container).getPropertyValue('--media-caption-track-y');
      container.removeAttribute('data-controls-visible');
      const hidden = style();
      container.setAttribute('data-controls-visible', '');
      return hidden === style() ? 'same' : 'moves';
    };
    expect([offset(false), offset(true)]).toEqual(['same', 'moves']);
  });

  it('keeps bottom captions at the edge and draws no scrim, as there is no bar', () => {
    const look = (controlBar: boolean): string[] => {
      const mounted = mountLayer({ controls: true, controlBar });
      const captions = Object.assign(document.createElement('div'), { className: 'cld-captions' });
      captions.dataset.y = 'bottom';
      find(mounted, 'media-controls').before(captions);
      return [getComputedStyle(captions).transform, getComputedStyle(find(mounted, '.video-controls-backdrop')).backgroundImage];
    };
    expect(look(false)).toEqual(['none', 'none']);
    expect(look(true)).toEqual([expect.stringMatching(/^matrix/), expect.stringMatching(/^linear-gradient/)]);
  });

  it('makes the button at least 64 px on a narrow player, and does not change it otherwise', () => {
    const width = (controlBar: boolean, player: number): number => {
      const mounted = mountLayer({ controls: true, controlBar });
      mounted.root.style.width = `${player}px`;
      return button(mounted).offsetWidth;
    };
    expect([width(false, 248), width(true, 248)]).toEqual([64, 40]);
    expect(width(false, 640)).toBe(width(true, 640));
  });

  it("bigPlayButton: false removes the button, and 'init' hides it once the source starts", LIVE_TEST, async () => {
    expect(button(mountLayer({ controls: true, controlBar: false, bigPlayButton: false }))).toBeNull();
    const mounted = mountLayer({ controls: true, controlBar: false, bigPlayButton: 'init' });
    expect(displayed(button(mounted))).toBe(true);
    mounted.layer.source(DEMO.seaTurtle, { sourceTypes: ['mp4'] });
    mounted.layer.play();
    await expect.poll(() => displayed(button(mounted)), LIVE).toBe(false);
  });

  it('controls: false hides the button too', () => {
    const mounted = mountLayer({ controlBar: false });
    expect(button(mounted).checkVisibility()).toBe(false);
    mounted.layer.setControls(true);
    expect([button(mounted).checkVisibility(), bar(mounted).checkVisibility()]).toEqual([true, false]);
  });

  it('loads no feature that is only in the bar, and no feature fails', LIVE_TEST, async () => {
    const reported = vi.spyOn(window, 'reportError').mockImplementation(() => {});
    const mounted = await playing({
      title: 'Sea turtle', download: true, playbackRates: [1, 2], showLogo: true, aiHighlightsGraph: true, chaptersButton: true,
      videoSources: [{ publicId: 'sea_turtle', label: 'One' }, { publicId: 'dog', label: 'Two' }],
    }, { sourceTypes: ['hls'], chapters: { 0: 'Start', 5: 'Middle' } });
    // The title loads and shows; the settings menu loads for its events and stays in the hidden bar
    await expect.poll(() => mounted.root.querySelector('.cld-title-bar')?.checkVisibility(), LIVE).toBe(true);
    await expect.poll(() => mounted.root.querySelector('.media-settings-button'), LIVE).not.toBeNull();
    expect(find(mounted, '.media-settings-button').checkVisibility()).toBe(false);
    expect(mounted.root.querySelectorAll('.cld-download-button, .cld-logo, .media-playback-rate-button, .cld-source-switcher')).toHaveLength(0);
    expect(reported).not.toHaveBeenCalled();
  });

  it('true is the default: the bar shows, and the center button hides during play', LIVE_TEST, async () => {
    const mounted = await playing({ controlBar: true });
    expect([displayed(bar(mounted)), displayed(button(mounted))]).toEqual([true, false]);
    expect(mounted.root.querySelectorAll('media-fullscreen-button')).toHaveLength(1);
  });
});
