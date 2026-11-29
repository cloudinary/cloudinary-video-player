import type { Environment } from '../core/options/normalize.js';

/** Page facts that change defaults and checks. iPadOS reports itself as a Mac; touch tells them apart. */
export const environment = (): Environment => ({
  ios: /iPad|iPhone|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1),
});
