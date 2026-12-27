// The playlist controls on the real layer (T099, FR-021, US6) with live `demo` media: the previous and next buttons,
// the auto-advance, the end of a playlist, the lists by tag, and the playlist widget (T100).
import { afterEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import type { PlaylistOptions } from '../../../src/core/playlist/state.ts';
import type { PlaylistItem } from '../../../src/core/playlist/types.ts';
import { PlaylistController } from '../../../src/shell/playlist.ts';
import { DEMO, LIVE, LIVE_TEST, type MountedLayer, mountLayer, nameOf, unmountLayers } from '../helpers/layer.ts';

afterEach(unmountLayers);

const ITEMS: PlaylistItem[] = [
  { publicId: DEMO.seaTurtle, sourceTypes: ['mp4'] },
  { publicId: DEMO.dog, sourceTypes: ['mp4'] },
];

/** A playlist on the layer, as the shell runs it; with `items`, ready at once. */
function start(mounted: MountedLayer, options: PlaylistOptions = {}, items: PlaylistItem[] | null = ITEMS): PlaylistController {
  const { layer, emitted } = mounted;
  const playlist = new PlaylistController(
    {
      player: null,
      load: (item, play, change) => {
        layer.source(item.publicId, item);
        if (play) layer.play();
        emitted.push({ type: 'playlistitemchanged', eventData: change });
      },
      created: () => {},
    },
    options,
  );
  layer.attachPlaylist(playlist);
  if (items) playlist.ready(items);
  return playlist;
}

const buttonOf = ({ root }: MountedLayer, name: 'previous' | 'next'): HTMLButtonElement | null => root.querySelector(`.cld-playlist-${name}`);
const disabled = (mounted: MountedLayer): Array<string | null | undefined> =>
  [buttonOf(mounted, 'previous'), buttonOf(mounted, 'next')].map((button) => button?.getAttribute('aria-disabled'));

const metadata = ({ media }: MountedLayer): Promise<void> =>
  expect.poll(() => media.readyState, LIVE).toBeGreaterThanOrEqual(HTMLMediaElement.HAVE_METADATA);

async function seek(mounted: MountedLayer, time: number): Promise<void> {
  await metadata(mounted);
  mounted.media.currentTime = time;
  await new Promise((resolve) => mounted.media.addEventListener('seeked', resolve, { once: true }));
}

/** Plays the last half second of the current item. */
async function playEnd(mounted: MountedLayer): Promise<void> {
  await metadata(mounted);
  await seek(mounted, mounted.media.duration - 0.5);
  await mounted.media.play();
}

async function playToEnd(mounted: MountedLayer): Promise<void> {
  await playEnd(mounted);
  await expect.poll(() => mounted.media.ended, LIVE).toBe(true);
}

describe('playlist buttons', () => {
  it('go around the play button of the control bar, with labels and icons, and are disabled at the ends', LIVE_TEST, async () => {
    const mounted = mountLayer({ controls: true });
    const playlist = start(mounted);
    await expect.poll(() => buttonOf(mounted, 'next'), LIVE).not.toBeNull();
    const group = mounted.root.querySelector('.video-controls-start') as HTMLElement;
    const order = [...group.querySelectorAll(':scope > button, :scope > media-play-button')].map((element) => element.classList[1]);
    expect(order.slice(0, 3)).toEqual(['cld-playlist-previous', 'media-play-button', 'cld-playlist-next']);
    const [previous, next] = [buttonOf(mounted, 'previous'), buttonOf(mounted, 'next')] as HTMLButtonElement[];
    expect([previous?.type, nameOf(previous), nameOf(next)]).toEqual(['button', 'Previous video', 'Next video']);
    for (const name of ['previous-item', 'next-item']) await expect.poll(() => group.querySelector(`media-icon[name="${name}"] svg`), LIVE).not.toBeNull();
    expect(disabled(mounted)).toEqual(['true', 'false']);
    // The layer tells the source changed before the playlist tells the item changed (v4 order)
    expect(mounted.emitted.map(({ type }) => type).filter((type) => type.endsWith('changed'))).toEqual(['sourcechanged', 'playlistitemchanged']);

    // The controls show once the video started
    await mounted.media.play();
    await userEvent.click(next as HTMLElement);
    await expect.poll(() => mounted.layer.state.currentPublicId, LIVE).toBe(DEMO.dog);
    expect(disabled(mounted)).toEqual(['false', 'true']);
    // At the end the button keeps the focus and does nothing
    next?.focus();
    await userEvent.keyboard('{Enter}');
    expect([document.activeElement, playlist.currentIndex()]).toEqual([next, 1]);
    playlist.setRepeat(true);
    expect(disabled(mounted)).toEqual(['false', 'false']);

    await userEvent.click(previous as HTMLElement);
    await expect.poll(() => mounted.layer.state.currentPublicId, LIVE).toBe(DEMO.seaTurtle);
    await expect.poll(() => mounted.media.paused, LIVE).toBe(false);
  });

  it('hide in a player narrower than 15rem, as the captions and chapters buttons', LIVE_TEST, async () => {
    const mounted = mountLayer({ controls: true });
    start(mounted);
    await mounted.media.play();
    await expect.poll(() => buttonOf(mounted, 'next')?.checkVisibility(), LIVE).toBe(true);
    mounted.root.style.width = '200px';
    await expect.poll(() => [buttonOf(mounted, 'previous'), buttonOf(mounted, 'next')].map((button) => button?.checkVisibility()), LIVE).toEqual([false, false]);
  });

  it('do nothing while a list by tag loads', LIVE_TEST, async () => {
    const mounted = mountLayer({ controls: true });
    const playlist = start(mounted, {}, null);
    await expect.poll(() => buttonOf(mounted, 'next'), LIVE).not.toBeNull();
    expect(disabled(mounted)).toEqual(['true', 'true']);
    // A direct click: the control bar hides until a video starts, and Playwright does not click a dimmed button
    buttonOf(mounted, 'next')?.click();
    playlist.ready(ITEMS);
    expect([playlist.currentIndex(), mounted.layer.state.currentPublicId, mounted.media.paused]).toEqual([0, DEMO.seaTurtle, true]);
  });

  it('go away with their tooltips when the playlist ends', LIVE_TEST, async () => {
    const mounted = mountLayer({ controls: true });
    const tooltips = (): number => mounted.root.querySelectorAll('media-tooltip').length;
    const before = tooltips();
    const playlist = start(mounted);
    await expect.poll(() => buttonOf(mounted, 'previous'), LIVE).not.toBeNull();
    expect(tooltips()).toBe(before + 2);
    playlist.end();
    expect([buttonOf(mounted, 'previous'), buttonOf(mounted, 'next'), tooltips()]).toEqual([null, null, before]);
  });
});

describe('playlist auto-advance', () => {
  it('plays the next item when one ends (US6-1)', LIVE_TEST, async () => {
    const mounted = mountLayer({ controls: true });
    start(mounted, { autoAdvance: true });
    // At once: the media is no longer ended when a poll would look
    await playEnd(mounted);
    await expect.poll(() => mounted.layer.state.currentPublicId, LIVE).toBe(DEMO.dog);
    await expect.poll(() => mounted.media.paused, LIVE).toBe(false);
  });

  it('stays on the item when the viewer plays it again during the delay, and never after the playlist ended', LIVE_TEST, async () => {
    const mounted = mountLayer({ controls: true });
    const playlist = start(mounted, { autoAdvance: 1 });
    await playToEnd(mounted);
    await seek(mounted, 0);
    await mounted.media.play();
    // More than the delay after the end
    await expect.poll(() => mounted.media.currentTime, LIVE).toBeGreaterThan(1.5);
    expect(mounted.layer.state.currentPublicId).toBe(DEMO.seaTurtle);

    playlist.setAutoAdvance(0);
    playlist.end();
    await playToEnd(mounted);
    await seek(mounted, 0);
    expect(mounted.layer.state.currentPublicId).toBe(DEMO.seaTurtle);
  });
});

describe('upcoming-video card', () => {
  const cardOf = ({ root }: MountedLayer): HTMLElement | null => root.querySelector('.cld-overlay[data-placement="corner"]');
  const upcomingEvents = ({ emitted }: MountedLayer): string[] => emitted.map(({ type }) => type).filter((type) => type.startsWith('upcoming'));
  /** A seek to `seconds` before the end of the current item, once the playlist chunk listens. */
  async function seekToEnd(mounted: MountedLayer, seconds: number): Promise<void> {
    await expect.poll(() => buttonOf(mounted, 'next'), LIVE).not.toBeNull();
    await metadata(mounted);
    await seek(mounted, mounted.media.duration - seconds);
  }

  it('shows the next item in the corner from `presentUpcoming` seconds before the end until 1.5 s before it (US6-1)', LIVE_TEST, async () => {
    const mounted = mountLayer({ controls: true });
    start(mounted, { presentUpcoming: 3 });
    await seekToEnd(mounted, 4);
    expect([upcomingEvents(mounted), cardOf(mounted)]).toEqual([[], null]);

    await seekToEnd(mounted, 2.5);
    expect(upcomingEvents(mounted)).toEqual(['upcomingvideoshow']);
    await expect.poll(() => cardOf(mounted)?.hidden, LIVE).toBe(false);
    const card = cardOf(mounted) as HTMLElement;
    const popup = card.querySelector('.cld-overlay-popup');
    expect([nameOf(popup), card.querySelector('.media-dialog-description')?.textContent, card.querySelector('.cld-overlay-close')])
      .toEqual(['Next up', DEMO.dog, null]);
    // The next item's poster (the next test checks it is the same URL)
    expect(card.querySelector('img')?.src).toMatch(/^https:/);
    // One line, as v4: "Next up: <title>" and the next icon, a button named "Next video"
    const top = (selector: string): number => Math.round((card.querySelector(selector) as HTMLElement).getBoundingClientRect().top);
    expect([top('.media-dialog-title'), nameOf(card.querySelector('button'))]).toEqual([top('.media-dialog-description'), 'Next video']);

    // Gone just before the end, while the item is still the current one
    await seekToEnd(mounted, 1);
    expect([upcomingEvents(mounted), card.hidden, mounted.layer.state.currentPublicId]).toEqual([['upcomingvideoshow', 'upcomingvideohide'], true, DEMO.seaTurtle]);
  });

  it('plays the next item from the card, gives the focus to the next button, and shows a new card for that item', LIVE_TEST, async () => {
    const mounted = mountLayer({ controls: true });
    start(mounted, { presentUpcoming: 3 }, [...ITEMS, ITEMS[0] as PlaylistItem]);
    await seekToEnd(mounted, 2.5);
    await expect.poll(() => cardOf(mounted)?.hidden, LIVE).toBe(false);
    const image = cardOf(mounted)?.querySelector('img')?.src;
    const action = cardOf(mounted)?.querySelector('.cld-overlay-actions button') as HTMLButtonElement;
    expect(action.textContent).toBe('Next video');

    await userEvent.click(action);
    await expect.poll(() => upcomingEvents(mounted), LIVE).toEqual(['upcomingvideoshow', 'upcomingvideohide']);
    expect([mounted.layer.state.currentPublicId, document.activeElement, cardOf(mounted), mounted.layer.state.currentPoster])
      .toEqual([DEMO.dog, buttonOf(mounted, 'next'), null, image]);
    // The hide comes with the new media, after the item change
    const types = mounted.emitted.map(({ type }) => type);
    expect(types.lastIndexOf('upcomingvideohide')).toBeGreaterThan(types.lastIndexOf('playlistitemchanged'));

    // The new item makes its own card: the old one went with its source
    await seekToEnd(mounted, 2.5);
    await expect.poll(() => cardOf(mounted)?.hidden, LIVE).toBe(false);
    expect([upcomingEvents(mounted).length, cardOf(mounted)?.querySelector('.media-dialog-description')?.textContent]).toEqual([3, DEMO.seaTurtle]);
  });

  it('without a control bar, gives the focus to the player', LIVE_TEST, async () => {
    const mounted = mountLayer({ controls: true, controlBar: false });
    start(mounted, { presentUpcoming: 3 });
    await seekToEnd(mounted, 2.5);
    await expect.poll(() => cardOf(mounted)?.hidden, LIVE).toBe(false);
    await userEvent.click(cardOf(mounted)?.querySelector('.cld-overlay-actions button') as HTMLButtonElement);
    expect([mounted.layer.state.currentPublicId, document.activeElement]).toEqual([DEMO.dog, mounted.root.querySelector('media-container')]);
  });

  // [qa:v5-qa-blitz/next-up-card-sized-and-clickable risk:high]
  it('fits the card to the player (v4): 38.7% of its width, its image only from 42rem, and plays the next item on a click anywhere', LIVE_TEST, async () => {
    const mounted = mountLayer({ controls: true });
    start(mounted, { presentUpcoming: 3 });
    await seekToEnd(mounted, 2.5);
    await expect.poll(() => cardOf(mounted)?.hidden, LIVE).toBe(false);
    const card = cardOf(mounted) as HTMLElement;
    const popup = card.querySelector('.cld-overlay-popup') as HTMLElement;
    const image = card.querySelector('img') as HTMLImageElement;
    // 640 px wide: under 42rem
    expect([Math.round(popup.getBoundingClientRect().width), getComputedStyle(image).display]).toEqual([Math.round(640 * 0.387), 'none']);
    mounted.root.style.width = '800px';
    await expect.poll(() => getComputedStyle(image).display, LIVE).not.toBe('none');
    expect(Math.round(popup.getBoundingClientRect().width)).toBe(Math.round(800 * 0.387));
    // Wider than the dialog's own limit (320 px)
    mounted.root.style.width = '1000px';
    await expect.poll(() => Math.round(popup.getBoundingClientRect().width), LIVE).toBe(Math.round(1000 * 0.387));

    // On the image, far from the button
    await userEvent.click(popup, { position: { x: 20, y: 20 } });
    await expect.poll(() => mounted.layer.state.currentPublicId, LIVE).toBe(DEMO.dog);
  });

  // [qa:v5-qa-blitz/next-up-card-fits-phone-player risk:medium]
  it('keeps a card with a long title whole and in the player on a phone-sized player (360 px)', LIVE_TEST, async () => {
    const mounted = mountLayer({ controls: true });
    mounted.root.style.width = '360px';
    const title = 'A dog runs on the grass, from one side of the field to the other, and back again';
    start(mounted, { presentUpcoming: 3 }, [ITEMS[0] as PlaylistItem, { ...ITEMS[1], title } as PlaylistItem]);
    await seekToEnd(mounted, 2.5);
    await expect.poll(() => cardOf(mounted)?.hidden, LIVE).toBe(false);
    const popup = cardOf(mounted)?.querySelector('.cld-overlay-popup') as HTMLElement;
    // Measure the card at its place: while it shows, it moves
    await expect.poll(() => popup.getAnimations().length, LIVE).toBe(0);
    const card = popup.getBoundingClientRect();
    const player = (mounted.root.querySelector('media-container') as HTMLElement).getBoundingClientRect();
    const bar = (mounted.root.querySelector('.video-controls-bottom') as HTMLElement).getBoundingClientRect();
    expect([popup.scrollHeight <= popup.clientHeight, card.top >= player.top, card.bottom <= bar.top, popup.textContent?.includes(title)])
      .toEqual([true, true, true, true]);
  });

  it('never shows without `presentUpcoming`, while the video loops, or for the last item', LIVE_TEST, async () => {
    const mounted = mountLayer({ controls: true });
    const playlist = start(mounted);
    await seekToEnd(mounted, 2.5);
    playlist.setPresentUpcoming(3);
    mounted.layer.setLoop(true);
    await seekToEnd(mounted, 2.4);
    mounted.layer.setLoop(false);

    playlist.playLast();
    await expect.poll(() => mounted.layer.state.currentPublicId, LIVE).toBe(DEMO.dog);
    await seekToEnd(mounted, 2.5);
    expect([upcomingEvents(mounted), cardOf(mounted)]).toEqual([[], null]);
  });
});

describe('lists by tag', () => {
  it('gives the videos with a tag of the demo cloud, with their contextual metadata as `info`', LIVE_TEST, async () => {
    const { layer, media } = mountLayer();
    const items = await layer.sourcesByTag('video_race', { sourceParams: { sourceTypes: ['mp4'] } });
    const item = items.find(({ publicId }) => publicId === 'dirt_bike');
    expect(item).toEqual(expect.objectContaining({ sourceTypes: ['mp4'], info: expect.objectContaining({ title: 'Dirt Bike Race' }) }));
    // An item plays as the source options it is
    layer.source((item as PlaylistItem).publicId, item);
    await expect.poll(() => media.readyState, LIVE).toBeGreaterThanOrEqual(HTMLMediaElement.HAVE_METADATA);
    expect(media.currentSrc).toMatch(/\/video\/upload\/(.*\/)?dirt_bike\.mp4(\?|$)/);
  });

  it('rejects for a tag with no list', LIVE_TEST, async () => {
    const { layer } = mountLayer();
    await expect(layer.sourcesByTag('cld-vp-test-no-such-tag')).rejects.toThrow(/HTTP 404/);
  });
});

describe('playlist widget', () => {
  const WIDGET_ITEMS: PlaylistItem[] = [
    { publicId: DEMO.seaTurtle, sourceTypes: ['mp4'], info: { title: 'Sea turtle' } },
    { publicId: DEMO.dog, sourceTypes: ['mp4'], info: { title: 'Dog' } },
    { publicId: 'snow_horses', sourceTypes: ['mp4'] },
  ];
  const listOf = (scope: ParentNode): HTMLElement | null => scope.querySelector('.cld-plw-col-list');
  const namesOf = (scope: ParentNode): string[] => [...scope.querySelectorAll('.cld-plw-panel-item')].map(nameOf);
  const boxOf = (element: Element | null | undefined): DOMRect => (element as Element).getBoundingClientRect();
  const playerOf = ({ root }: MountedLayer): Element | null => root.querySelector('cld-videojs-player');
  const { innerWidth, innerHeight } = window;
  afterEach(() => page.viewport(innerWidth, innerHeight));

  it('shows tiles beside the player from the current item, and a click plays its item, with the focus on it', LIVE_TEST, async () => {
    await page.viewport(1024, 768);
    const mounted = mountLayer({ playlistWidget: { direction: 'vertical', total: 2 } });
    start(mounted, {}, WIDGET_ITEMS);
    await expect.poll(() => namesOf(mounted.root), LIVE).toEqual(['Now playing Sea turtle', 'Dog']);
    const list = listOf(mounted.root) as HTMLElement;
    expect(nameOf(list.querySelector('ul'))).toBe('Playlist');
    const items = list.querySelectorAll('.cld-plw-panel-item');
    expect([...items].map((item) => item.getAttribute('aria-current'))).toEqual(['true', null]);
    // The item's poster for 300 CSS pixels
    expect(list.querySelector('img')?.src).toContain('w_300');
    // A fifth of the width, the player's height, four tiles in it; the player keeps its ratio
    const [player, box] = [boxOf(playerOf(mounted)), boxOf(list)];
    expect(box.left).toBeCloseTo(player.right, 0);
    expect(box.width).toBeCloseTo(640 / 5, 0);
    expect(box.height).toBeCloseTo(player.height, 0);
    expect(boxOf(items[0]).height).toBeCloseTo(player.height / 4, 0);
    expect(player.width / player.height).toBeCloseTo(16 / 9, 1);

    await userEvent.click(items[1]);
    await expect.poll(() => mounted.layer.state.currentPublicId, LIVE).toBe(DEMO.dog);
    expect(namesOf(mounted.root)).toEqual(['Now playing Dog', 'snow_horses']);
    expect(document.activeElement).toBe(list.querySelector('[aria-current="true"]'));
    // The keyboard focus ring is on the tile
    await userEvent.tab();
    expect(getComputedStyle(document.activeElement as Element, '::after').boxShadow).toContain('inset');
  });

  it('keeps a 16:9 player without fluid, with the tiles beside it by default', LIVE_TEST, async () => {
    await page.viewport(1024, 768);
    const mounted = mountLayer({ playlistWidget: {} });
    start(mounted, {}, WIDGET_ITEMS);
    await expect.poll(() => mounted.media.readyState, LIVE).toBeGreaterThan(0);
    await expect.poll(() => boxOf(playerOf(mounted)).height, LIVE).toBeCloseTo((640 * 0.8 * 9) / 16, 0);
    expect(boxOf(listOf(mounted.root)).height).toBeCloseTo(boxOf(playerOf(mounted)).height, 0);
  });

  it('shows tiles under the player, four items by default, and `total` items on from the first with repeat', LIVE_TEST, async () => {
    await page.viewport(1024, 768);
    const mounted = mountLayer({ playlistWidget: { direction: 'horizontal' } });
    start(mounted, {}, [...WIDGET_ITEMS, ...WIDGET_ITEMS]);
    await expect.poll(() => namesOf(mounted.root), LIVE).toEqual(['Now playing Sea turtle', 'Dog', 'snow_horses', 'Sea turtle']);
    // Four 16:9 tiles across, in the root: the player keeps its ratio
    const [player, box] = [boxOf(playerOf(mounted)), boxOf(listOf(mounted.root))];
    expect(box.top).toBeCloseTo(player.bottom, 0);
    expect(box.height).toBeCloseTo((640 / 4) * (9 / 16), 0);
    expect(player.height).toBeCloseTo((640 * 9) / 16, 0);
    expect(boxOf(mounted.root).bottom).toBeCloseTo(box.bottom, 0);

    const other = mountLayer({ playlistWidget: { total: 2 } });
    start(other, { repeat: true }, WIDGET_ITEMS).playLast();
    await expect.poll(() => namesOf(other.root), LIVE).toEqual(['Now playing snow_horses', 'Sea turtle']);
  });

  it('shows rows under the player on a small screen, as v4', LIVE_TEST, async () => {
    await page.viewport(414, 896);
    const mounted = mountLayer({ playlistWidget: { direction: 'vertical' } });
    start(mounted, {}, WIDGET_ITEMS);
    await expect.poll(() => namesOf(mounted.root).length, LIVE).toBe(3);
    const list = listOf(mounted.root);
    expect(boxOf(list).top).toBeCloseTo(boxOf(playerOf(mounted)).bottom, 0);
    expect(boxOf(list?.querySelector('img')).width).toBe(144);
  });

  it('shows every item in the page element of `selector`, in the player colors and font, and warns when there is none', LIVE_TEST, async () => {
    const target = document.body.appendChild(Object.assign(document.createElement('div'), { id: 'playlist-target' }));
    const warnings = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const mounted = mountLayer({ skin: 'light', colors: { accent: '#ff0000' }, fontFace: 'inherit', playlistWidget: { selector: '#playlist-target', total: 1 } });
      const playlist = start(mounted, {}, WIDGET_ITEMS);
      await expect.poll(() => namesOf(target).length, LIVE).toBe(3);
      const colors = getComputedStyle(listOf(target) as HTMLElement);
      expect(['--color-base', '--color-accent', '--color-text'].map((name) => colors.getPropertyValue(name).trim())).toEqual(['#FFFFFF', '#ff0000', '#000000']);
      expect(colors.fontFamily).toBe(getComputedStyle(mounted.root.querySelector('.media-container') as Element).fontFamily);
      expect([listOf(mounted.root), [...mounted.root.classList].filter((name) => name.startsWith('cld-plw'))]).toEqual([null, []]);
      // It goes from the page when the playlist ends (also on dispose: the shell ends the playlist)
      playlist.end();
      expect(listOf(target)).toBeNull();

      const missing = mountLayer({ playlistWidget: { selector: '#no-such-element' } });
      start(missing, {}, WIDGET_ITEMS);
      await expect.poll(() => warnings.mock.calls.flat().join(' '), LIVE).toContain('#no-such-element');
      expect(listOf(missing.root)).toBeNull();
    } finally {
      warnings.mockRestore();
      target.remove();
    }
  });

  it('shows only with `playlistWidget` and `show` not false, waits for a list by tag, and goes when the playlist ends', LIVE_TEST, async () => {
    const plain = mountLayer({ controls: true });
    start(plain, {}, WIDGET_ITEMS);
    const hidden = mountLayer({ controls: true, playlistWidget: { show: false } });
    start(hidden, {}, WIDGET_ITEMS);
    await expect.poll(() => [buttonOf(plain, 'next'), buttonOf(hidden, 'next')].every(Boolean), LIVE).toBe(true);
    expect([listOf(plain.root), listOf(hidden.root)]).toEqual([null, null]);

    const mounted = mountLayer({ playlistWidget: { direction: 'vertical' } });
    const playlist = start(mounted, {}, null);
    await expect.poll(() => listOf(mounted.root), LIVE).not.toBeNull();
    expect(namesOf(mounted.root)).toEqual([]);
    playlist.ready(WIDGET_ITEMS);
    expect(namesOf(mounted.root)).toHaveLength(3);
    playlist.end();
    expect([listOf(mounted.root), [...mounted.root.classList].filter((name) => name.startsWith('cld-plw'))]).toEqual([null, []]);
  });
});
