// Autoplay on scroll (T109, v4 `autoplayMode: 'on-scroll'`): the player plays while at least half of it is in the
// viewport, and pauses when it is not (unless it floats then, v4). Once something else plays or pauses it (the viewer,
// the integrator, the end of the video), the scroll leaves it alone, as v4.
import type { FeatureContext, Teardown } from '../../player/context.js';

// v4 `fraction`
const VISIBLE = 0.5;

// Players that something else than the scroll played or paused
const released = new WeakSet<Element>();
// Players that played when their source changed: the player resumes them on the new source (`create.ts`), not the
// viewer
const resuming = new WeakSet<Element>();

export function setup({ media, root, player, options, signal }: FeatureContext): Teardown {
  if (released.has(player)) return;
  const floats = options.floatingWhenNotVisible !== 'none';
  // The event that the last scroll action (or the resume) gives: not a release
  let asked: string | null = resuming.delete(player) ? 'play' : null;
  const observer = new IntersectionObserver(([entry]) => {
    const visible = (entry?.intersectionRatio ?? 0) >= VISIBLE;
    if (visible && media.paused) {
      asked = 'play';
      // A browser that blocks autoplay (an unmuted player): the next play is the viewer's
      media.play().catch(() => {
        if (asked === 'play') asked = null;
      });
    } else if (!visible && !media.paused && !floats) {
      asked = 'pause';
      media.pause();
    }
  }, { threshold: VISIBLE });
  observer.observe(root);

  const onPlayback = ({ type }: Event): void => {
    if (type === asked) {
      asked = null;
      return;
    }
    released.add(player);
    observer.disconnect();
  };
  media.addEventListener('play', onPlayback, { signal });
  media.addEventListener('pause', onPlayback, { signal });
  return () => {
    observer.disconnect();
    if (!media.paused) resuming.add(player);
  };
}
