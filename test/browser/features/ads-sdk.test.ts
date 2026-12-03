// The IMA SDK does not load (an ad blocker, no network): the content plays at once, without ads. Its own file: the
// ads chunk keeps the SDK of the page, and each test file has its own page.
import { afterEach, expect, it, vi } from 'vitest';
import { DEMO, LIVE, LIVE_TEST, mountLayer, unmountLayers } from '../helpers/layer.ts';

afterEach(() => {
  unmountLayers();
  vi.restoreAllMocks();
});

it('plays the content at once when the IMA SDK does not load', LIVE_TEST, async () => {
  const scripts: string[] = [];
  const append = document.head.append.bind(document.head);
  // The script fails as a blocked one does, with no request to Google
  vi.spyOn(document.head, 'append').mockImplementation((...nodes) => {
    for (const node of nodes) {
      if (!(node instanceof HTMLScriptElement)) append(node);
      else {
        scripts.push(node.src);
        queueMicrotask(() => node.dispatchEvent(new Event('error')));
      }
    }
  });
  const { layer, media, emitted } = mountLayer({ ads: { adTagUrl: 'https://ads.example/vast.xml' } });
  layer.source(DEMO.seaTurtle, { sourceTypes: ['mp4'] });
  layer.play();
  await expect.poll(() => media.currentTime, LIVE).toBeGreaterThan(0);
  const story = emitted.filter(({ type }) => ['play', 'pause', 'adtimeout', 'adserror'].includes(type)).map(({ type }) => type);
  expect([scripts, story, layer.videojs.querySelector('.cld-ads')]).toEqual([['https://imasdk.googleapis.com/js/sdkloader/ima3.js'], ['play'], null]);
});
