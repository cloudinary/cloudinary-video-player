// Keyboard and names per control (T091, T092): the tab order, the names, the focus ring, and the controls work from
// the keyboard. The speed menu, the jump buttons and the context menu have their own keyboard tests.
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { DEMO, LIVE, LIVE_TEST, type MountedLayer, mountLayer, nameOf, unmountLayers } from '../helpers/layer.ts';

let before: HTMLButtonElement | undefined;

afterEach(() => {
  unmountLayers();
  before?.remove();
});

/** A layer with every base control, started and paused, so all of them show. */
async function startAll(options = {}): Promise<MountedLayer> {
  const mounted = mountLayer({ controls: true, showJumpControls: true, pictureInPictureToggle: true, playbackRates: [1, 2], ...options });
  mounted.layer.source(DEMO.seaTurtle, { sourceTypes: ['mp4'] });
  await mounted.media.play();
  // Paused at 0:00 counts as not started, which hides the control bar (Firefox can pause before the first frame)
  await expect.poll(() => mounted.media.currentTime, LIVE).toBeGreaterThan(0);
  mounted.media.pause();
  await expect.poll(() => mounted.root.querySelector('.media-playback-rate-button'), LIVE).not.toBeNull();
  return mounted;
}

/** Tabs from a button before the player until the focus leaves it: each stop in the player, in order, seen by `look`. */
async function tabStops({ root }: MountedLayer, look: (stop: HTMLElement) => void = () => {}): Promise<HTMLElement[]> {
  before = Object.assign(document.createElement('button'), { textContent: 'Before the player' });
  root.before(before);
  before.focus();
  const stops: HTMLElement[] = [];
  for (;;) {
    await userEvent.keyboard('{Tab}');
    const focused = document.activeElement as HTMLElement;
    if (!root.contains(focused) || stops.includes(focused)) return stops;
    look(focused);
    stops.push(focused);
  }
}


describe('keyboard', () => {
  it('reaches every control in the visual order (center, time slider, control bar), each with a name', LIVE_TEST, async () => {
    const stops = await tabStops(await startAll());
    expect(stops.map(nameOf)).toEqual([
      'Media player',
      'Play',
      'Seek',
      'Play',
      'Seek backward 10 seconds',
      'Seek forward 10 seconds',
      'Unmute',
      'Volume',
      'Playback rate, 1',
      'Enter picture-in-picture',
      'Enter fullscreen',
      'cloudinary.com, opens in a new tab',
    ]);
  });

  for (const { skin, ring, band } of [
    { skin: 'dark', ring: 'rgb(255, 255, 255)', band: 'rgb(0, 0, 0)' },
    { skin: 'light', ring: 'rgb(0, 0, 0)', band: 'rgb(255, 255, 255)' },
  ]) {
    it(`shows a two-color focus ring on every control in the ${skin} skin (WCAG C40) [qa:VIDEO-21422/keyboard-reaches-every-control-both-skins risk:high]`, LIVE_TEST, async () => {
      const stops = await tabStops(await startAll({ skin }), (stop) => {
        const { outlineStyle, outlineWidth, outlineColor } = getComputedStyle(stop);
        expect([outlineStyle, outlineWidth, outlineColor], nameOf(stop)).toEqual(['solid', '2px', ring]);
        // The thumbs sit on the control bar, whose surface keeps the ring at 3:1
        if (stop.matches('media-slider-thumb')) return;
        const shadow = getComputedStyle(stop, stop.classList.contains('media-container') ? '::after' : null).boxShadow;
        expect(shadow, nameOf(stop)).toContain(band);
      });
      expect(stops).toHaveLength(12);
    });
  }

  it('plays, pauses, unmutes, seeks and sets the volume from the keyboard', LIVE_TEST, async () => {
    const mounted = await startAll();
    const control = (selector: string): HTMLElement => mounted.root.querySelector(`.video-controls-bottom ${selector}`) as HTMLElement;

    control('.media-play-button').focus();
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => mounted.media.paused, LIVE).toBe(false);
    await userEvent.keyboard(' ');
    await expect.poll(() => mounted.media.paused, LIVE).toBe(true);

    control('.media-mute-button').focus();
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => mounted.media.muted, LIVE).toBe(false);

    // The volume slider is in a popover that opens on focus: reach it with Tab, as a user does
    const volume = mounted.media.volume;
    await userEvent.keyboard('{Tab}');
    await expect.poll(() => document.activeElement?.classList.contains('media-volume-slider-thumb'), LIVE).toBe(true);
    await userEvent.keyboard('{ArrowDown}');
    await expect.poll(() => mounted.media.volume, LIVE).toBeLessThan(volume);

    const start = mounted.media.currentTime;
    control('.media-time-slider-thumb').focus();
    await userEvent.keyboard('{ArrowRight}');
    await expect.poll(() => mounted.media.currentTime, LIVE).toBeGreaterThan(start);
  });

  // [qa:v5-qa-blitz/controls-stay-up-under-keyboard-focus risk:high]
  it('keeps the controls up while the keyboard focus is in them, and lets them hide once it leaves (WCAG 2.2.1)', LIVE_TEST, async () => {
    const mounted = await startAll();
    const controls = mounted.root.querySelector('media-controls') as HTMLElement;
    await mounted.media.play();
    // Media player, center play, time slider: the focus is in the controls
    before = Object.assign(document.createElement('button'), { textContent: 'Before the player' });
    mounted.root.before(before);
    before.focus();
    await userEvent.keyboard('{Tab}{Tab}{Tab}');
    expect(controls.contains(document.activeElement)).toBe(true);

    // Past the 2-second idle delay of Video.js, the controls never hid
    const start = performance.now();
    let alwaysVisible = true;
    await expect
      .poll(() => {
        alwaysVisible &&= controls.hasAttribute('data-visible');
        return performance.now() - start;
      }, { timeout: 5_000, interval: 100 })
      .toBeGreaterThan(3_000);
    expect(alwaysVisible).toBe(true);

    before!.focus();
    await expect.poll(() => controls.hasAttribute('data-visible'), LIVE).toBe(false);
  });

  // [qa:v5-qa-blitz/keyboard-then-mouse-lock-released risk:high]
  it('lets the controls hide after a mouse click, also when the keyboard focus was in them', LIVE_TEST, async () => {
    const mounted = await startAll();
    const controls = mounted.root.querySelector('media-controls') as HTMLElement;
    await mounted.media.play();
    // Tab into the controls
    before = Object.assign(document.createElement('button'), { textContent: 'Before the player' });
    mounted.root.before(before);
    before.focus();
    await userEvent.keyboard('{Tab}{Tab}{Tab}');
    expect(controls.contains(document.activeElement)).toBe(true);

    // A click on the seek bar: the focus stays in the controls, but they hide after the idle delay
    await userEvent.click(mounted.root.querySelector('.video-controls-bottom .media-time-slider') as HTMLElement);
    expect(controls.contains(document.activeElement)).toBe(true);
    await expect.poll(() => controls.hasAttribute('data-visible'), LIVE).toBe(false);
  });
});
