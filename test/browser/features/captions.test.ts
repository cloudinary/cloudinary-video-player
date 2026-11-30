// Captions (T093, FR-017) on live `demo` media: the `textTracks` files as removable `<track>` elements, drawn by the
// own renderer (S-3). The caption files come from a mocked `fetch`; the media is real.
import { afterEach, describe, expect, it, type MockInstance, vi } from 'vitest';
import { DEMO, LIVE, LIVE_TEST, type MountedLayer, mountLayer, unmountLayers } from '../helpers/layer.ts';

afterEach(() => {
  unmountLayers();
  vi.restoreAllMocks();
});

const FILES = 'https://captions.example.com';
const VTT = 'WEBVTT\n\n00:00:01.000 --> 00:00:02.000\nHello <i>sea</i> turtle\n\n00:00:03.000 --> 00:00:04.000\nSecond cue\n';
const SRT = '1\n00:00:01,000 --> 00:00:02,000\nHola <i>tortuga</i>\n';
const TRANSCRIPT = [{
  transcript: 'Sea turtles glide',
  words: [{ word: 'Sea', start_time: 1, end_time: 1.4 }, { word: 'turtles', start_time: 1.4, end_time: 1.8 }, { word: 'glide', start_time: 1.8, end_time: 2.2 }],
}];

/**
 * Answers the caption requests: `answers` by URL ending, else 404. Other requests go to the network. The spy
 * records every caption request.
 */
function mockFiles(answers: Record<string, () => Response>): MockInstance<typeof fetch> {
  const network = globalThis.fetch.bind(globalThis);
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = String(input);
    if (!url.startsWith(FILES) && !url.includes('/transcription/')) return network(input, init);
    const answer = Object.entries(answers).find(([ending]) => url.split('?')[0]?.endsWith(ending))?.[1];
    return answer ? answer() : new Response('', { status: 404 });
  });
}

const text = (body: string): Response => new Response(body);
const json = (body: unknown, status = 200): Response => new Response(status === 202 ? '' : JSON.stringify(body), { status });

/** A layer with the controls, loading the MP4 of `sea_turtle` with `sourceOptions`. */
function load(sourceOptions = {}, options = {}): MountedLayer {
  const mounted = mountLayer({ controls: true, ...options });
  mounted.layer.source(DEMO.seaTurtle, { sourceTypes: ['mp4'], ...sourceOptions });
  return mounted;
}

const overlay = ({ root }: MountedLayer): HTMLElement | null => root.querySelector('.cld-captions');
const shown = (mounted: MountedLayer): string => overlay(mounted)?.textContent ?? '';
const ownTracks = ({ media }: MountedLayer): HTMLTrackElement[] => [...media.querySelectorAll('track')].filter((track) => track.src.startsWith('blob:'));

/** Seeks once the media has metadata. */
async function seek({ media }: MountedLayer, time: number): Promise<void> {
  await expect.poll(() => media.readyState, LIVE).toBeGreaterThanOrEqual(HTMLMediaElement.HAVE_METADATA);
  media.currentTime = time;
}

