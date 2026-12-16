/**
 * `chapters` → where the chapters of a source come from (data-model §7), as v4: `true` is the auto-generated
 * file of a Cloudinary asset, `{ url }` (or a URL string) a WebVTT file, another object `{ "<seconds>": "<title>" }`.
 */
import { type AssetTarget, chaptersUrl, type QueryParams } from '../video-service.js';
import { formatTimestamp } from './vtt.js';

/** One chapter of the object form. It ends where the next one starts; the last one at the end of the media. */
export interface ChapterStart {
  /** In seconds. */
  readonly start: number;
  readonly title: string;
}

/** A WebVTT file, or the chapters of the object form (in start order, at least one). */
export type ChaptersSpec = { readonly url: string } | { readonly starts: readonly ChapterStart[] };

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

/**
 * The chapters of a source, or `null` for none. `asset`: the Cloudinary asset, `undefined` for a raw URL (which
 * has no auto-generated chapters). `query`: the source's query parameters, for the auto-generated file.
 */
export function chaptersSpec(chapters: unknown, asset: AssetTarget | undefined, query: QueryParams): ChaptersSpec | null {
  if (chapters === true) return asset ? { url: chaptersUrl(asset, query) } : null;
  if (typeof chapters === 'string') return chapters ? { url: chapters } : null;
  if (!isRecord(chapters)) return null;
  if (typeof chapters.url === 'string' && chapters.url) return { url: chapters.url };
  // v4 took the keys in object order; sorted here, so that a chapter never ends before it starts
  const starts = Object.entries(chapters)
    .map(([start, title]) => ({ start: Number.parseFloat(start), title: String(title) }))
    .filter(({ start }) => Number.isFinite(start) && start >= 0)
    .sort((a, b) => a.start - b.start);
  return starts.length ? { starts } : null;
}

// One line, and no `-->`, which would start a new cue
const cueText = (title: string): string => title.replace(/\s+/g, ' ').trim().replaceAll('-->', '->');

// The end of the last chapter: Video.js ends each chapter no later than the media (a WebVTT time cannot be open)
const LAST_END = 99 * 3600;

/**
 * The WebVTT file of the object form: each chapter ends where the next one starts, the last one at the end of the
 * media. A title stays as it is, as v4 `VTTCue` text: Video.js shows the cue text, not its markup.
 */
export function chaptersVtt(starts: readonly ChapterStart[]): string {
  const blocks = starts
    .map(({ start, title }, index) => ({ start, end: starts[index + 1]?.start ?? LAST_END, title }))
    .filter(({ start, end }) => end > start)
    .map(({ start, end, title }) => `${formatTimestamp(start)} --> ${formatTimestamp(end)}\n${cueText(title)}`);
  return `${['WEBVTT', ...blocks].join('\n\n')}\n`;
}
