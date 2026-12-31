// Autoplay on scroll (T109, v4 `autoplayMode: 'on-scroll'`): the player plays while at least half of it is in the
// viewport, and pauses when it is not (unless it floats then, v4). Once something else plays or pauses it (the viewer,
// the integrator, the end of the video), the scroll leaves it alone, as v4.
import type { FeatureContext, Teardown } from '../../player/context.js';

// v4 `fraction`
const VISIBLE = 0.5;

// Players that something else than the scroll played or paused
const released = new WeakSet<Element>();

export function setup({ media, root, player, options, signal, on }: FeatureContext): Teardown {
  if (released.has(player)) return;
  const floats = options.floatingWhenNotVisible !== 'none';
  // The event that the last scroll action gives: not a release
  let asked: string | null = null;
  let visible = false;
  const update = (): void => {
    if (visible && media.paused) {
      asked = 'play';
      // A browser that blocks autoplay (an unmuted player): the next play is the viewer's. The ad gate also ends this
      // play, with its pause; the content that plays after the ad is still the scroll's
      media.play().catch(({ name }: DOMException) => {
        if (name === 'NotAllowedError' && asked === 'play') asked = null;
      });
    } else if (!visible && !media.paused && !floats) {
      asked = 'pause';
      media.pause();
    }
  };
  const observer = new IntersectionObserver(([entry]) => {
    visible = (entry?.intersectionRatio ?? 0) >= VISIBLE;
    update();
  }, { threshold: VISIBLE });
  observer.observe(root);
  // A new src pauses the media with no event; a source that waits for its engine gets it after the first check
  media.addEventListener('loadstart', update, { signal });

  // The public events: the ad gate's own pause and play are not a release
  const onPlayback = (type: 'play' | 'pause') => (): void => {
    if (type === asked) {
      asked = null;
      // Scrolled away during the pre-roll
      update();
      return;
    }
    released.add(player);
    observer.disconnect();
  };
  on('play', onPlayback('play'));
  on('pause', onPlayback('pause'));
  return () => observer.disconnect();
}
