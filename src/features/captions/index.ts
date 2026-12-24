// Captions and subtitles (T093, FR-017): the `textTracks` files as removable `<track>` elements, and the caption
// tracks the media already has (HLS manifest subtitles, the page's own `<track>`), shown by the own renderer (S-3) on
// `hidden` tracks, because the browser cannot draw the v4 styles and the word highlight. A file loads when its track
// is first selected, as v4; a transcript that the video service still makes shows once it is ready.
// This feature writes the mode of every caption track: the selected one `hidden` (`showing` in the iPhone native
// fullscreen, where only the browser draws), the others `disabled`. The built-in captions controls treat `hidden` as
// off, so the feature has its own menu, `c` key and status text.
import { warn } from '../../core/log.js';
import type { TextTrackSpec } from '../../core/tracks/text-tracks.js';
import type { FeatureContext, Teardown } from '../../player/context.js';
import { addTrack, removeTrack } from '../shared/blob-track.js';
import { playerText } from '../shared/text.js';
import { createMenu } from './menu.js';
import { createOverlay } from './overlay.js';
import { fetchVtt } from './tracks.js';

/** A track to choose: one of `textTracks` (its `track` once its file has loaded), or a caption track of the media. */
interface Choice {
  readonly spec: TextTrackSpec | null;
  track: TextTrack | null;
  element: HTMLTrackElement | null;
  loading: boolean;
}

/** The hls.js API that `<hlsjs-video>` exposes as `engine`. */
interface HlsJs {
  readonly subtitleTracks: ReadonlyArray<{ readonly name: string; readonly lang?: string }>;
  subtitleTrack: number;
}

const isCaptionTrack = (track: TextTrack): boolean => track.kind === 'captions' || track.kind === 'subtitles';

// The HLS bridge (10.7.0) gives a manifest subtitles track the `<track>` id `default` or `subtitles<index>`, and a
// CEA-608 one another id: those come with the video, not through `subtitleTrack`
const isManifestSubtitles = ({ id }: TextTrack): boolean => id === 'default' || id.startsWith('subtitles');

// As the skin's hotkeys: a plain `c`, not held, not typed into a field, not taken by another control
const isToggleKey = (event: KeyboardEvent): boolean =>
  event.key.toLowerCase() === 'c' &&
  !(event.repeat || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) &&
  !(event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable]'));

/**
 * Gives the renderer the cues of a track without a file (the hls.js ones), as `<hlsjs-video>` does for `showing`:
 * once such a track was off, the browser keeps its cues but no longer makes them active.
 */
function refreshCues(media: HTMLMediaElement, track: TextTrack): void {
  const element = [...media.querySelectorAll('track')].find((candidate) => candidate.track === track);
  if (!element || element.src) return;
  // A copy: the list is live
  for (const cue of Array.from(track.cues ?? [])) {
    track.removeCue(cue);
    track.addCue(cue);
  }
}

