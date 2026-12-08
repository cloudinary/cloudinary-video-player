// The source switcher (T107, v4 `videoSources`) on the real layer: its place among the menus whatever chunk loads
// first, the items, a pick with the keyboard, and the first item without a public ID.
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { registerI18n } from '@videojs/html';
import type { VideoSourceItem } from '../../../src/core/options/types.ts';
import { DEMO, LIVE, LIVE_TEST, type MountedLayer, mountLayer, nameOf, unmountLayers } from '../helpers/layer.ts';

afterEach(unmountLayers);

const SOURCES: VideoSourceItem[] = [
  { publicId: DEMO.dog, label: 'Dog', sourceTypes: ['mp4'] },
  { publicId: DEMO.seaTurtle, sourceTypes: ['mp4'] },
];
// No default track, so no caption file loads
const CAPTIONS = { captions: { url: 'https://captions.example.com/en.vtt' } };

const buttonOf = ({ root }: MountedLayer): HTMLButtonElement | null => root.querySelector('.cld-source-switcher-button');
const items = ({ root }: MountedLayer): HTMLElement[] => [...root.querySelectorAll<HTMLElement>('.cld-source-switcher-popup media-menu-radio-item')];
const labels = (mounted: MountedLayer): string[] => items(mounted).map((item) => item.textContent?.trim() ?? '');
const checked = (mounted: MountedLayer): string[] =>
  items(mounted).filter((item) => item.getAttribute('aria-checked') === 'true').map((item) => item.textContent?.trim() ?? '');

// The menu buttons at the end of the control bar, in order
const MENUS = { '.media-playback-rate-button': 'speed', '.cld-source-switcher-button': 'sources', '.media-chapters-button': 'chapters', '.media-captions-button': 'captions' };
const menuOrder = ({ root }: MountedLayer): string[] =>
  [...root.querySelectorAll('.video-controls-row > .video-controls-group:last-child > *')].flatMap((element) =>
    Object.entries(MENUS).filter(([selector]) => element.matches(selector)).map(([, name]) => name));

/** Loads `options` on `mounted` and waits until the `menus` show; the logo is last, so all features are set up. */
async function show(mounted: MountedLayer, publicId: string, options: object, menus: number): Promise<void> {
  mounted.layer.source(publicId, { sourceTypes: ['mp4'], ...options });
  await expect.poll(() => mounted.root.querySelector('.cld-logo') && menuOrder(mounted).length, LIVE).toBe(menus);
}

