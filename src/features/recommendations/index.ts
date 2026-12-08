// The recommendations end screen (T102, FR-021), as v4: with `autoShowRecommendations`, up to four of the source's
// `recommendations` show when it ends. The first one is large, with its subtitle and description; the others are
// tiles. A click loads that source and plays it. It is a `full` overlay of the overlay feature (FR-039), so the skin's
// dialog styles it; a replay or a seek takes it away, and the next source removes it.
import { deferredOverlay, type Overlay } from '../../core/overlay.js';
import type { PlaylistItem } from '../../core/playlist/types.js';
import type { Source } from '../../core/source/types.js';
import type { FeatureContext } from '../../player/context.js';
import { HIDDEN_LABEL, playerText } from '../shared/text.js';

// One large item and three tiles, as v4
const MAX_ITEMS = 4;
// The tile poster width in CSS pixels, as the playlist widget (v4)
const TILE_WIDTH = 300;

const make = (tag: string, className: string, text?: string | Node): HTMLElement => {
  const element = Object.assign(document.createElement(tag), { className });
  if (text) element.append(text);
  return element;
};

/**
 * An item: its poster and its title button, and, on the large item, the subtitle and the description. The button's
 * `::after` covers the item (skin CSS), so a click anywhere on it plays; the name of the button is the title alone.
 */
function itemOf(item: PlaylistItem, { info, poster }: Source, large: boolean, onClick: () => void): HTMLElement {
  const entry = make('li', 'cld-recommendation');
  // The decorative poster (`alt=""`) in a 16:9 frame, which shows also before it loads and without one
  const frame = entry.appendChild(make('div', 'cld-recommendation-poster'));
  if (poster) frame.append(Object.assign(document.createElement('img'), { src: poster.url, alt: '' }));
  const text = entry.appendChild(make('div', 'cld-recommendation-info'));
  // `type="button"`: never submits a form the integrator put the player in
  const button = Object.assign(make('button', 'cld-recommendation-title', info.title || item.publicId), { type: 'button' });
  button.addEventListener('click', onClick);
  text.append(button);
  if (large) {
    // `info.description` of the source is the subtitle (v4 `info()`); the end screen shows the item's own description
    const { description } = item.info ?? {};
    if (info.subtitle) text.append(make('p', 'cld-recommendation-subtitle', info.subtitle));
    if (description && description !== info.subtitle) text.append(make('p', 'cld-recommendation-description', description));
  }
  return entry;
}

/** The end screen of the source: none without items, and none for a list that comes after the next source. */
export async function setup({ media, signal, source, on, loadSource, play, addOverlay, sourceOf }: FeatureContext): Promise<void> {
  const { recommendations } = source.features;
  const list = await (typeof recommendations === 'function' ? recommendations() : recommendations ?? []);
  const items = list.filter((item): item is PlaylistItem => typeof item?.publicId === 'string').slice(0, MAX_ITEMS);
  if (!items.length) return;

  const choose = (item: PlaylistItem) => (): void => {
    loadSource(item.publicId, item);
    play();
  };
  const screen = (): HTMLElement => {
    const element = make('div', 'cld-recommendations');
    // Names the dialog. Video.js has no text for it: English until a locale has one.
    element.append(make('p', `media-dialog-title ${HIDDEN_LABEL}`, playerText('recommendations.title', 'Recommended videos')));
    const entries = items.map((item, index) => itemOf(item, sourceOf(item, index ? TILE_WIDTH : undefined), !index, choose(item)));
    element.appendChild(make('ul', 'cld-recommendations-list')).append(...entries);
    return element;
  };

  // Made at the first end, and its posters loaded then: a source that never ends loads no overlay code
  let overlay: Overlay | undefined;
  // The public `ended`: it comes after a post-roll
  on('ended', () => {
    overlay ??= deferredOverlay(addOverlay({ placement: 'full', content: screen }));
    overlay.show();
  });
  for (const type of ['play', 'seeking']) media.addEventListener(type, () => overlay?.hide(), { signal });
}
