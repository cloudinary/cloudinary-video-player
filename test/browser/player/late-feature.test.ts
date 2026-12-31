// A feature chunk that loads after the media (FR-022): the layer does not wait for it, so playback must
// go on when it arrives. Live `demo` media; the adaptive chunk is held until a known point.
import { afterEach, expect, it } from 'vitest';
import type { FeatureModule } from '../../../src/player/context.ts';
import { FEATURES, type FeatureLoader } from '../../../src/player/features.ts';
import { DEMO, LIVE, LIVE_TEST, mountLayer, unmountLayers } from '../helpers/layer.ts';

const features = FEATURES as Record<string, FeatureLoader>;
const loadAdaptive = features.adaptiveStreaming as FeatureLoader;

afterEach(() => {
  features.adaptiveStreaming = loadAdaptive;
  unmountLayers();
});

/** The layer gets the adaptive module only when the returned function is called. The loader runs at `source()`. */
function holdAdaptive(): () => void {
  let release = (): void => {};
  features.adaptiveStreaming = (options, source) => {
    const module = loadAdaptive(options, source);
    return module && new Promise<FeatureModule>((resolve) => (release = () => resolve(module)));
  };
  return () => release();
}

/** The feature set up: its Settings button is in the player. */
const settingsButton = (root: HTMLElement): Element | null => root.querySelector('.media-settings-button');

it('plays an HLS source when the adaptive chunk arrives before the media', async () => {
  const release = holdAdaptive();
  const { layer, root, count } = mountLayer();
  layer.source(DEMO.seaTurtle, { sourceTypes: ['hls'] });
  release();
  layer.play();

  await expect.poll(() => settingsButton(root), LIVE).not.toBeNull();
  await expect.poll(() => count('timeupdate'), LIVE).toBeGreaterThan(10);
}, LIVE_TEST.timeout);

// On a slow network or a busy page, the engine element and hls.js are there first. The chunk must not
// rebuild hls.js then (the layer gives it its settings with the src), or the play request is lost.
it('keeps playing when the adaptive chunk loads after the media', async () => {
  const release = holdAdaptive();
  const { layer, root, media, count } = mountLayer();
  media.addEventListener('loadedmetadata', release, { once: true });
  layer.source(DEMO.seaTurtle, { sourceTypes: ['hls'] });
  layer.play();

  await expect.poll(() => settingsButton(root), LIVE).not.toBeNull();
  await expect.poll(() => count('timeupdate'), LIVE).toBeGreaterThan(10);
}, LIVE_TEST.timeout);
