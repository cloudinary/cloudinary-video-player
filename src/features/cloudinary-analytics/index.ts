// Cloudinary analytics (T111, v4 `cloudinaryAnalytics`, on by default): each source is one view of its asset in the
// Cloudinary video analytics (`cloudinary-video-analytics`), with the custom data of the option. The library sends a
// view when it ends: at the next source, on dispose, and when the page closes.
import { connectCloudinaryAnalytics, type PlayerAdapter, type Tracker } from 'cloudinary-video-analytics';
import { VERSION } from '../../core/version.js';
import type { FeatureContext, Teardown } from '../../player/context.js';

// One connection per `<video>`, for all its sources: the library keeps one view at a time on it
const trackers = new WeakMap<HTMLVideoElement, Tracker>();

const listen = (media: HTMLVideoElement, types: readonly string[], listener: () => void): (() => void) => {
  for (const type of types) media.addEventListener(type, listener);
  return () => {
    for (const type of types) media.removeEventListener(type, listener);
  };
};

/**
 * The media for the library, as its own adapter for a `<video>`, with two changes. The URL is the one that plays, also
 * for HLS and DASH. A view that starts while the media plays gets that play (its event came before the view, which
 * starts at `videoload`); a play event with no pause since then is the same play, still on its way.
 */
function adapter(media: HTMLVideoElement, currentUrl: () => string): PlayerAdapter {
  return {
    onPlay: (callback) => {
      let playing = !media.paused;
      let listening = true;
      // After the view's start event, which the library adds right after it listens
      if (playing) queueMicrotask(() => listening && callback());
      const stopPlay = listen(media, ['play'], () => {
        if (!playing) callback();
        playing = true;
      });
      const stopPause = listen(media, ['pause', 'emptied'], () => {
        playing = false;
      });
      return () => {
        listening = false;
        stopPlay();
        stopPause();
      };
    },
    onPause: (callback) => listen(media, ['pause'], callback),
    onEmptied: (callback) => listen(media, ['emptied'], callback),
    onLoadedMetadata: (callback) => listen(media, ['loadedmetadata'], callback),
    onLoadStart: (callback) => listen(media, ['loadstart'], callback),
    getCurrentSrc: currentUrl,
    getCurrentTime: () => media.currentTime,
    getReadyState: () => media.readyState,
    getDuration: () => media.duration,
  };
}

export function setup({ media, options, source, signal, on, currentUrl }: FeatureContext): Teardown {
  const { cloudName } = source.cloud;
  const publicId = source.publicId ?? source.url;
  // A source that changed before this chunk loaded gets no view
  if (signal.aborted || !cloudName || !publicId) return;
  let tracker = trackers.get(media);
  if (!tracker) {
    tracker = connectCloudinaryAnalytics(media, { playerAdapter: adapter(media, currentUrl) });
    trackers.set(media, tracker);
  }
  const custom = typeof options.cloudinaryAnalytics === 'object' ? options.cloudinaryAnalytics : {};
  let started = false;
  const start = (): void => {
    started = true;
    tracker.startManualTracking(
      { cloudName, publicId, ...(source.type === 'live' && { type: 'live' }) },
      { ...custom, videoPlayerType: 'cloudinary video player', videoPlayerVersion: VERSION },
    );
  };
  // At `videoload`: the media has this source's URL and duration then (an HLS or DASH engine attaches after the source
  // change). A source that never loads gets no view. On a desktop, the library starts the view only at the page `load`,
  // and it throws when it stops a view that waits.
  on('videoload', () => {
    if (document.readyState === 'complete') start();
    else window.addEventListener('load', start, { once: true, signal });
  });
  return () => {
    if (started) tracker.stopManualTracking();
  };
}
