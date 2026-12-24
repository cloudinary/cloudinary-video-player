// <cld-video-player> (contracts/element.md), with a fake layer and a fake video service.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PlayerOptions } from '../../../src/core/options/types.ts';
import { CldVideoPlayer, defineElement } from '../../../src/shell/element.ts';
import { videoPlayer } from '../../../src/shell/factories.ts';
import type { VideoPlayer } from '../../../src/shell/video-player.ts';
import { cleanPage, layers, nextEvent, optionsOf, page, resetFakeModules, stubVideoService, useFakeModules } from '../helpers/shell.ts';

useFakeModules();
defineElement();

beforeEach(resetFakeModules);
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  cleanPage();
});

/** A `<cld-video-player>` with these attributes (no saved configuration unless asked), connected unless `connect` is false. */
function addElement(attributes: Readonly<Record<string, string>> = {}, { connect = true, options }: { connect?: boolean; options?: PlayerOptions } = {}): CldVideoPlayer {
  const element = document.createElement('cld-video-player') as CldVideoPlayer;
  for (const [name, value] of Object.entries({ 'cloud-name': 'demo', 'video-config': 'false', ...attributes })) element.setAttribute(name, value);
  if (options) element.options = options;
  if (connect) page().append(element);
  return element;
}

const playerOf = (element: CldVideoPlayer): VideoPlayer => {
  if (!element.player) throw new Error('no player');
  return element.player;
};

describe('registration', () => {
  it('defineElement() registers CldVideoPlayer once', () => {
    defineElement();

    expect(customElements.get('cld-video-player')).toBe(CldVideoPlayer);
  });
});

describe('options', () => {
  it('reads every attribute as the kebab-case of an option, with the contract value parsing', async () => {
    const element = addElement({
      'public-id': '12345',
      muted: '',
      loop: 'false',
      'played-event-percents': '[10,90]',
      colors: '{"accent":"#ff0"}',
      id: 'mine',
      class: 'big',
      style: 'width: 10px',
      'aria-label': 'Video',
      'data-test': 'x',
    });
    const options = await optionsOf(playerOf(element));

    expect(options.cloud.cloudName).toBe('demo');
    expect(options).toMatchObject({ publicId: '12345', muted: true, loop: false, playedEventPercents: [10, 90], colors: { accent: '#ff0' } });
    // id, class, style, aria-* and data-* are not options
    expect(['id', 'class', 'style', 'ariaLabel', 'dataTest'].filter((key) => key in options)).toEqual([]);
  });

  it('takes the `options` property set before connect over the attributes', async () => {
    const element = addElement({ muted: '', loop: 'false' }, { options: { muted: false, loop: true } });

    const { muted, loop } = await optionsOf(playerOf(element));
    expect([muted, loop]).toEqual([false, true]);
  });

  it('reads the attributes as they are at connect, not when the options code arrives', async () => {
    const element = addElement({ muted: '' });
    element.setAttribute('muted', 'false');

    expect((await optionsOf(playerOf(element))).muted).toBe(true);
  });

  it('requests the saved configuration by default and applies it (FR-010)', async () => {
    const requests = stubVideoService({ playerOptions: { loop: true } });
    const element = addElement({ 'public-id': 'sea_turtle', 'video-config': 'true' });
    await nextEvent(playerOf(element), 'ready');

    expect(requests).toHaveLength(1);
    expect(playerOf(element).options?.loop).toBe(true);
  });

  it('makes no request with video-config="false"', async () => {
    const requests = stubVideoService({});
    const element = addElement({ 'public-id': 'sea_turtle' });
    await nextEvent(playerOf(element), 'ready');

    expect(requests).toHaveLength(0);
  });

  it('keeps the skin and fluid classes set on the element (v4 classes)', async () => {
    const element = addElement({ class: 'cld-video-player-skin-light cld-fluid' });
    await nextEvent(playerOf(element), 'ready');

    expect(element.classList).toContain('cld-video-player-skin-light');
    expect(element.classList).toContain('cld-fluid');
    expect(element.classList).not.toContain('cld-video-player-skin-dark');
  });
});