export function setup({ media, player, source, signal, loadFont }: FeatureContext): Teardown {
  const container = player.querySelector('media-container') as HTMLElement;
  // A configured caption font loads as the player's `fontFace` does (v4)
  if (source.textTrackOptions.fontFace) loadFont(source.textTrackOptions.fontFace);
  const overlay = createOverlay(container, source.textTrackOptions);
  const own: Choice[] = source.textTracks.map((spec) => ({ spec, track: null, element: null, loading: false }));
  let choices: Choice[] = own;
  const menu = createMenu(player, (index) => pick(index === null ? null : (choices[index] as Choice)));
  // The `c` key result for screen readers, as the skin's status announcer does for its own keys
  const status = Object.assign(document.createElement('span'), { className: 'media-status-announcer' });
  status.setAttribute('role', 'status');
  container.append(status);
  let active: Choice | null = null;
  let last: Choice | null = null;
  // A track or off was chosen (the integrator's default, the viewer, or a track the media turned on first): a track
  // the media turns on later does not replace it
  let chosen = false;
  // The iPhone native fullscreen: the browser draws, and its own menu picks
  let native = false;
  let watching = new AbortController();

  // Nothing over the poster: a cue shows once playback starts, by the rule of the Video.js poster (Safari finds the
  // cue at 0:00 before the first play, and a seek back to 0:00 while paused shows the poster again)
  const render = (): void => {
    const track = active?.track;
    const started = !media.paused || media.currentTime > 0;
    const cues = started && track?.mode === 'hidden' ? [...(track.activeCues ?? [])] : [];
    overlay.render(cues, active?.spec?.origin === 'transcript');
  };

  // The only writer of caption modes, and of the hls.js manifest track: it loads the cues of the one in
  // `subtitleTrack` (none at -1), as the HLS bridge does for a `showing` track
  const apply = (): void => {
    const selected = active?.track;
    for (const track of media.textTracks) {
      if (!isCaptionTrack(track)) continue;
      const mode = track === selected ? (native ? 'showing' : 'hidden') : 'disabled';
      if (track.mode !== mode) track.mode = mode;
    }
    const wrapper = media.parentElement as (HTMLElement & { engine?: HlsJs }) | null;
    const engine = wrapper?.localName === 'hlsjs-video' ? wrapper.engine : undefined;
    if (!engine) return;
    const isSelected = ({ name, lang }: HlsJs['subtitleTracks'][number]): boolean =>
      name === selected?.label && (lang ?? '') === selected.language;
    const index = selected && isManifestSubtitles(selected) ? engine.subtitleTracks.findIndex(isSelected) : -1;
    if (engine.subtitleTrack !== index) engine.subtitleTrack = index;
  };

  const load = async (choice: Choice): Promise<void> => {
    const spec = choice.spec as TextTrackSpec;
    choice.loading = true;
    const vtt = await fetchVtt(spec, source.withCredentials, signal);
    choice.loading = false;
    if (signal.aborted) return;
    if (vtt === null) {
      // As v4; the next selection tries again. Until then, the menu shows off.
      warn(`[${spec.label}] Text track could not be loaded`);
      if (active === choice) select(null);
      return;
    }
    choice.element = addTrack(media, vtt, { kind: spec.kind, label: spec.label, srclang: spec.language });
    choice.track = choice.element.track;
    if (active === choice) select(choice);
  };

  function select(choice: Choice | null): void {
    const switched = choice?.track !== active?.track;
    active = choice;
    if (choice) last = choice;
    menu.set(choice && choices.indexOf(choice));
    apply();
    watching.abort();
    watching = new AbortController();
    const track = choice?.track;
    if (track) {
      if (switched) refreshCues(media, track);
      // `cuechange` follows the playhead; a file's cues arrive with `load`
      track.addEventListener('cuechange', render, { signal: watching.signal });
      choice.element?.addEventListener('load', render, { signal: watching.signal });
    } else if (choice && !choice.loading) {
      void load(choice);
    }
    render();
  }

  /** A choice that a track the media turns on later does not replace. */
  const pick = (choice: Choice | null): void => {
    chosen = true;
    select(choice);
  };

  // The caption tracks of the media that this feature did not add come and go with the source (hls.js)
  const listTracks = (): void => {
    const owned = new Set(own.map(({ track }) => track));
    const others = [...media.textTracks].filter((track) => isCaptionTrack(track) && !owned.has(track));
    const known = (track: TextTrack): Choice | undefined => choices.find((choice) => choice.track === track);
    choices = [...own, ...others.map((track) => known(track) ?? { spec: null, track, element: null, loading: false })];
    menu.setItems(choices.map(({ spec, track }) => ({
      label: spec?.label ?? (track?.label || track?.language || ''),
      kind: spec?.kind ?? (track?.kind as string),
    })));
    if (last && !choices.includes(last)) last = null;
    if (active && !choices.includes(active)) select(null);
    else menu.set(active && choices.indexOf(active));
  };

  const showing = (): TextTrack | undefined =>
    [...media.textTracks].find((track) => isCaptionTrack(track) && track.mode === 'showing');

  // A track that the media turns on (an hls.js default, the browser's caption setting) shows in the own renderer,
  // unless the integrator or the viewer chose another one. The feature's own writes leave nothing `showing`.
  const claim = (): void => {
    const track = showing();
    if (native || !track) return;
    if (chosen || track === active?.track) apply();
    else pick(choices.find((choice) => choice.track === track) ?? null);
  };

  // Playback starts with a play or a seek, also inside a cue that was already active
  for (const type of ['play', 'seeked']) media.addEventListener(type, render, { signal });
  media.textTracks.addEventListener('addtrack', () => (listTracks(), claim()), { signal });
  media.textTracks.addEventListener('removetrack', listTracks, { signal });
  media.textTracks.addEventListener('change', claim, { signal });
  media.addEventListener('webkitbeginfullscreen', () => {
    native = true;
    select(active);
  }, { signal });
  // Back from the native fullscreen: the track its menu left on, if any
  media.addEventListener('webkitendfullscreen', () => {
    native = false;
    const track = showing();
    pick(choices.find((choice) => choice.track && choice.track === track) ?? null);
  }, { signal });

  listTracks();
  const first = own.find((choice) => choice.spec?.default) ?? choices.find((choice) => choice.track && choice.track === showing());
  if (first) pick(first);
  else select(null);

  // Off, or back to the last track (the first one before any)
  container.addEventListener('keydown', (event) => {
    const next = active ? null : (last ?? choices[0]);
    if (!isToggleKey(event) || next === undefined) return;
    pick(next);
    const text = active ? playerText('status.captionsOn', 'Captions on') : playerText('status.captionsOff', 'Captions off');
    status.replaceChildren(text);
  }, { signal });

  return () => {
    watching.abort();
    overlay.remove();
    menu.remove();
    status.remove();
    for (const { element } of own) if (element) removeTrack(element);
  };
}
