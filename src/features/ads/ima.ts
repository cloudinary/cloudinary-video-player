// The part of the Google IMA HTML5 SDK (`google.ima`, loaded at run time) that the ads chunk uses. Types only: the SDK
// has no package, and its type package would be a new dependency.

export interface AdError {
  getErrorCode(): number;
  getMessage(): string;
}

export interface AdErrorEvent {
  getError(): AdError;
}

export interface Ad {
  isLinear(): boolean;
  /** In seconds. */
  getMinSuggestedDuration(): number;
}

export interface AdEvent {
  getAd(): Ad | null;
}

export interface AdsRenderingSettings {
  restoreCustomPlaybackStateOnAdBreakComplete: boolean;
  uiElements: string[] | null;
}

export interface AdsManager {
  addEventListener(type: string, listener: (event: AdEvent & AdErrorEvent) => void): void;
  getCuePoints(): number[];
  init(width: number, height: number, viewMode: string): void;
  start(): void;
  pause(): void;
  resume(): void;
  resize(width: number, height: number, viewMode: string): void;
  setVolume(volume: number): void;
  isCustomPlaybackUsed(): boolean;
  destroy(): void;
}

export interface AdsManagerLoadedEvent {
  getAdsManager(content: HTMLVideoElement, settings: AdsRenderingSettings): AdsManager;
}

export interface AdsRequest {
  adTagUrl: string;
  linearAdSlotWidth: number;
  linearAdSlotHeight: number;
  nonLinearAdSlotWidth: number;
  nonLinearAdSlotHeight: number;
  setAdWillAutoPlay(autoplay: boolean): void;
  setAdWillPlayMuted(muted: boolean): void;
}

export interface AdDisplayContainer {
  initialize(): void;
  destroy(): void;
}

export interface AdsLoader {
  addEventListener(type: string, listener: (event: AdsManagerLoadedEvent & AdErrorEvent) => void): void;
  requestAds(request: AdsRequest): void;
  contentComplete(): void;
  destroy(): void;
}

export interface Ima {
  settings: { setLocale(locale: string): void };
  AdDisplayContainer: new (container: HTMLElement, content: HTMLVideoElement) => AdDisplayContainer;
  AdsLoader: new (container: AdDisplayContainer) => AdsLoader;
  AdsRequest: new () => AdsRequest;
  AdsRenderingSettings: new () => AdsRenderingSettings;
  AdsManagerLoadedEvent: { Type: { ADS_MANAGER_LOADED: string } };
  AdErrorEvent: { Type: { AD_ERROR: string } };
  AdEvent: {
    Type: {
      CONTENT_PAUSE_REQUESTED: string;
      CONTENT_RESUME_REQUESTED: string;
      LOADED: string;
      STARTED: string;
      PAUSED: string;
      RESUMED: string;
      ALL_ADS_COMPLETED: string;
    };
  };
  UiElements: { AD_ATTRIBUTION: string; COUNTDOWN: string };
  ViewMode: { NORMAL: string };
}

export type ImaWindow = Window & { google?: { ima?: Ima } };
