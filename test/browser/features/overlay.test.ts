// The generic overlay (T098, FR-039, US7-3) on live `demo` media: content, triggers, placements, dismiss, pause,
// focus and keys, and clean-up on a source change and on dispose.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { Overlay, OverlaySpec } from '../../../src/core/overlay.ts';
import { DEMO, LIVE, LIVE_TEST, type MountedLayer, mountLayer, nameOf, unmountLayers } from '../helpers/layer.ts';

afterEach(() => {
  unmountLayers();
  vi.restoreAllMocks();
});

const IMAGE = 'https://res.cloudinary.com/demo/image/upload/w_80/sample.jpg';

/** A layer with the controls on the MP4 of `sea_turtle`. */
function load(): MountedLayer {
  const mounted = mountLayer({ controls: true });
  mounted.layer.source(DEMO.seaTurtle, { sourceTypes: ['mp4'] });
  return mounted;
}

/** The overlay handle, once the overlay chunk made it. */
async function add(mounted: MountedLayer, spec: OverlaySpec): Promise<Overlay> {
  return mounted.layer.addOverlay(spec);
}

// The play button of the control bar (the center group has one too)
const barPlay = ({ root }: MountedLayer): HTMLElement => root.querySelector('media-play-button:not(.video-controls-center-play)') as HTMLElement;
const overlays = ({ root }: MountedLayer): HTMLElement[] => [...root.querySelectorAll<HTMLElement>('.cld-overlay')];
const popupOf = (mounted: MountedLayer, index = 0): HTMLElement => overlays(mounted)[index]?.querySelector('.media-dialog-popup') as HTMLElement;
const shown = (mounted: MountedLayer, index = 0): boolean => popupOf(mounted, index)?.checkVisibility() ?? false;

async function seek({ media }: MountedLayer, time: number): Promise<void> {
  await expect.poll(() => media.readyState, LIVE).toBeGreaterThanOrEqual(HTMLMediaElement.HAVE_METADATA);
  media.currentTime = time;
  await new Promise((resolve) => media.addEventListener('seeked', resolve, { once: true }));
}

/** Starts and pauses playback, past 0 so that the Compat skin keeps the controls. */
async function started(mounted: MountedLayer): Promise<void> {
  await mounted.media.play();
  mounted.media.pause();
  await seek(mounted, 1);
}

describe('overlay content', () => {
  it('shows text parts as text in the skin dialog, with a close button, and runs the actions', LIVE_TEST, async () => {
    const mounted = load();
    const onClick = vi.fn();
    const overlay = await add(mounted, {
      id: 'promo',
      content: { title: '<b>Next</b> video', text: 'More <i>turtles</i>', image: IMAGE, actions: [{ label: 'Watch', onClick }] },
    });
    expect([overlay.visible, shown(mounted)]).toEqual([false, false]);

    overlay.show();
    expect(overlay.visible).toBe(true);
    await expect.poll(() => shown(mounted), LIVE).toBe(true);
    const popup = popupOf(mounted);
    // Named by its title, as a Video.js dialog
    expect([popup.id, popup.getAttribute('role'), nameOf(popup), popup.hasAttribute('aria-label')]).toEqual(['promo', 'dialog', '<b>Next</b> video', false]);
    // Text, never HTML (FR-030)
    expect(popup.querySelector('.media-dialog-title')?.textContent).toBe('<b>Next</b> video');
    expect(popup.querySelector('.media-dialog-description')?.textContent).toBe('More <i>turtles</i>');
    expect(popup.querySelectorAll('b, i')).toHaveLength(0);
    expect([popup.querySelector('img')?.src, popup.querySelector('img')?.alt]).toEqual([IMAGE, '']);
    const close = popup.querySelector('.cld-overlay-close') as HTMLButtonElement;
    expect([close.type, nameOf(close)]).toEqual(['button', 'Close']);
    await expect.poll(() => close.querySelector('media-icon[name="close"] svg'), LIVE).not.toBeNull();
    // A full overlay: the backdrop covers the video
    expect(overlays(mounted)[0]?.querySelector('.media-dialog-backdrop')?.checkVisibility()).toBe(true);

    await userEvent.click(popup.querySelector('.cld-overlay-actions button') as HTMLElement);
    expect(onClick).toHaveBeenCalledOnce();
    // An action does not close the overlay by itself
    expect(overlay.visible).toBe(true);
  });

  it('inserts an element as given, named by `label`, and calls a factory on the first show only', LIVE_TEST, async () => {
    const mounted = load();
    const element = Object.assign(document.createElement('section'), { textContent: 'Own' });
    const factory = vi.fn(() => Object.assign(document.createElement('div'), { className: 'made', textContent: 'Made' }));
    const own = await add(mounted, { content: element, label: 'Own offer', dismissible: false });
    const made = await add(mounted, { content: factory, placement: 'corner' });
    expect(factory).not.toHaveBeenCalled();

    own.show();
    made.show();
    made.hide();
    made.show();
    expect(popupOf(mounted, 0).firstElementChild).toBe(element);
    expect([popupOf(mounted, 0).getAttribute('aria-label'), popupOf(mounted, 1).hasAttribute('aria-label')]).toEqual(['Own offer', false]);
    expect(popupOf(mounted, 0).querySelector('.cld-overlay-close')).toBeNull();
    expect(factory).toHaveBeenCalledOnce();
    expect(popupOf(mounted, 1).querySelectorAll('.made')).toHaveLength(1);
    // Corner and bottom have no backdrop
    expect(overlays(mounted)[1]?.querySelector('.media-dialog-backdrop')).toBeNull();
  });
});

