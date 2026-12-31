// Lazy mode (FR-024, US8-1): the gate module directly, then the player around it with a fake layer.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import '../../../src/shell/shell.css';
import { videoPlayer } from '../../../src/shell/factories.ts';
import { removeLazyCover, whenActivated } from '../../../src/shell/lazy.ts';
import { addVideo, cleanPage, layers, nextEvent, optionsOf, page, resetFakeModules, useFakeModules } from '../helpers/shell.ts';

useFakeModules();

beforeEach(resetFakeModules);
afterEach(cleanPage);

/** A root as the shell makes it: a `div.cld-video-player` around the `<video>`. */
function addRoot(): HTMLElement {
  const root = page().appendChild(document.createElement('div'));
  root.className = 'cld-video-player';
  root.append(document.createElement('video'));
  return root;
}

const playButton = (root: HTMLElement): HTMLButtonElement | null => root.querySelector('button.cld-lazy-play');

/** Whether `promise` settled once the next frame and the tasks after it ran (intersection observers report then). */
async function hasSettled(promise: Promise<unknown>): Promise<boolean> {
  let settled = false;
  void promise.then(() => (settled = true));
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve))));
  return settled;
}

describe('whenActivated', () => {
  it('adds a labelled play button over the poster', () => {
    const root = addRoot();
    void whenActivated(root, true, new AbortController().signal);
    const button = playButton(root);
    expect(button?.type).toBe('button');
    expect(button?.getAttribute('aria-label')).toBe('Play video');
  });

  it('settles with true on a click of the button, and keeps the cover busy until the layer is up', async () => {
    const root = addRoot();
    const opened = whenActivated(root, true, new AbortController().signal);
    playButton(root)?.click();
    await expect(opened).resolves.toBe(true);
    expect(root.querySelector('.cld-lazy')?.ariaBusy).toBe('true');
    expect(playButton(root)?.ariaDisabled).toBe('true');
    removeLazyCover(root);
    expect(root.querySelector('.cld-lazy')).toBeNull();
  });

  it('settles with true on a click of the poster (v4)', async () => {
    const root = addRoot();
    const opened = whenActivated(root, true, new AbortController().signal);
    root.querySelector('video')?.click();
    await expect(opened).resolves.toBe(true);
  });

  it.each(['{Enter}', ' '])('settles with true on %j from the keyboard', async (key) => {
    const root = addRoot();
    const opened = whenActivated(root, true, new AbortController().signal);
    playButton(root)?.focus();
    await userEvent.keyboard(key);
    await expect(opened).resolves.toBe(true);
  });

  it('with loadOnScroll, settles with false once the player scrolls into view', async () => {
    const spacer = page().appendChild(document.createElement('div'));
    spacer.style.height = '200vh';
    const root = addRoot();
    const opened = whenActivated(root, { loadOnScroll: true }, new AbortController().signal);
    expect(await hasSettled(opened)).toBe(false);
    root.scrollIntoView();
    await expect(opened).resolves.toBe(false);
    expect(root.querySelector('.cld-lazy')?.ariaBusy).toBe('true');
  });

  it('names the play button with `label`, else in English', () => {
    const { signal } = new AbortController();
    const names = [true as const, { label: 'Reproducir vídeo' }].map((lazy) => {
      const root = addRoot();
      void whenActivated(root, lazy, signal);
      return playButton(root)?.ariaLabel;
    });
    expect(names).toEqual(['Play video', 'Reproducir vídeo']);
  });

  it('without loadOnScroll, waits for a click while in view', async () => {
    const root = addRoot();
    const opened = whenActivated(root, {}, new AbortController().signal);
    expect(await hasSettled(opened)).toBe(false);
    expect(playButton(root)).not.toBeNull();
  });

  it('on abort, removes the button and never settles', async () => {
    const root = addRoot();
    const abort = new AbortController();
    const opened = whenActivated(root, { loadOnScroll: true }, abort.signal);
    abort.abort();
    expect(playButton(root)).toBeNull();
    root.querySelector('video')?.click();
    expect(await hasSettled(opened)).toBe(false);
  });

  it('adds nothing for a signal that already aborted', () => {
    const root = addRoot();
    const abort = new AbortController();
    abort.abort();
    void whenActivated(root, true, abort.signal);
    expect(playButton(root)).toBeNull();
  });

  it.each([
    ['640px', '58px', '28px'],
    ['320px', '40px', '20px'],
  ])('in a %s player, takes the skin size (%s, icon %s)', (width, size, icon) => {
    const root = addRoot();
    root.style.width = width;
    void whenActivated(root, true, new AbortController().signal);
    const button = playButton(root) as HTMLButtonElement;
    expect(getComputedStyle(button).width).toBe(size);
    expect(getComputedStyle(button, '::before').width).toBe(icon);
  });

  it('takes the focus ring from the skin tokens', async () => {
    const root = addRoot();
    void whenActivated(root, true, new AbortController().signal);
    const button = playButton(root) as HTMLButtonElement;
    await userEvent.tab();
    expect(document.activeElement).toBe(button);
    const style = getComputedStyle(button);
    expect([style.outlineStyle, style.outlineWidth, style.outlineColor]).toEqual(['solid', '2px', 'rgb(255, 255, 255)']);
  });
});

