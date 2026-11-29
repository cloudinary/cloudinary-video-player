// A feature chunk that loads after the media (FR-022): the layer does not wait for it, so playback must
// go on when it arrives. Live `demo` media; the adaptive chunk is held until a known point.
import { afterEach, expect, it } from 'vitest';
import type { NormalizedOptions } from '../../../src/core/options/normalize.ts';
import type { FeatureModule } from '../../../src/player/context.ts';
import { FEATURES } from '../../../src/player/features.ts';
import { DEMO, LIVE, LIVE_TEST, mountLayer, unmountLayers } from '../helpers/layer.ts';

type Load = (options: NormalizedOptions) => Promise<FeatureModule> | undefined;
const features = FEATURES as Record<string, Load>;
const loadAdaptive = features.adaptiveStreaming as Load;

afterEach(() => {
  features.adaptiveStreaming = loadAdaptive;
  unmountLayers();
});

/** The layer gets the adaptive module only when the returned function is called. */
function holdAdaptive(): () => void {
  let release = (): void => {};
  features.adaptiveStreaming = (options) => {
    const module = loadAdaptive(options);
    return module && new Promise<FeatureModule>((resolve) => (release = () => resolve(module)));
  };
  return () => release();
}

it('plays an HLS source when the adaptive chunk loads before source()', async () => {
  const release = holdAdaptive();
  const { layer, count } = mountLayer();
  release();
  layer.source(DEMO.seaTurtle, { sourceTypes: ['hls'] });
  layer.play();

  await expect.poll(() => count('timeupdate'), LIVE).toBeGreaterThan(10);
}, LIVE_TEST.timeout);

// On a slow network or a busy page, the engine element and hls.js are there first. The chunk must not
// rebuild hls.js then (the layer gives it its settings with the src), or the play request is lost.
it('keeps playing when the adaptive chunk loads after the media', async () => {
  const release = holdAdaptive();
  const { layer, media, count } = mountLayer();
  media.addEventListener('loadedmetadata', release, { once: true });
  layer.source(DEMO.seaTurtle, { sourceTypes: ['hls'] });
  layer.play();

  await expect.poll(() => count('timeupdate'), LIVE).toBeGreaterThan(10);
}, LIVE_TEST.timeout);