describe('overlay triggers', () => {
  it('shows from `at` on, and hides after a seek back', LIVE_TEST, async () => {
    const mounted = load();
    const overlay = await add(mounted, { content: { title: 'At 3' }, trigger: { at: 3 }, placement: 'bottom' });
    await seek(mounted, 4);
    await expect.poll(() => overlay.visible, LIVE).toBe(true);
    await seek(mounted, 2);
    await expect.poll(() => overlay.visible, LIVE).toBe(false);
  });

  it('shows `beforeEnd` seconds before the end, and hides at the end (S-7)', LIVE_TEST, async () => {
    const mounted = load();
    const overlay = await add(mounted, { content: { title: 'Up next' }, trigger: { beforeEnd: 3 }, placement: 'corner' });
    await seek(mounted, 10);
    expect(overlay.visible).toBe(false);
    const { duration } = mounted.media;
    await seek(mounted, duration - 1);
    await expect.poll(() => overlay.visible, LIVE).toBe(true);
    await mounted.media.play();
    await expect.poll(() => mounted.media.ended, LIVE).toBe(true);
    await expect.poll(() => overlay.visible, LIVE).toBe(false);
  });

  it('shows on `ended`, and hides when the video plays again', LIVE_TEST, async () => {
    const mounted = load();
    const overlay = await add(mounted, { content: { title: 'The end' }, trigger: 'ended' });
    await seek(mounted, 10);
    await seek(mounted, mounted.media.duration - 0.5);
    await mounted.media.play();
    await expect.poll(() => overlay.visible, LIVE).toBe(true);
    await mounted.media.play();
    await expect.poll(() => overlay.visible, LIVE).toBe(false);
  });

  it('dismisses with the close button or `Escape`: final for the trigger, while `show()` still works', LIVE_TEST, async () => {
    const mounted = load();
    const overlay = await add(mounted, { content: { title: 'At 3' }, trigger: { at: 3 } });
    await seek(mounted, 4);
    await expect.poll(() => overlay.visible, LIVE).toBe(true);
    await userEvent.click(popupOf(mounted).querySelector('.cld-overlay-close') as HTMLElement);
    expect(overlay.visible).toBe(false);
    await seek(mounted, 2);
    await seek(mounted, 5);
    expect(overlay.visible).toBe(false);

    overlay.show();
    popupOf(mounted).focus();
    await userEvent.keyboard('{Escape}');
    expect(overlay.visible).toBe(false);
  });

  it('keeps a non-dismissible overlay on `Escape`', LIVE_TEST, async () => {
    const mounted = load();
    const overlay = await add(mounted, { content: { title: 'Stay' }, dismissible: false });
    overlay.show();
    popupOf(mounted).focus();
    await userEvent.keyboard('{Escape}');
    expect(overlay.visible).toBe(true);
  });

  it('pauses the video while it shows with `pausesPlayback`, and plays it again on close', LIVE_TEST, async () => {
    const mounted = load();
    const overlay = await add(mounted, { content: { title: 'Quiz' }, trigger: { at: 2 }, pausesPlayback: true });
    await seek(mounted, 1);
    await mounted.media.play();
    await expect.poll(() => overlay.visible, LIVE).toBe(true);
    expect(mounted.media.paused).toBe(true);
    overlay.hide();
    await expect.poll(() => mounted.media.paused, LIVE).toBe(false);
  });
});