describe('the player in lazy mode', () => {
  it('loads the layer on a click, and plays it after the calls queued before', async () => {
    const player = videoPlayer(addVideo({ controls: '' }), { lazy: true, cloudName: 'demo', publicId: 'sea_turtle' });
    await expect.poll(() => playButton(player.el())).not.toBeNull();
    // Poster and play button only: no native controls, no layer
    expect(player.el().querySelector('video')?.controls).toBe(false);
    player.setVolume(0.5);
    expect(layers).toHaveLength(0);

    const ready = nextEvent(player, 'ready');
    playButton(player.el())?.click();
    await ready;
    expect(layers[0]?.calls).toEqual([['setVolume', 0.5], ['play']]);
  });

  // [qa:options-on-demand/lazy-first-click-plays risk:high]
  it('loads and plays on a click made before the options code loads (FR-024)', async () => {
    const player = videoPlayer(addVideo(), { lazy: true, cloudName: 'demo', publicId: 'sea_turtle' });
    player.el().click();
    await expect.poll(() => layers[0]?.calls, { timeout: 500 }).toEqual([['play']]);
  });

  it('a click made before the options code loads does not open a closed schedule (FR-025)', async () => {
    // An unknown day: the schedule never opens
    const weekly = [{ day: 'never', start: '09:00', duration: 1 }];
    const player = videoPlayer(addVideo(), { lazy: true, schedule: { weekly }, cloudName: 'demo', publicId: 'sea_turtle' });
    player.el().click();
    await optionsOf(player);
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(layers).toHaveLength(0);
  });

  it('loads the layer without playing when it scrolls into view with loadOnScroll', async () => {
    const player = videoPlayer(addVideo(), { lazy: { loadOnScroll: true }, cloudName: 'demo', publicId: 'sea_turtle' });
    await nextEvent(player, 'ready');
    expect(layers[0]?.calls).toEqual([]);
  });

  it('[qa:VIDEO-21423/docs-lazy-player risk:medium] a lazy player loads and plays on loadPlayer()', async () => {
    const player = videoPlayer(addVideo(), { lazy: true, cloudName: 'demo', publicId: 'sea_turtle' });
    await expect.poll(() => playButton(player.el())).not.toBeNull();
    await player.loadPlayer();
    // Loaded and played, as a click on the poster (v4); a second call settles at once
    expect(layers[0]?.calls).toEqual([['play']]);
    expect(player.el().querySelector('.cld-lazy')).toBeNull();
    await player.loadPlayer();
    expect(layers).toHaveLength(1);
  });

  it('never loads the layer when disposed before the click', async () => {
    const player = videoPlayer(addVideo(), { lazy: true, cloudName: 'demo', publicId: 'sea_turtle' });
    const root = player.el();
    await expect.poll(() => playButton(root)).not.toBeNull();
    const button = playButton(root);
    player.dispose();
    // The gate let go: no button, and a click on the old one opens nothing
    expect(root.querySelector('.cld-lazy')).toBeNull();
    button?.click();
    await new Promise((resolve) => setTimeout(resolve));
    expect(layers).toHaveLength(0);
  });
});
