// The playlist widget (T100, FR-021): the playlist items as thumbnails that play on a click, as v4. Beside the player
// (`vertical`) or under it (`horizontal`), the widget is a sibling of the player in the root: the player element never
// moves, because a moved <video> pauses and the Video.js elements would connect again. With `selector`, it shows every
// item in the page's element. The layer loads this chunk only with `playlistWidget`.
import { warn } from '../../core/log.js';
import { PLAYLIST_WIDGET_DEFAULTS } from '../../core/options/defaults.js';
import type { PlaylistWidgetOptions } from '../../core/options/types.js';
import type { PlaylistItem, PlaylistLink } from '../../core/playlist/types.js';
import type { Source } from '../../core/source/types.js';
import { HIDDEN_LABEL, playerText } from '../shared/text.js';

/** What the widget needs from the layer. */
export interface WidgetContext {
  readonly root: HTMLElement;
  /** The source an item loads as; its poster for a display `width` CSS pixels wide. */
  sourceOf(item: PlaylistItem, width?: number): Source;
}

// The thumbnail width in CSS pixels, as v4
const THUMBNAIL_WIDTH = 300;
// The v4 color variables (theme.css and the `colors` option) and the `fontFace` font: a widget in the page's element
// takes the player's along
const PLAYER_STYLE = ['--color-base', '--color-accent', '--color-text', '--media-font-family'];

// The hidden list name finds its list by document ID: unique per widget
let widgets = 0;

// Every item, or `total` items from the current one, and on from the first item with `repeat` (v4). None while a list
// by tag loads.
function indexesOf(playlist: PlaylistLink, total: number): number[] {
  const length = playlist.length();
  const current = playlist.currentIndex();
  if (current < 0) return [];
  if (total <= 0) return [...playlist.list().keys()];
  const count = Math.min(total, playlist.repeat() ? length : length - current);
  return Array.from({ length: count }, (_, offset) => (current + offset) % length);
}

// A button with the thumbnail and the title. Its name is the title, after "Now playing" on the current item.
function itemOf(item: PlaylistItem, { info, poster }: Source, current: boolean, play: () => void): HTMLLIElement {
  const entry = document.createElement('li');
  const button = entry.appendChild(Object.assign(document.createElement('button'), { type: 'button', className: 'cld-plw-panel-item' }));
  if (current) button.setAttribute('aria-current', 'true');
  if (poster) button.append(Object.assign(document.createElement('img'), { className: 'cld-plw-item-thumbnail', src: poster.url, alt: '', loading: 'lazy' }));
  const text = button.appendChild(Object.assign(document.createElement('span'), { className: 'cld-plw-item-info' }));
  if (current) text.append(playerText('playlist.nowPlaying', 'Now playing', 'cld-plw-item-title-curr'), ' ');
  text.append(Object.assign(document.createElement('span'), { className: 'cld-plw-item-title', textContent: info.title || item.publicId }));
  button.addEventListener('click', play);
  return entry;
}

/** Shows the widget of `playlist` until it ends. */
export function addWidget({ root, sourceOf }: WidgetContext, playlist: PlaylistLink, options: PlaylistWidgetOptions): void {
  const { signal } = playlist;
  if (signal.aborted) return;
  const { direction, total = 0, selector } = { ...PLAYLIST_WIDGET_DEFAULTS, ...options };
  const target = selector === undefined ? root : document.querySelector<HTMLElement>(selector);
  if (!target) {
    warn(`No element for the playlist widget selector "${selector}"`);
    return;
  }
  const layout = target === root ? ['cld-plw-layout', `cld-plw-${direction}`] : [];

  // The skin theme (tokens and resets, as the lazy cover) and an own translation provider: the widget is outside the
  // player's
  const list = Object.assign(document.createElement('div'), { className: `media-skin cld-plw-col-list${target === root ? '' : ' cld-plw-custom'}` });
  Object.assign(list.dataset, { theme: 'compat', preset: 'video' });
  if (target !== root) {
    const style = getComputedStyle(root);
    for (const name of PLAYER_STYLE) list.style.setProperty(name, style.getPropertyValue(name));
  }
  const i18n = list.appendChild(document.createElement('media-i18n'));
  const name = i18n.appendChild(playerText('playlist.list', 'Playlist', HIDDEN_LABEL));
  name.id = `cld-plw-${++widgets}`;
  const panel = i18n.appendChild(Object.assign(document.createElement('ul'), { className: 'cld-plw-panel' }));
  panel.setAttribute('aria-labelledby', name.id);

  const render = (): void => {
    const focused = panel.contains(document.activeElement);
    const current = playlist.currentIndex();
    const items = playlist.list();
    panel.replaceChildren(
      ...indexesOf(playlist, target === root ? total : 0).map((index) =>
        itemOf(items[index], sourceOf(items[index], THUMBNAIL_WIDTH), index === current, () => playlist.playAtIndex(index)),
      ),
    );
    // The focus stays in the list, on the current item: after a click, the item it played
    if (focused) panel.querySelector<HTMLElement>('[aria-current]')?.focus();
  };
  render();
  playlist.onChange(render);

  root.classList.add(...layout);
  target.append(list);
  signal.addEventListener(
    'abort',
    () => {
      list.remove();
      root.classList.remove(...layout);
    },
    { once: true },
  );
}
