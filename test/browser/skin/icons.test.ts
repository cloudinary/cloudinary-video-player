// The v4 icons (T084, D-20): the skin and the feature menus draw the v4 SVGs, in the text color of each skin.
import { afterEach, describe, expect, it } from 'vitest';
import { PlaylistController } from '../../../src/shell/playlist.ts';
import { DEMO, LIVE, LIVE_TEST, type MountedLayer, mountLayer, unmountLayers } from '../helpers/layer.ts';

afterEach(unmountLayers);

// Each module exports one SVG; the skin registers it under the file name, the settings icon as `gear`
const V4: Record<string, string> = {};
for (const [path, module] of Object.entries(import.meta.glob<Record<string, string>>('../../../src/icons/*.ts', { eager: true }))) {
  const file = path.slice(path.lastIndexOf('/') + 1, -'.ts'.length);
  V4[file === 'settings' ? 'gear' : file] = Object.values(module)[0] as string;
}

const shapes = (root: ParentNode): string[] => [...root.querySelectorAll('path')].map((path) => path.getAttribute('d') ?? '');
const parse = (svg: string): Document => new DOMParser().parseFromString(svg, 'image/svg+xml');

/** Every control (and the speed, source, chapters and captions menu chunks, an overlay, the playlist and download buttons), started so that all of them show. */
async function startAll(options = {}): Promise<MountedLayer> {
  const mounted = mountLayer({ controls: true, showJumpControls: true, pictureInPictureToggle: true, playbackRates: [1, 2], chaptersButton: true, ...options });
  // No default track, so no caption file loads; the object form of chapters loads no file either
  mounted.layer.source(DEMO.seaTurtle, {
    sourceTypes: ['mp4'],
    download: true,
    videoSources: [{ publicId: DEMO.seaTurtle }],
    chapters: { 0: 'One', 2: 'Two' },
    textTracks: { captions: { url: 'https://captions.example.com/en.vtt' } },
  });
  await mounted.media.play();
  mounted.media.pause();
  // The close button of an overlay
  (await mounted.layer.addOverlay({ content: { title: 'Icons' }, placement: 'corner' })).show();
  mounted.layer.attachPlaylist(new PlaylistController({ player: null, load: () => {}, created: () => {} }));
  for (const name of ['check', 'captions-on', 'chapters', 'close', 'next-item', 'download', 'source-switcher']) await expect.poll(() => mounted.root.querySelector(`media-icon[name="${name}"] svg`), LIVE).not.toBeNull();
  return mounted;
}

const v4Icons = ({ root }: MountedLayer): HTMLElement[] =>
  [...root.querySelectorAll<HTMLElement>('media-icon')].filter((icon) => (icon.getAttribute('name') ?? '') in V4);

describe('icons', () => {
  it('draws the v4 icons in the skin and the speed menu, at their size', LIVE_TEST, async () => {
    const mounted = await startAll();
    const icons = v4Icons(mounted);
    // The skin and the menus use every v4 icon but the settings gear, which the quality menu loads with HLS and DASH, and
    // the busy download icon, which shows only while Cloudinary prepares the file (the download test), and the info icon
    // of the error display (the error display test)
    expect(new Set(icons.map((icon) => icon.getAttribute('name')))).toEqual(new Set(Object.keys(V4).filter((name) => !['gear', 'downloading', 'info'].includes(name))));
    for (const icon of icons) {
      const name = icon.getAttribute('name') as string;
      expect(shapes(icon), name).toEqual(shapes(parse(V4[name] as string)));
      if (!icon.checkVisibility()) continue;
      const { width, height } = (icon.querySelector('svg') as SVGElement).getBoundingClientRect();
      expect(width * height, name).toBeGreaterThan(0);
    }
    // The jump icons draw the 10: at their design size
    for (const name of ['seek-backward', 'seek-forward']) {
      expect((mounted.root.querySelector(`media-icon[name="${name}"]`) as HTMLElement).offsetWidth, name).toBe(24);
    }
  });

  for (const { label, options, color } of [
    { label: 'the dark skin', options: {}, color: 'rgb(255, 255, 255)' },
    { label: 'the light skin', options: { skin: 'light' }, color: 'rgb(0, 0, 0)' },
    { label: 'a custom text color', options: { colors: { text: '#00ff00' } }, color: 'rgb(0, 255, 0)' },
  ]) {
    it(`draws them in the text color of ${label}`, LIVE_TEST, async () => {
      const mounted = await startAll(options);
      const icons = v4Icons(mounted);
      expect(icons.length).toBeGreaterThan(10);
      for (const icon of icons) {
        for (const path of icon.querySelectorAll('path')) expect(getComputedStyle(path).fill, icon.getAttribute('name') ?? '').toBe(color);
      }
    });
  }
});
