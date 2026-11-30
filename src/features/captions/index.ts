// Captions and subtitles (T093, FR-017): the `textTracks` files as removable `<track>` elements, shown by the own
// renderer (S-3) on `hidden` tracks, because the browser cannot draw the v4 styles and the word highlight. A file
// loads when its track is first selected, as v4; a transcript that the video service still makes shows once it is
// ready. This feature writes the mode of every caption track: the selected one `hidden`, the others `disabled`.
import { warn } from '../../core/log.js';
import type { TextTrackSpec } from '../../core/tracks/text-tracks.js';
import type { FeatureContext, Teardown } from '../../player/context.js';
import { createOverlay } from './overlay.js';
import { addTrack, fetchVtt, removeTrack } from './tracks.js';

/** A track to choose: one of `textTracks`, with its media track once its file has loaded. */
interface Choice {
  readonly spec: TextTrackSpec;
  element: HTMLTrackElement | null;
  loading: boolean;
}

const isCaptionTrack = (track: TextTrack): boolean => track.kind === 'captions' || track.kind === 'subtitles';

export function setup({ media, player, source, signal }: FeatureContext): Teardown {
  const overlay = createOverlay(player.querySelector('media-container') as Element, source.textTrackOptions);
  const choices: Choice[] = source.textTracks.map((spec) => ({ spec, element: null, loading: false }));
  let active: Choice | null = null;
  let watching = new AbortController();

  const render = (): void => {
    const track = active?.element?.track;
    overlay.render(track?.mode === 'hidden' ? [...(track.activeCues ?? [])] : [], active?.spec.origin === 'transcript');
  };

  const load = async (choice: Choice): Promise<void> => {
    choice.loading = true;
    const vtt = await fetchVtt(choice.spec, source.withCredentials, signal);
    choice.loading = false;
    if (signal.aborted) return;
    if (vtt === null) {
      // As v4; the next selection tries again
      warn(`[${choice.spec.label}] Text track could not be loaded`);
      return;
    }
    choice.element = addTrack(media, choice.spec, vtt);
    if (active === choice) select(choice);
  };

  function select(choice: Choice | null): void {
    active = choice;
    const selected = choice?.element?.track;
    for (const track of media.textTracks) if (isCaptionTrack(track)) track.mode = track === selected ? 'hidden' : 'disabled';
    watching.abort();
    watching = new AbortController();
    if (selected) {
      // The cues arrive with `load`; then `cuechange` follows the playhead
      selected.addEventListener('cuechange', render, { signal: watching.signal });
      choice?.element?.addEventListener('load', render, { signal: watching.signal });
    } else if (choice && !choice.loading) {
      void load(choice);
    }
    render();
  }

  select(choices.find((choice) => choice.spec.default) ?? null);

  return () => {
    watching.abort();
    overlay.remove();
    for (const { element } of choices) if (element) removeTrack(element);
  };
}
