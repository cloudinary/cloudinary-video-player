import type { LayerModule, LoadLayer } from './types.js';

let loader: LoadLayer | undefined;
let loading: Promise<LayerModule> | undefined;

/** Sets how the layer loads. Each entry calls it once: npm with a bundler import, the CDN with a computed URL. */
export function setLayerLoader(load: LoadLayer): void {
  loader = load;
}

/** The layer module, loaded once per page for every player. A failed load is tried again by the next call. */
export function loadLayer(): Promise<LayerModule> {
  loading ??= (loader ?? (() => Promise.reject(new Error('cloudinary: no layer loader'))))().catch((error: unknown) => {
    loading = undefined;
    throw error;
  });
  return loading;
}
