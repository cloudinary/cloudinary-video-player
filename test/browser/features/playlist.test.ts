// The playlist controls on the real layer (T099, FR-021, US6) with live `demo` media: the previous and next buttons,
// the auto-advance, the end of a playlist, and the lists by tag.
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { PlaylistOptions } from '../../../src/core/playlist/state.ts';
import type { PlaylistItem } from '../../../src/core/playlist/types.ts';
import { PlaylistController } from '../../../src/shell/playlist.ts';
import { DEMO, LIVE, LIVE_TEST, type MountedLayer, mountLayer, unmountLayers } from '../helpers/layer.ts';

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
    expect([previous?.type, previous?.getAttribute('aria-label'), next?.getAttribute('aria-label')]).toEqual(['button', 'Previous video', 'Next video']);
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
    expect([popup?.getAttribute('aria-label'), card.querySelector('.media-dialog-description')?.textContent, card.querySelector('.cld-overlay-close')])
      .toEqual(['Next up', DEMO.dog, null]);
    // The next item's poster (the next test checks it is the same URL)
    expect(card.querySelector('img')?.src).toMatch(/^https:/);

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