describe('player property and children', () => {
  it('gives the player at once after connect, with the before-ready queue', async () => {
    const element = addElement();
    const player = playerOf(element);

    expect(player.play()).toBe(player);
    expect(layers).toHaveLength(0);
    await nextEvent(player, 'ready');
    expect(layers[0]?.calls).toEqual([['play']]);
    expect(player.el()).toBe(element);
    expect(element.classList.contains('cld-video-player')).toBe(true);
  });

  it('adopts a child <video>, and creates one when there is none', async () => {
    const withChild = addElement({}, { connect: false });
    const child = withChild.appendChild(document.createElement('video'));
    page().append(withChild);
    const without = addElement();
    await Promise.all([nextEvent(playerOf(withChild), 'ready'), nextEvent(playerOf(without), 'ready')]);

    expect(layers.find((layer) => layer.init.root === withChild)?.init.media).toBe(child);
    expect(layers.find((layer) => layer.init.root === without)?.init.media).toBe(without.querySelector('video'));
  });
});

describe('live attributes', () => {
  it('loads a new source when public-id changes', async () => {
    const element = addElement({ 'public-id': 'sea_turtle' });
    await nextEvent(playerOf(element), 'ready');
    element.setAttribute('public-id', 'dog');

    expect(layers[0]?.calls).toEqual([['source', 'dog', undefined]]);
  });

  it('reads other attributes once, at connect', async () => {
    const element = addElement({ muted: '' });
    await nextEvent(playerOf(element), 'ready');
    element.setAttribute('muted', 'false');
    element.removeAttribute('public-id');

    expect(playerOf(element).options?.muted).toBe(true);
    expect(layers[0]?.calls).toEqual([]);
  });
});

describe('DOM events', () => {
  it('re-dispatches every public event as a CustomEvent with detail = eventData', async () => {
    const element = addElement();
    const seen: Array<[string, unknown]> = [];
    for (const type of ['playerload', 'ready', 'play', 'error', 'seek']) {
      element.addEventListener(type, (event) => seen.push([type, (event as CustomEvent).detail]));
    }
    await nextEvent(playerOf(element), 'ready');
    layers[0]?.init.emit('play');
    layers[0]?.init.emit('error', { code: 12, message: 'missing', statusCode: 404 });
    playerOf(element).trigger('seek', { seekStart: 1, seekEnd: 5 });

    // An event with no eventData has the CustomEvent default detail, null
    expect(seen).toEqual([
      ['playerload', null],
      ['ready', null],
      ['play', null],
      ['error', { code: 12, message: 'missing', statusCode: 404 }],
      ['seek', { seekStart: 1, seekEnd: 5 }],
    ]);
  });
});

describe('lifecycle', () => {
  it('disposes the player when the element leaves the page', async () => {
    const element = addElement();
    const player = playerOf(element);
    await nextEvent(player, 'ready');
    const disposed = nextEvent(player, 'dispose');
    element.remove();
    await disposed;

    expect(layers[0]?.calls).toEqual([['dispose']]);
    expect(element.player).toBeUndefined();
  });

  it('keeps the player when the element moves in the same task', async () => {
    const element = addElement();
    const player = playerOf(element);
    await nextEvent(player, 'ready');
    vi.useFakeTimers();
    const other = page().appendChild(document.createElement('section'));
    other.append(element);
    // The check for a move runs in a timer
    vi.runAllTimers();

    expect(element.player).toBe(player);
    expect(layers[0]?.calls).toEqual([]);
    player.play();
    expect(layers[0]?.calls).toEqual([['play']]);
  });

  // Regression: on a <cld-video-player> that is already ready, videoPlayer(element, options, ready) still
  // calls `ready` (FR-003: "the v4 ready callback MUST keep working").
  it('calls the ready callback of videoPlayer() for an element that is already ready', async () => {
    const element = addElement();
    await nextEvent(playerOf(element), 'ready');
    const ready = vi.fn();
    videoPlayer(element, {}, ready);

    await vi.waitFor(() => expect(ready).toHaveBeenCalledWith(element.player), { timeout: 500 });
  });
});
