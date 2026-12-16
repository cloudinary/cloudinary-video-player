// A fake Google IMA SDK, served in place of `ima3.js`: one pre-roll that starts with the content and never ends. For
// checks of the player during a break that do not depend on Google's ad server or its markup.

export const IMA_SDK = 'https://imasdk.googleapis.com/js/sdkloader/ima3.js';

export const FAKE_IMA = `(() => {
  const on = (listeners) => (type, listener) => (listeners[type] ??= []).push(listener);
  const fire = (listeners, type, event = {}) => (listeners[type] ?? []).forEach((listener) => listener(event));
  const events = {};
  const manager = {
    addEventListener: on(events),
    getCuePoints: () => [0],
    isCustomPlaybackUsed: () => false,
    init() {}, resize() {}, setVolume() {}, pause() {}, resume() {}, destroy() {},
    start() {
      fire(events, 'contentPauseRequested');
      fire(events, 'start');
    },
  };
  window.google = { ima: {
    settings: { setLocale() {} },
    AdDisplayContainer: class { initialize() {} destroy() {} },
    AdsLoader: class {
      listeners = {};
      addEventListener(type, listener) { on(this.listeners)(type, listener); }
      requestAds() { setTimeout(() => fire(this.listeners, 'adsManagerLoaded', { getAdsManager: () => manager })); }
      contentComplete() {}
      destroy() {}
    },
    AdsRequest: class { setAdWillAutoPlay() {} setAdWillPlayMuted() {} },
    AdsRenderingSettings: class {},
    AdsManagerLoadedEvent: { Type: { ADS_MANAGER_LOADED: 'adsManagerLoaded' } },
    AdErrorEvent: { Type: { AD_ERROR: 'adError' } },
    AdEvent: { Type: {
      CONTENT_PAUSE_REQUESTED: 'contentPauseRequested', CONTENT_RESUME_REQUESTED: 'contentResumeRequested',
      STARTED: 'start', PAUSED: 'pause', RESUMED: 'resume', ALL_ADS_COMPLETED: 'allAdsCompleted',
    } },
    UiElements: { AD_ATTRIBUTION: 'adAttribution', COUNTDOWN: 'countdown' },
    ViewMode: { NORMAL: 'normal' },
  } };
})();`;
