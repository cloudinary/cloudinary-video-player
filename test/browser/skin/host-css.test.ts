// The CSS of the page around the player: its element rules (resets, frameworks) do not reach into the player, and its
// class rules do (theme.css: customer CSS wins over the skin).
import { afterEach, expect, it } from 'vitest';
import '../../../src/shell/shell.css';
import { type MountedLayer, mountLayer, unmountLayers } from '../helpers/layer.ts';

const sheets: HTMLStyleElement[] = [];
/** Page CSS before the player's (`prepend`) or after it. */
const pageCss = (css: string, where: 'prepend' | 'append' = 'append'): void => {
  const sheet = Object.assign(document.createElement('style'), { textContent: css });
  document.head[where](sheet);
  sheets.push(sheet);
};

afterEach(() => {
  unmountLayers();
  for (const sheet of sheets.splice(0)) sheet.remove();
});

const RESETS = `
  * { margin: 0; padding: 0; box-sizing: content-box }
  button { width: 100%; margin-bottom: 1rem; padding: 20px; background: red; border: 3px solid }
  img, video, svg { max-width: 50%; height: auto; border: 3px solid }
  p { margin: 0 0 1rem; color: red; font-size: 40px }
  a { color: red; text-decoration: underline }
`;

const PROPERTIES = ['width', 'height', 'margin', 'padding', 'border', 'color', 'fontSize', 'backgroundColor', 'maxWidth', 'boxSizing', 'textDecoration'] as const;

/** Every element of the player with the styles that the resets set. */
const look = ({ root }: MountedLayer): string[] =>
  [...root.querySelectorAll<HTMLElement>('*')].map((element) => {
    const style = getComputedStyle(element);
    return `${element.localName}.${element.getAttribute('class')} ${PROPERTIES.map((property) => style[property]).join(' | ')}`;
  });

/** A player with the parts that hold native `button`, `img`, `p` and `a` elements. */
async function mount(): Promise<MountedLayer> {
  const mounted = mountLayer({ controls: true, showLogo: true, preload: 'none' });
  const lazy = '<div class="media-skin cld-lazy" data-theme="compat"><button type="button" class="cld-lazy-play"></button></div>';
  mounted.root.insertAdjacentHTML('beforeend', lazy);
  const overlay = await mounted.layer.addOverlay({ content: { title: 'Title', text: 'Text', image: 'data:,', actions: [{ label: 'Go', onClick: () => {} }] } });
  overlay.show();
  return mounted;
}

it('keeps its look on a page with element resets', async () => {
  const mounted = await mount();
  // The transitions of the overlay
  for (const animation of mounted.root.getAnimations({ subtree: true })) animation.finish();
  const before = look(mounted);
  expect(before.filter((line) => /^(button|p|img|video)\./.test(line)).length).toBeGreaterThan(5);
  pageCss('.cld-video-player * { transition: none !important }');
  pageCss(RESETS);
  expect(look(mounted)).toEqual(before);
});

it.each(['prepend', 'append'] as const)('takes the class rules of the page (%s)', async (where) => {
  pageCss('.media-play-button { width: 77px } .cld-video-player button { width: 66px } .media-dialog-title { color: rgb(1, 2, 3) }', where);
  const { root } = await mount();
  const styleOf = (selector: string): CSSStyleDeclaration => getComputedStyle(root.querySelector(selector) as Element);
  expect([
    styleOf('.video-controls-row .media-play-button').width,
    styleOf('.cld-overlay-close').width,
    styleOf('.cld-overlay .media-dialog-title').color,
  ]).toEqual(['77px', '66px', 'rgb(1, 2, 3)']);
});

it('leaves the page rules on an element given to addOverlay()', async () => {
  pageCss('h2, h2 b { color: rgb(1, 2, 3); font-size: 40px }');
  const content = Object.assign(document.createElement('div'), { innerHTML: '<h2>Title <b>two</b></h2>' });
  const mounted = mountLayer({ controls: true, preload: 'none' });
  const overlay = await mounted.layer.addOverlay({ content });
  overlay.show();
  const styles = [...content.querySelectorAll('h2, b')].map((element) => getComputedStyle(element));
  expect(styles.map(({ color, fontSize }) => `${color} ${fontSize}`)).toEqual(['rgb(1, 2, 3) 40px', 'rgb(1, 2, 3) 40px']);
});