describe('overlay keyboard, pointer and layers', () => {
  it('leaves the video paused on close when the viewer played and paused it meanwhile', LIVE_TEST, async () => {
    const mounted = load();
    const overlay = await add(mounted, { content: { title: 'Quiz' }, placement: 'corner', pausesPlayback: true });
    await mounted.media.play();
    overlay.show();
    expect(mounted.media.paused).toBe(true);
    await mounted.media.play();
    await expect.poll(() => mounted.count('play'), LIVE).toBe(2);
    mounted.media.pause();
    overlay.hide();
    expect(mounted.media.paused).toBe(true);
  });

  it('takes the focus into a full overlay from the player and gives it back; never from the page', LIVE_TEST, async () => {
    const mounted = load();
    await started(mounted);
    const overlay = await add(mounted, { content: { title: 'Full' } });
    const play = barPlay(mounted);
    play.focus();
    overlay.show();
    expect(document.activeElement).toBe(popupOf(mounted));
    overlay.hide();
    expect(document.activeElement).toBe(play);

    const page = document.body.appendChild(Object.assign(document.createElement('button'), { textContent: 'Page' }));
    page.focus();
    overlay.show();
    expect(document.activeElement).toBe(page);
    page.remove();
  });

  it('keeps keys and clicks in the overlay: no hotkey and no tap-to-play behind it', LIVE_TEST, async () => {
    const mounted = load();
    await started(mounted);
    const onClick = vi.fn();
    const overlay = await add(mounted, { content: { title: 'Keys', actions: [{ label: 'Act', onClick }] } });
    overlay.show();
    const action = popupOf(mounted).querySelector('.cld-overlay-actions button') as HTMLElement;
    action.focus();
    await userEvent.keyboard(' ');
    expect([onClick.mock.calls.length, mounted.media.paused]).toEqual([1, true]);
    await userEvent.keyboard('k');
    expect([onClick.mock.calls.length, mounted.media.paused]).toEqual([1, true]);
    await userEvent.click(overlays(mounted)[0]?.querySelector('.media-dialog-backdrop') as HTMLElement, { position: { x: 5, y: 5 } });
    expect(mounted.media.paused).toBe(true);
    expect(overlay.visible).toBe(true);
  });

  it('lies under the control bar, and a full overlay hides the center buttons', LIVE_TEST, async () => {
    const mounted = load();
    await started(mounted);
    const center = mounted.root.querySelector('.video-controls-center') as HTMLElement;
    expect(center.checkVisibility()).toBe(true);
    const overlay = await add(mounted, { content: { title: 'Full' } });
    overlay.show();
    expect(center.checkVisibility()).toBe(false);
    const play = barPlay(mounted);
    await expect.poll(() => play.checkVisibility(), LIVE).toBe(true);
    const { left, top, width, height } = play.getBoundingClientRect();
    expect(play.contains(document.elementFromPoint(left + width / 2, top + height / 2))).toBe(true);
    overlay.hide();
    expect(center.checkVisibility()).toBe(true);
  });
});

describe('overlay clean-up (US7-3)', () => {
  it('removes the overlays of a source on the next source, also one whose code was still loading', LIVE_TEST, async () => {
    const mounted = load();
    const overlay = await add(mounted, { content: { title: 'Old' }, trigger: { at: 0 } });
    await expect.poll(() => overlay.visible, LIVE).toBe(true);
    const late = mounted.layer.addOverlay({ content: { title: 'Late' }, trigger: { at: 0 } });
    mounted.layer.source(DEMO.dog, { sourceTypes: ['mp4'] });
    expect((await late).visible).toBe(false);
    expect(overlay.visible).toBe(false);
    expect(overlays(mounted)).toHaveLength(0);
    // The handle of a removed overlay does nothing
    overlay.show();
    expect(overlays(mounted)).toHaveLength(0);
  });

  it('removes the overlays on dispose', LIVE_TEST, async () => {
    const mounted = load();
    const overlay = await add(mounted, { content: { title: 'Gone' } });
    overlay.show();
    mounted.layer.dispose();
    expect(overlay.visible).toBe(false);
    expect(document.querySelectorAll('.cld-overlay')).toHaveLength(0);
  });
});
