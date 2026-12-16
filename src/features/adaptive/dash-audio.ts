// <dash-video> 10.7.0 mirrors the dash.js video representations but not the audio tracks (S-5). This
// mirrors them into the element's `audioTracks`, so the store's `audioTrackList` and
// `selectAudioTrack` work as they do for HLS. Never `import 'dashjs'`: from this package it resolves
// to the v4 dash.js, not the one <dash-video> plays with. Local types, documented dash.js 5 API only.
import { isMediaAudioTrackCapable } from '@videojs/html';

interface DashMediaInfo {
  readonly index: number;
  readonly lang: string | null;
  readonly labels: ReadonlyArray<{ readonly text: string }>;
}

interface TrackChangeRenderedEvent {
  readonly mediaType: string;
  readonly newMediaInfo: DashMediaInfo;
}

interface DashEngine {
  on(type: string, listener: (event: TrackChangeRenderedEvent) => void): void;
  off(type: string, listener: (event: TrackChangeRenderedEvent) => void): void;
  isReady(): boolean;
  getTracksFor(type: 'audio'): DashMediaInfo[];
  getCurrentTrackFor(type: 'audio'): DashMediaInfo | null;
  setCurrentTrack(track: DashMediaInfo): void;
}

/** `<dash-video>`: `engine` is its documented dash.js `MediaPlayer`. */
export interface DashVideo extends HTMLElement {
  readonly engine: DashEngine;
}

/** Mirrors the audio tracks of `wrapper` until the returned teardown runs. */
export function bridgeDashAudio(wrapper: DashVideo): () => void {
  if (!isMediaAudioTrackCapable(wrapper)) return () => {};
  const { engine } = wrapper;
  const tracks = new Map<ReturnType<typeof wrapper.addAudioTrack>, DashMediaInfo>();

  const clear = (): void => {
    for (const track of tracks.keys()) wrapper.removeAudioTrack(track);
    tracks.clear();
  };

  const sync = (): void => {
    clear();
    const current = engine.getCurrentTrackFor('audio')?.index;
    for (const info of engine.getTracksFor('audio')) {
      const isCurrent = info.index === current;
      const track = wrapper.addAudioTrack(isCurrent ? 'main' : 'alternative', info.labels[0]?.text ?? '', info.lang ?? '');
      track.enabled = isCurrent;
      tracks.set(track, info);
    }
  };

  // A selection (the store's `selectAudioTrack`) switches dash.js
  const onChange = (): void => {
    const selected = [...tracks].find(([track]) => track.enabled)?.[1];
    if (selected && selected.index !== engine.getCurrentTrackFor('audio')?.index) engine.setCurrentTrack(selected);
  };

  // A switch that dash.js made shows in the list
  const onRendered = ({ mediaType, newMediaInfo }: TrackChangeRenderedEvent): void => {
    if (mediaType !== 'audio') return;
    for (const [track, info] of tracks) track.enabled = info.index === newMediaInfo.index;
  };

  engine.on('streamInitialized', sync);
  engine.on('trackChangeRendered', onRendered);
  wrapper.audioTracks.addEventListener('change', onChange);
  // dash.js throws on track calls before it has a source
  if (engine.isReady()) sync();

  return () => {
    engine.off('streamInitialized', sync);
    engine.off('trackChangeRendered', onRendered);
    wrapper.audioTracks.removeEventListener('change', onChange);
    clear();
  };
}
