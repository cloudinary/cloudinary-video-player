// CSS imports are bundled by tsdown (@tsdown/css).
declare module '*.css';

// `cloudinary-video-analytics` has no types: the part the player uses (1.8.2).
declare module 'cloudinary-video-analytics' {
  /** The asset of a view. */
  export interface ViewMetadata {
    readonly cloudName: string;
    readonly publicId: string;
    readonly type?: 'live';
  }
  /** The media events and state the library reads; it calls each `on…` again for each view and the returned function at its end. */
  export interface PlayerAdapter {
    onPlay(callback: () => void): () => void;
    onPause(callback: () => void): () => void;
    onEmptied(callback: () => void): () => void;
    onLoadedMetadata(callback: () => void): () => void;
    onLoadStart(callback: () => void): () => void;
    getCurrentSrc(): string;
    getCurrentTime(): number;
    getReadyState(): number;
    getDuration(): number;
  }
  export interface Tracker {
    /** Ends the current view (it sends it) and starts one for `metadata`. Throws a string for invalid input. */
    startManualTracking(metadata: ViewMetadata, options?: object): void;
    /** Ends the current view and sends it. */
    stopManualTracking(): void;
  }
  export function connectCloudinaryAnalytics(media: HTMLMediaElement, options?: { playerAdapter?: PlayerAdapter }): Tracker;
}
