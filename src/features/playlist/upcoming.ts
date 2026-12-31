// The upcoming-video card (T101, FR-021): the next item in the corner, from `presentUpcoming` seconds before the end
// of an item until just before it, as v4. It is an overlay of the generic overlay feature (FR-039), made at its first
// show for each item, so a playlist without `presentUpcoming` loads no overlay code.
import { deferredOverlay, type Overlay, type OwnOverlaySpec } from '../../core/overlay.js';
import type { PlaylistItem, PlaylistLink } from '../../core/playlist/types.js';
import { showsUpcoming } from '../../core/playlist/upcoming.js';
import type { Source } from '../../core/source/types.js';
import type { FeatureContext } from '../../player/context.js';
import { HIDDEN_LABEL, playerText } from '../shared/text.js';

/** What the card needs from the layer: the overlay feature, and an item's source (its poster and title). */
export type UpcomingContext = Pick<FeatureContext, 'media' | 'emit' | 'addOverlay' | 'sourceOf'>;

/** The next icon of the control bar's next button, with the button's name as hidden text (v4: an icon alone). */
function nextLabel(): DocumentFragment {
  const icon = Object.assign(document.createElement('media-icon'), { className: 'media-button-icon' });
  icon.setAttribute('family', 'compat');
  icon.setAttribute('name', 'next-item');
  const label = document.createDocumentFragment();
  label.append(icon, playerText('playlist.next', 'Next video', HIDDEN_LABEL));
  return label;
}

// Video.js has no text for these: English until a locale has one
function cardOf(item: PlaylistItem, { info, poster }: Source, playNext: () => void): OwnOverlaySpec {
  return {
    placement: 'corner',
    // The skin sizes it, and makes a click anywhere on it the action's click
    className: 'cld-upcoming',
    // As v4: no close button; the card goes by itself before the end
    dismissible: false,
    content: {
      ...(poster && { image: poster.url }),
      title: playerText('playlist.nextUp', 'Next up'),
      text: info.title || item.publicId,
      actions: [{ label: nextLabel(), onClick: playNext }],
    },
  };
}

/** Shows the card of the next item near the end of each item of `playlist`, until it ends. */
export function presentUpcoming({ media, emit, addOverlay, sourceOf }: UpcomingContext, playlist: PlaylistLink, playNext: () => void): void {
  const { signal } = playlist;
  let card: Overlay | null = null;
  let shown = false;

  const update = (): void => {
    const delay = playlist.presentUpcoming();
    const next = playlist.upcoming();
    const show = delay !== false && next !== null && showsUpcoming(media, delay, media.loop);
    if (show === shown) return;
    shown = show;
    if (show) {
      card ??= deferredOverlay(addOverlay(cardOf(next, sourceOf(next), playNext)));
      card.show();
    } else card?.hide();
    emit(show ? 'upcomingvideoshow' : 'upcomingvideohide');
  };

  // A new load (the next item, or the same one again) takes the card with the old source: the next load makes its
  // own. Not on the playlist change: until the new media loads, the media still tells the old item's time.
  const reset = (): void => {
    card?.remove();
    card = null;
    if (shown) emit('upcomingvideohide');
    shown = false;
  };
  media.addEventListener('timeupdate', update, { signal });
  media.addEventListener('loadstart', reset, { signal });
  signal.addEventListener('abort', reset, { once: true });
}
