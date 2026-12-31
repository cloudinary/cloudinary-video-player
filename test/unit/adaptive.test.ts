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

  it('follows the dropped frames on iOS, as v4 did: iOS reports HEVC as not smooth', () => {
    expect(hlsJsConfig('balanced', { ios: true })).toEqual({ ...hlsJsConfig('balanced'), useMediaCapabilities: false, capLevelOnFPSDrop: true });
  });

  it('prefers HDR renditions on an HDR display, as v4 did', () => {
    expect(hlsJsConfig('balanced', { hdr: true })).toEqual({ ...hlsJsConfig('balanced'), videoPreference: { preferHDR: true } });
  });
});
