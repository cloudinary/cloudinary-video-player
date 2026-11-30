// Chapters (T094, FR-023): the `chapters` of a source as a `<track kind="chapters">`, which Video.js shows as segments
// of the time slider, with the chapter title in its preview. As v4, the control bar shows the current chapter, and
// `chaptersButton` adds a menu of the chapters. A file is fetched with the source's credentials and given to the track
// as a Blob URL, as the caption files: the media element needs no `crossorigin`. A failed file gives no chapters (v4).
import '@videojs/html/ui/time-slider-chapters';
import '@videojs/html/ui/time-slider-chapter-title';
import { warn } from '../../core/log.js';
import { type ChaptersSpec, chaptersVtt } from '../../core/tracks/chapters.js';
import type { FeatureContext, Teardown } from '../../player/context.js';
import { createMenu } from './menu.js';

// The time slider track of the Video.js 10.7.0 Compat skin template (Apache-2.0): one segment per chapter. Without
// cues, Video.js draws one segment, as the plain track of the skin.
const segmentsTemplate = `
<media-time-slider-chapters class="media-time-slider-chapters">
<template>
<div class="media-time-slider-chapter">
<media-slider-track class="media-time-slider-track">
<media-slider-buffer class="media-time-slider-buffer">
</media-slider-buffer>
<media-slider-fill class="media-time-slider-fill">
</media-slider-fill>
</media-slider-track>
</div>
</template>
</media-time-slider-chapters>`;

/** Shows the chapters on the time slider: a segment each, and the title in the preview. Returns the undo. */
function showOnSlider(player: HTMLElement): () => void {
  const track = player.querySelector('.media-time-slider > .media-time-slider-track') as Element;
  // With its template: without one, the element removes its children
  const segments = document.createRange().createContextualFragment(segmentsTemplate).firstElementChild as Element;
  const title = Object.assign(document.createElement('media-time-slider-chapter-title'), { className: 'media-time-slider-chapter-title' });
  track.replaceWith(segments);
  player.querySelector('.media-time-slider-value')?.after(title);
  return () => {
    segments.replaceWith(track);
    title.remove();
  };
}

/** The WebVTT text of the chapters, or `null` when the file does not load (an HTTP error, the network, or `signal`). */
async function chaptersText({ withCredentials }: FeatureContext['source'], spec: ChaptersSpec, signal: AbortSignal): Promise<string | null> {
  if ('starts' in spec) return chaptersVtt(spec.starts);
  try {
    const response = await fetch(spec.url, { signal, ...(withCredentials && { credentials: 'include' }) });
    return response.ok ? await response.text() : null;
  } catch {
    // Network error or abort
    return null;
  }
}

export function setup({ media, player, options, source, signal }: FeatureContext): Teardown {
  const undoSlider = showOnSlider(player);
  // v4: the current chapter in the control bar, after the time
  const current = Object.assign(document.createElement('span'), { className: 'media-chapter-display' });
  player.querySelector('.video-controls-start')?.append(current);
  let cues: TextTrackCue[] = [];
  const menu = options.chaptersButton ? createMenu(player, (index) => {
    const cue = cues[index];
    if (cue) media.currentTime = cue.startTime;
  }) : null;
  let element: HTMLTrackElement | null = null;

  const removeTrack = (): void => {
    if (!element) return;
    element.remove();
    URL.revokeObjectURL(element.src);
    element = null;
  };

  // The video service answers 202, without a file, while it still makes the chapters
  const fail = (): void => {
    warn('Chapters could not be loaded');
    removeTrack();
  };

  // The chapter at the playhead: before playback, the browser has no active cues yet
  const update = (): void => {
    const time = media.currentTime;
    const index = cues.findIndex((cue) => cue.startTime <= time && time < cue.endTime);
    const cue = cues[index];
    current.textContent = cue instanceof VTTCue ? cue.text : '';
    menu?.set(cue ? index : null);
  };

  const show = (track: TextTrack): void => {
    cues = [...(track.cues ?? [])];
    if (!cues.length) {
      fail();
      return;
    }
    menu?.setItems(cues.map((cue) => (cue instanceof VTTCue ? cue.text : '')));
    track.addEventListener('cuechange', update, { signal });
    update();
  };

  void chaptersText(source, source.chapters as ChaptersSpec, signal).then((vtt) => {
    // A late file of an earlier source would become the first chapters track, the one Video.js reads
    if (signal.aborted) return;
    if (!vtt) {
      fail();
      return;
    }
    const src = URL.createObjectURL(new Blob([vtt], { type: 'text/vtt' }));
    element = Object.assign(document.createElement('track'), { kind: 'chapters', src });
    const { track } = element;
    element.addEventListener('load', () => show(track), { signal });
    element.addEventListener('error', fail, { signal });
    media.append(element);
    // Loads the file; Video.js reads the cues in any mode, and `cuechange` needs one that is not `disabled`
    track.mode = 'hidden';
  });

  return () => {
    removeTrack();
    undoSlider();
    current.remove();
    menu?.remove();
  };
}
