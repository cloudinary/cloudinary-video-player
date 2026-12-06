import { describe, expect, it } from 'vitest';
import { hlsJsConfig } from '../../src/core/adaptive.js';

// The v4 values (plugins/adaptive-streaming/abr-strategies.js)
const shared = {
  capLevelToPlayerSize: true,
  maxDevicePixelRatio: 2,
  abrEwmaDefaultEstimate: 4194304,
  abrEwmaDefaultEstimateMax: 4194304,
  enableWorker: false,
};

describe('hlsJsConfig', () => {
  it('gives the v4 settings of each strategy', () => {
    expect(hlsJsConfig('fastStart')).toEqual({ ...shared, ignoreDevicePixelRatio: true, startLevel: 0 });
    expect(hlsJsConfig('balanced')).toEqual({ ...shared, ignoreDevicePixelRatio: true });
    expect(hlsJsConfig('highQuality')).toEqual({ ...shared, ignoreDevicePixelRatio: false });
  });

  it('prefers HDR renditions on an HDR display, as v4 did', () => {
    expect(hlsJsConfig('balanced', true)).toEqual({ ...hlsJsConfig('balanced'), videoPreference: { preferHDR: true } });
  });
});