describe('captions', () => {
  it('shows the default VTT track with its markup, over the video and under the controls', LIVE_TEST, async () => {
    mockFiles({ '/en.vtt': () => text(VTT) });
    const mounted = load({ textTracks: { captions: { label: 'English', language: 'en', default: true, url: `${FILES}/en.vtt` } } });
    await seek(mounted, 1.5);
    await expect.poll(() => shown(mounted), LIVE).toBe('Hello sea turtle');
    expect(overlay(mounted)?.querySelector('i')?.textContent).toBe('sea');
    expect(overlay(mounted)?.parentElement?.localName).toBe('media-container');
    expect(overlay(mounted)?.nextElementSibling?.localName).toBe('media-controls');

    // A `hidden` track of the media: the browser draws nothing itself
    const [track] = ownTracks(mounted);
    expect([track?.kind, track?.label, track?.srclang, track?.track.mode]).toEqual(['captions', 'English', 'en', 'hidden']);
    await seek(mounted, 3.5);
    await expect.poll(() => shown(mounted), LIVE).toBe('Second cue');
    await seek(mounted, 2.5);
    await expect.poll(() => shown(mounted), LIVE).toBe('');
  });

  it('turns SRT into cues as text, and highlights the spoken word of a transcript (v4)', LIVE_TEST, async () => {
    mockFiles({ '/es.srt': () => text(SRT), '.transcript': () => json(TRANSCRIPT) });
    const srt = load({ textTracks: { subtitles: [{ default: true, url: `${FILES}/es.srt` }] } });
    const transcript = load({ textTracks: { captions: { default: true, wordHighlight: true } } });
    await seek(srt, 1.5);
    await seek(transcript, 1.5);
    await expect.poll(() => shown(srt), LIVE).toBe('Hola tortuga');
    expect(overlay(srt)?.querySelector('i')).toBeNull();
    await expect.poll(() => overlay(transcript)?.querySelector('b')?.textContent, LIVE).toBe('turtles');
    expect(shown(transcript)).toBe('Sea turtles glide');
    expect(overlay(transcript)?.classList.contains('cld-captions-paced')).toBe(true);
    expect(overlay(srt)?.classList.contains('cld-captions-paced')).toBe(false);
  });

  it('shows a transcript that the video service still makes once it is ready (FR-017)', LIVE_TEST, async () => {
    let calls = 0;
    mockFiles({ '.transcript': () => json(TRANSCRIPT, ++calls === 1 ? 202 : 200) });
    const mounted = load({ textTracks: { captions: { default: true } } });
    await seek(mounted, 1.5);
    await expect.poll(() => shown(mounted), LIVE).toBe('Sea turtles glide');
    expect(calls).toBe(2);
  });

  it('loads a file only when its track is selected, as v4, with the source credentials', LIVE_TEST, async () => {
    const requests = mockFiles({ '/en.vtt': () => text(VTT), '/fr.vtt': () => text(VTT) });
    const mounted = load({
      withCredentials: true,
      textTracks: { captions: { default: true, url: `${FILES}/en.vtt` }, subtitles: [{ language: 'fr', url: `${FILES}/fr.vtt` }] },
    });
    await expect.poll(() => ownTracks(mounted), LIVE).toHaveLength(1);
    const captionRequests = requests.mock.calls.filter(([input]) => String(input).startsWith(FILES));
    expect(captionRequests.map(([input, init]) => [String(input), init?.credentials])).toEqual([[`${FILES}/en.vtt`, 'include']]);
  });

  it('warns when a file does not load, and shows nothing', LIVE_TEST, async () => {
    mockFiles({});
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const mounted = load({ textTracks: { captions: { label: 'English', default: true, url: `${FILES}/missing.vtt` } } });
    await expect.poll(() => warning.mock.calls.flat().join(' '), LIVE).toContain('[English] Text track could not be loaded');
    expect(ownTracks(mounted)).toEqual([]);
    expect(shown(mounted)).toBe('');
  });

  it('applies the `textTracks.options` styles through CSSOM', LIVE_TEST, async () => {
    mockFiles({ '.transcript': () => json(TRANSCRIPT) });
    const mounted = load({
      textTracks: {
        options: {
          theme: 'yellow-outlined',
          fontFace: 'Georgia, serif',
          fontSize: '150%',
          gravity: 'top-left',
          box: { x: '10%', y: '5%', width: '50%', height: '40%' },
          style: { 'background-color': 'rgba(0, 0, 128, 0.8)' },
          wordHighlightStyle: { color: 'royalblue' },
        },
        captions: { default: true, wordHighlight: true },
      },
    });
    await seek(mounted, 1.5);
    await expect.poll(() => overlay(mounted)?.querySelector('b'), LIVE).not.toBeNull();
    const box = overlay(mounted) as HTMLElement;
    const textElement = box.querySelector('.cld-captions-text') as HTMLElement;
    expect(box.classList.contains('cld-captions-theme-yellow-outlined')).toBe(true);
    expect({ ...box.dataset }).toEqual({ y: 'top', x: 'left' });
    expect([box.style.translate, box.style.width, box.style.height]).toEqual(['10% 5%', '50%', '40%']);
    const { color, fontFamily, backgroundColor, textAlign } = getComputedStyle(textElement);
    expect({ color, fontFamily, backgroundColor, textAlign }).toEqual({
      color: 'rgb(254, 249, 74)',
      fontFamily: 'Georgia, serif',
      backgroundColor: 'rgba(0, 0, 128, 0.8)',
      textAlign: 'left',
    });
    expect(textElement.style.fontSize).toBe('150%');
    expect(getComputedStyle(box.querySelector('b') as Element).color).toBe('rgb(65, 105, 225)');
  });

  it('removes its tracks and the overlay on a new source, and keeps the other tracks (FR-018)', LIVE_TEST, async () => {
    mockFiles({ '/en.vtt': () => text(VTT) });
    const mounted = load({ textTracks: { captions: { default: true, url: `${FILES}/en.vtt` } } });
    const chapters = Object.assign(document.createElement('track'), { kind: 'chapters' });
    mounted.media.append(chapters);
    await expect.poll(() => ownTracks(mounted), LIVE).toHaveLength(1);
    const [track] = ownTracks(mounted);
    mounted.layer.source(DEMO.dog, { sourceTypes: ['mp4'] });
    await expect.poll(() => ownTracks(mounted), LIVE).toEqual([]);
    expect(overlay(mounted)).toBeNull();
    expect(chapters.isConnected).toBe(true);
    expect(chapters.track.mode).toBe('disabled');
    // The Blob URL is revoked
    await expect(fetch(track?.src as string)).rejects.toThrow();
  });
});
