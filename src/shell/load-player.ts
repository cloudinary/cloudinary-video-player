import type { Loaders } from './types.js';

let loaders: Loaders | undefined;
const loading = new Map<keyof Loaders, Promise<unknown>>();

/** Sets how the lazy modules load. Each entry calls it once: npm with bundler imports, the CDN with computed URLs. */
export function setLoaders(next: Loaders): void {
  loaders = next;
}

/** A lazy module, loaded once per page for every player. A failed load is tried again by the next call. */
export function load<K extends keyof Loaders>(name: K): ReturnType<Loaders[K]> {
  let module = loading.get(name);
  if (!module) {
    module = (loaders ? loaders[name]() : Promise.reject(new Error('cloudinary: no module loader'))).catch((error: unknown) => {
      loading.delete(name);
      throw error;
    });
    loading.set(name, module);
  }
  return module as ReturnType<Loaders[K]>;
}
