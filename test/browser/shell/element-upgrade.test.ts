// <cld-video-player> in the page before defineElement() runs (CDN script with defer/async, or a late
// defineElement() on npm). Its own file: the element can be defined only once per page.
import { afterEach, expect, it } from 'vitest';
import type { PlayerOptions } from '../../../src/core/options/types.ts';
import { defineElement, type CldVideoPlayer } from '../../../src/shell/element.ts';
import { cleanPage, page, useFakeModules } from '../helpers/shell.ts';

useFakeModules();
afterEach(cleanPage);

// Regression: an `options` value set before the upgrade is kept (contracts/element.md: "the options
// property set before the element connects").
it('keeps the `options` property set before the element was defined', async () => {
  const element = document.createElement('cld-video-player') as CldVideoPlayer;
  element.setAttribute('video-config', 'false');
  (element as { options?: PlayerOptions }).options = { cloudName: 'demo', muted: true };
  page().append(element);
  defineElement();

  await expect.poll(() => element.player?.options?.muted).toBe(true);
});
