import type { NormalizedOptions } from '../core/options/normalize.js';
import type { FeatureModule } from './context.js';

/**
 * Optional features (FR-022): each loads as its own chunk when its option turns it on, and only
 * then. Keyed by feature name; the value returns `undefined` when the options leave it off.
 */
export const FEATURES: Readonly<Record<string, (options: NormalizedOptions) => Promise<FeatureModule> | undefined>> = {
  // On by default (DEFAULTS): its setup does nothing for a progressive source
  adaptiveStreaming: (options) => (options.adaptiveStreaming ? import('../features/adaptive/index.js') : undefined),
};
