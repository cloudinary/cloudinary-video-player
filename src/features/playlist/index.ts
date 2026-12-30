// The playlist controls (T099, FR-021): the previous and next buttons around the play button of the control bar,
// the auto-advance and the upcoming-video card (T101), as v4; and the list by tag. The shell keeps the playlist; the layer loads this chunk on the first
// `playlist()`, `playlistByTag()` or `sourcesByTag()` call. The buttons reuse the skin's button look, also when
// disabled at the ends of the list.
import { registerIcons } from '@videojs/html/icons';
import { itemsFromList, listUrl } from '../../core/playlist/by-tag.js';
import type { ByTagOptions, PlaylistItem, PlaylistLink } from '../../core/playlist/types.js';
import type { CloudConfig } from '../../core/options/types.js';
import { nextItemIcon } from '../../icons/next-item.js';
import { previousItemIcon } from '../../icons/previous-item.js';
import type { FeatureContext } from '../../player/context.js';
import { HIDDEN_LABEL } from '../shared/text.js';
import { presentUpcoming, type UpcomingContext } from './upcoming.js';

registerIcons('compat', { 'previous-item': previousItemIcon, 'next-item': nextItemIcon });

/** The items of the videos with `tag` (v4 `sourcesByTag`). Rejects when the cloud gives no list. */
export async function sourcesByTag(tag: string, cloud: CloudConfig, options?: ByTagOptions): Promise<PlaylistItem[]> {
  const response = await fetch(listUrl(tag, cloud));
  if (!response.ok) throw new Error(`cloudinary: no video list for the tag "${tag}" (HTTP ${response.status})`);
  return itemsFromList(await response.json(), options);
}

// `type="button"`: never submits a form the integrator put the player in. Video.js has no text for these: English
// until a locale has one (`playlist.previous`, `playlist.next`).
const button = (id: string, name: string, label: string): string => `
<button type="button" class="media-button cld-playlist-${name}" id="${id}-${name}">
<media-icon family="compat" name="${name}-item" class="media-button-icon">
</media-icon>
<media-text class="${HIDDEN_LABEL}" token="playlist.${name}">${label}</media-text>
</button>
<media-tooltip trigger="${id}-${name}" side="top" class="media-popup media-popup-safe-area media-popup-transition media-tooltip-popup">
<media-text token="playlist.${name}">${label}</media-text>
</media-tooltip>`;

const fragmentOf = (html: string): DocumentFragment => document.createRange().createContextualFragment(html);

// `trigger` finds its button by document ID: unique per player
let controls = 0;

/** Adds the buttons, the auto-advance and the upcoming card of `playlist` until it ends. */
export function addControls(context: Pick<FeatureContext, 'player' | 'on'> & UpcomingContext, playlist: PlaylistLink): void {
  const { media, player, on } = context;
  const { signal } = playlist;
  if (signal.aborted) return;
  const id = `cld-vp-playlist-${++controls}`;
  const previous = fragmentOf(button(id, 'previous', 'Previous video'));
  const next = fragmentOf(button(id, 'next', 'Next video'));
  const [previousButton, nextButton] = [previous, next].map((part) => part.querySelector('button') as HTMLButtonElement);
  const parts = [...previous.children, ...next.children];
  // A dimmed button does nothing: while a list by tag loads, a move would otherwise wait for the list
  const onClick = (target: HTMLButtonElement, move: () => void): void =>
    target.addEventListener('click', () => {
      if (target.getAttribute('aria-disabled') !== 'true') move();
    });
  onClick(previousButton, () => playlist.playPrevious());
  onClick(nextButton, () => playlist.playNext());
  // Around the play button of the control bar (after its tooltip), as v4
  const play = player.querySelector('.video-controls-start > media-play-button') as HTMLElement;
  play.before(previous);
  (play.nextElementSibling ?? play).after(next);

  // `aria-disabled`, not `disabled`: the focus stays on the button at the end of the list
  const update = (): void => {
    const index = playlist.currentIndex();
    previousButton.setAttribute('aria-disabled', String(index <= 0));
    nextButton.setAttribute('aria-disabled', String(index < 0 || (!playlist.repeat() && index >= playlist.length() - 1)));
  };
  update();
  playlist.onChange(update);

  // The next item after the delay, unless the viewer played or sought meanwhile (the media is no longer ended). The
  // public `ended`: it comes after a post-roll.
  let timer = 0;
  on('ended', () => {
    const delay = playlist.autoAdvance();
    if (delay === false) return;
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      if (media.ended) playlist.playNext();
    }, delay * 1000);
  });
  signal.addEventListener(
    'abort',
    () => {
      window.clearTimeout(timer);
      for (const part of parts) part.remove();
    },
    { once: true },
  );

  // The card goes with its item: the focus goes to the next button of the control bar (without a bar, to the player),
  // not to the page
  presentUpcoming(context, playlist, () => {
    const target = nextButton.checkVisibility() ? nextButton : (player.querySelector('media-container') as HTMLElement);
    target.focus();
    playlist.playNext();
  });
}