describe('source switcher', () => {
  it('goes after the speed button and before chapters and captions, whatever loads first; none without a list', LIVE_TEST, async () => {
    const mounted = mountLayer({ controls: true, playbackRates: [1, 2], chaptersButton: true });
    const others = { chapters: { 0: 'One' }, textTracks: CAPTIONS };
    await show(mounted, DEMO.dog, others, 3);
    // Its chunk loads after the others (set up already)
    await show(mounted, DEMO.dog, { ...others, videoSources: SOURCES }, 4);
    expect(menuOrder(mounted)).toEqual(['speed', 'sources', 'chapters', 'captions']);
    // Every chunk loaded: the source switcher sets up first, and the chapters and captions buttons go after it
    await show(mounted, DEMO.seaTurtle, { ...others, videoSources: SOURCES }, 4);
    expect(menuOrder(mounted)).toEqual(['speed', 'sources', 'chapters', 'captions']);
    await show(mounted, DEMO.dog, { textTracks: CAPTIONS, videoSources: SOURCES }, 3);
    expect(menuOrder(mounted)).toEqual(['speed', 'sources', 'captions']);
    await show(mounted, DEMO.dog, { textTracks: CAPTIONS }, 2);
    expect(buttonOf(mounted)).toBeNull();
  });

  it('lists the labels (else the public IDs) with the current source checked, and the v4 icon', LIVE_TEST, async () => {
    const mounted = mountLayer({ controls: true });
    await show(mounted, DEMO.seaTurtle, { videoSources: SOURCES }, 1);
    const button = buttonOf(mounted) as HTMLButtonElement;
    // One name, a Video.js text: the button, its tooltip and the list
    const group = mounted.root.querySelector('.cld-source-switcher-popup media-menu-radio-group');
    expect([button.type, nameOf(button), nameOf(button.nextElementSibling), nameOf(group)]).toEqual(['button', 'Sources', 'Sources', 'Sources']);
    expect([labels(mounted), checked(mounted)]).toEqual([['Dog', 'sea_turtle'], ['sea_turtle']]);
    await expect.poll(() => button.querySelector('media-icon[name="source-switcher"] svg'), LIVE).not.toBeNull();
    // A source that is not in the list: none checked (v4 checked the first)
    await show(mounted, DEMO.dog, { videoSources: SOURCES.slice(1) }, 1);
    expect(checked(mounted)).toEqual([]);
  });

  it('takes its name from the player locale: a Video.js text, translated with `registerI18n`', LIVE_TEST, async () => {
    registerI18n('fr', { menu: { sources: 'Vidéos' } });
    const mounted = mountLayer({ controls: true });
    mounted.root.lang = 'fr';
    await show(mounted, DEMO.seaTurtle, { videoSources: SOURCES }, 1);
    const button = buttonOf(mounted) as HTMLButtonElement;
    const group = mounted.root.querySelector('.cld-source-switcher-popup media-menu-radio-group');
    await expect.poll(() => [nameOf(button), nameOf(button.nextElementSibling), nameOf(group)], LIVE).toEqual(['Vidéos', 'Vidéos', 'Vidéos']);
  });

  it('loads the picked source with its own options and the list; the focus goes to the play button', LIVE_TEST, async () => {
    const mounted = mountLayer({ controls: true });
    await show(mounted, DEMO.dog, { videoSources: SOURCES, transformation: { effect: 'sepia' } }, 1);
    // The Compat skin shows the control bar once playback starts
    await mounted.media.play();
    mounted.media.pause();
    await expect.poll(() => mounted.media.readyState, LIVE).toBeGreaterThanOrEqual(HTMLMediaElement.HAVE_METADATA);
    mounted.media.currentTime = 1;
    const button = buttonOf(mounted) as HTMLButtonElement;
    await expect.poll(() => getComputedStyle(button).visibility, LIVE).toBe('visible');
    await expect.poll(() => button.getAttribute('aria-haspopup'), LIVE).toBe('menu');

    // The current source again: nothing loads
    (items(mounted)[0] as HTMLElement).click();
    expect(mounted.count('sourcechanged')).toBe(1);

    button.focus();
    await userEvent.keyboard('{Enter}'); // opens, on the current source
    const focused = (): string | null | undefined => document.activeElement?.getAttribute('value');
    await expect.poll(focused, LIVE).toBe('0');
    await userEvent.keyboard('{ArrowDown}');
    await expect.poll(focused, LIVE).toBe('1');
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => mounted.count('sourcechanged'), LIVE).toBe(2);
    expect(mounted.dataOf('sourcechanged')[1]).toMatchObject({ sourceOptions: { sourceTypes: ['mp4'], videoSources: SOURCES } });
    expect(mounted.layer.state.currentPublicId).toBe(DEMO.seaTurtle);
    // Its own options only: not the transformation of the source before
    await expect.poll(() => mounted.media.currentSrc, LIVE).toMatch(/\/video\/upload\/[^/]*\/?sea_turtle\.mp4/);
    expect(mounted.media.currentSrc).not.toContain('e_sepia');
    await expect.poll(() => checked(mounted), LIVE).toEqual(['sea_turtle']);
    await expect.poll(() => document.activeElement?.matches('.video-controls-center-play'), LIVE).toBe(true);
  });

  it('loads the first item when the options have no public ID (v4)', LIVE_TEST, async () => {
    const mounted = mountLayer({ controls: true, videoSources: SOURCES });
    await expect.poll(() => mounted.count('sourcechanged'), LIVE).toBe(1);
    expect(mounted.dataOf('sourcechanged')[0]).toMatchObject({ sourceOptions: { sourceTypes: ['mp4'], videoSources: SOURCES } });
    expect(mounted.layer.state.currentPublicId).toBe(DEMO.dog);
    await expect.poll(() => checked(mounted), LIVE).toEqual(['Dog']);
  });
});
