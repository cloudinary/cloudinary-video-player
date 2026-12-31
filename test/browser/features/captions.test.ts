// Captions (T093, FR-017) on live `demo` media: the `textTracks` files as removable `<track>` elements, drawn by the
// own renderer (S-3). The caption files come from a mocked `fetch`; the media is real.
import { afterEach, describe, expect, it, type MockInstance, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { DEMO, LIVE, LIVE_TEST, type MountedLayer, mountLayer, unmountLayers } from '../helpers/layer.ts';

const GOOGLE_FONTS = 'link[href^="https://fonts.googleapis.com/"]';

afterEach(() => {
  unmountLayers();
  vi.restoreAllMocks();
  for (const link of document.querySelectorAll(GOOGLE_FONTS)) link.remove();
});

const FILES = 'https://captions.example.com';
const VTT = 'WEBVTT\n\n00:00:01.000 --> 00:00:02.000\nHello <i>sea</i> turtle\n\n00:00:03.000 --> 00:00:04.000\nSecond cue\n';
const VTT_ES = 'WEBVTT\n\n00:00:01.000 --> 00:00:02.000\nHola tortuga\n';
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
// Caption tracks only: the seek thumbnails add a metadata track to every video source
const CAPTION_KINDS = new Set(['captions', 'subtitles']);
const ownTracks = ({ media }: MountedLayer): HTMLTrackElement[] =>
  [...media.querySelectorAll('track')].filter((track) => CAPTION_KINDS.has(track.kind) && track.src.startsWith('blob:'));

const button = ({ root }: MountedLayer): HTMLElement | null => root.querySelector('.media-captions-button');
/** The items of the captions menu: label, and the badge if shown. */
const menuItems = ({ root }: MountedLayer): string[] =>
  [...root.querySelectorAll('.media-captions-button + media-tooltip + media-menu media-menu-radio-item')].map((item) =>
    [...item.querySelectorAll('[data-part="label"], [data-part="badge"]:not([hidden])')].map((part) => part.textContent?.trim()).join(' '));
const buttonShown = (mounted: MountedLayer): boolean => getComputedStyle(button(mounted) as Element).display !== 'none';
const captionModes = ({ media }: MountedLayer): string[] =>
  [...media.textTracks].filter(({ kind }) => CAPTION_KINDS.has(kind)).map((track) => `${track.label}:${track.mode}`);
const status = ({ root }: MountedLayer): string => root.querySelector('span.media-status-announcer')?.textContent?.trim() ?? '';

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

  // [qa:v5-qa-blitz/no-caption-over-poster-before-play risk:high]
  it('shows no cue over the poster before the first play: a cue at 0:00 waits for the play', LIVE_TEST, async () => {
    mockFiles({ '/en.vtt': () => text('WEBVTT\n\n00:00:00.000 --> 00:00:05.000\nFirst words\n') });
    const mounted = load({ textTracks: { captions: { label: 'English', language: 'en', default: true, url: `${FILES}/en.vtt` } } });
    await expect.poll(() => ownTracks(mounted)[0]?.readyState, LIVE).toBe(HTMLTrackElement.LOADED);
    await expect.poll(() => mounted.media.readyState, LIVE).toBeGreaterThanOrEqual(HTMLMediaElement.HAVE_METADATA);
    // Safari finds the active cues at load; a seek to 0:00 does the same in the other browsers
    const seeked = new Promise((resolve) => mounted.media.addEventListener('seeked', resolve, { once: true }));
    mounted.media.currentTime = 0;
    await seeked;
    await expect.poll(() => ownTracks(mounted)[0]?.track.activeCues?.length, LIVE).toBe(1);
    expect(shown(mounted)).toBe('');
    // A seek while paused starts it too, as it takes the poster away, also inside the same cue
    await seek(mounted, 2);
    await expect.poll(() => shown(mounted), LIVE).toBe('First words');
    await seek(mounted, 0);
    await expect.poll(() => shown(mounted), LIVE).toBe('');
    mounted.media.muted = true;
    await mounted.media.play();
    await expect.poll(() => shown(mounted), LIVE).toBe('First words');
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
    expect(button(mounted)?.hasAttribute('data-active')).toBe(false);
  });

  it('shows the v4 default look: 15 px at 640x360, medium weight, above the control bar also while it hides', LIVE_TEST, async () => {
    mockFiles({ '/en.vtt': () => text(VTT) });
    const mounted = load({ textTracks: { captions: { label: 'English', language: 'en', default: true, url: `${FILES}/en.vtt` } } });
    await seek(mounted, 1.5);
    await expect.poll(() => shown(mounted), LIVE).toBe('Hello sea turtle');
    // Read again each time: a render (`seeked` comes after the first one) replaces the element
    const textElement = (): HTMLElement => overlay(mounted)?.querySelector('.cld-captions-text') as HTMLElement;
    const { fontSize, fontWeight } = getComputedStyle(textElement());
    expect([Math.round(parseFloat(fontSize)), fontWeight]).toEqual([15, '500']);
    const bottom = (): number => Math.round(textElement().getBoundingClientRect().bottom);
    const bar = mounted.root.querySelector('.video-controls-bottom') as HTMLElement;
    expect(bottom()).toBeLessThanOrEqual(Math.round(bar.getBoundingClientRect().top));
    const shownAbove = bottom();
    // The controls hide: the captions stay (no move after the controls transition)
    const skin = mounted.root.querySelector('.media-skin[data-controls-visible]') as HTMLElement;
    skin.removeAttribute('data-controls-visible');
    await new Promise((resolve) => setTimeout(resolve, 800));
    expect(bottom()).toBe(shownAbove);
  });

  it('keeps the captions near the bottom edge without controls (v4)', LIVE_TEST, async () => {
    mockFiles({ '/en.vtt': () => text(VTT) });
    const mounted = load({ textTracks: { captions: { label: 'English', language: 'en', default: true, url: `${FILES}/en.vtt` } } }, { controls: false });
    await seek(mounted, 1.5);
    await expect.poll(() => shown(mounted), LIVE).toBe('Hello sea turtle');
    const textElement = overlay(mounted)?.querySelector('.cld-captions-text') as HTMLElement;
    expect(mounted.root.getBoundingClientRect().bottom - textElement.getBoundingClientRect().bottom).toBeLessThanOrEqual(16);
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
    expect({ ...box.dataset }).toEqual({ y: 'top', x: 'left', box: '' });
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

  it('keeps a bottom `box` where the integrator put it, not moved by the controls (v4)', LIVE_TEST, async () => {
    mockFiles({ '/en.vtt': () => text(VTT) });
    const mounted = load({
      textTracks: {
        options: { box: { x: '0%', y: '50%', width: '100%', height: '50%' } },
        captions: { label: 'English', language: 'en', default: true, url: `${FILES}/en.vtt` },
      },
    });
    await seek(mounted, 1.5);
    await expect.poll(() => shown(mounted), LIVE).toBe('Hello sea turtle');
    const box = overlay(mounted) as HTMLElement;
    // Half the player high, moved down by half its own height (a `translate` percentage, as v4): 3/4 of the player
    const { top, height } = mounted.root.getBoundingClientRect();
    await expect.poll(() => Math.round(box.getBoundingClientRect().bottom), LIVE).toBe(Math.round(top + height * 0.75));
  });

  it('loads the configured caption font from Google Fonts, as the player `fontFace` does (v4)', LIVE_TEST, async () => {
    mockFiles({ '/en.vtt': () => text(VTT) });
    load({ textTracks: { options: { fontFace: 'Fira Sans' }, captions: { label: 'English', default: true, url: `${FILES}/en.vtt` } } });
    await expect.poll(() => [...document.querySelectorAll(GOOGLE_FONTS)].map((link) => link.getAttribute('href')), LIVE).toEqual([
      'https://fonts.googleapis.com/css2?family=Fira+Sans&display=swap',
    ]);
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

  it('adds a captions button after the speed button, with "Off" and the tracks (v4)', LIVE_TEST, async () => {
    const mounted = load(
      { textTracks: { captions: { label: 'English', url: `${FILES}/en.vtt` }, subtitles: [{ label: 'Español', url: `${FILES}/es.vtt` }] } },
      { playbackRates: [1, 2] },
    );
    await expect.poll(() => menuItems(mounted), LIVE).toEqual(['Off', 'English', 'Español']);
    await expect.poll(() => mounted.root.querySelector('.media-menu-rate-popup')?.nextElementSibling, LIVE).toBe(button(mounted));
    expect(button(mounted)?.textContent?.trim()).toBe('Captions');
    expect(button(mounted)?.getAttribute('aria-keyshortcuts')).toBe('c');
    // Nothing is on, so the button shows "off"
    expect(button(mounted)?.hasAttribute('data-active')).toBe(false);
    // The skin has no `c` hotkey of its own (it would turn the native rendering on)
    expect(mounted.root.querySelector('media-hotkey[action="toggleSubtitles"]')).toBeNull();
  });

  it('switches tracks with the menu, and the `c` key turns them off and back on', LIVE_TEST, async () => {
    const requests = mockFiles({ '/en.vtt': () => text(VTT), '/es.vtt': () => text(VTT_ES) });
    const mounted = load({
      textTracks: { captions: { label: 'English', default: true, url: `${FILES}/en.vtt` }, subtitles: [{ label: 'Español', url: `${FILES}/es.vtt` }] },
    });
    await expect.poll(() => captionModes(mounted), LIVE).toEqual(['English:hidden']);
    // The Compat skin shows the control bar once playback starts
    await mounted.media.play();
    mounted.media.pause();
    await seek(mounted, 1.5);
    const trigger = button(mounted) as HTMLElement;
    await expect.poll(() => getComputedStyle(trigger).visibility, LIVE).toBe('visible');
    expect(trigger.hasAttribute('data-active')).toBe(true);

    trigger.focus();
    await userEvent.keyboard('{Enter}'); // opens, on the selected track
    const focused = (): string | null | undefined => document.activeElement?.getAttribute('value');
    await expect.poll(focused, LIVE).toBe('0');
    await userEvent.keyboard('{ArrowDown}');
    await expect.poll(focused, LIVE).toBe('1');
    await userEvent.keyboard('{Enter}');
    // Loaded on selection (v4), then drawn by the own renderer
    await expect.poll(() => captionModes(mounted), LIVE).toEqual(['English:disabled', 'Español:hidden']);
    await expect.poll(() => shown(mounted), LIVE).toBe('Hola tortuga');
    expect(requests.mock.calls.map(([input]) => String(input)).filter((url) => url.startsWith(FILES))).toEqual([`${FILES}/en.vtt`, `${FILES}/es.vtt`]);

    trigger.focus();
    await userEvent.keyboard('c');
    expect(captionModes(mounted)).toEqual(['English:disabled', 'Español:disabled']);
    expect(shown(mounted)).toBe('');
    expect(trigger.hasAttribute('data-active')).toBe(false);
    await expect.poll(() => status(mounted), LIVE).toBe('Captions off');
    await userEvent.keyboard('c');
    expect(captionModes(mounted)).toEqual(['English:disabled', 'Español:hidden']);
    await expect.poll(() => shown(mounted), LIVE).toBe('Hola tortuga');
    expect(trigger.hasAttribute('data-active')).toBe(true);
    await expect.poll(() => status(mounted), LIVE).toBe('Captions on');
  });

  // Manifest subtitles (hls.js): Apple's public test stream, one WebVTT subtitles group (English, DEFAULT=YES) with a cue
  // each second, and CEA-608 captions. No `demo` asset lists subtitles in its manifest.
  const HLS = 'https://devstreaming-cdn.apple.com/videos/streaming/examples/img_bipbop_adv_example_fmp4/master.m3u8';
  const SUBTITLE = /^Subtitles: B[io]p!$/;
  const isCaption = (track: TextTrack): boolean => track.kind === 'captions' || track.kind === 'subtitles';
  const manifestTrack = ({ media }: MountedLayer): TextTrack | undefined => [...media.textTracks].find((track) => track.kind === 'subtitles' && !track.label.startsWith('Own'));
  const showing = ({ media }: MountedLayer): TextTrack[] => [...media.textTracks].filter((track) => isCaption(track) && track.mode === 'showing');
  const subtitleTrack = ({ media }: MountedLayer): number | undefined => (media.parentElement as HTMLElement & { engine?: { subtitleTrack: number } }).engine?.subtitleTrack;
  const pressC = ({ root }: MountedLayer): void => {
    root.querySelector('media-container')?.dispatchEvent(new KeyboardEvent('keydown', { key: 'c', bubbles: true }));
  };

  /** A layer with the controls, playing the HLS stream from 1 s. */
  async function playHls(sourceOptions = {}): Promise<MountedLayer> {
    const mounted = mountLayer({ controls: true });
    mounted.layer.source(HLS, sourceOptions);
    await seek(mounted, 1);
    await mounted.media.play();
    return mounted;
  }

  it('shows the manifest default subtitles of an HLS source in the own renderer', LIVE_TEST, async () => {
    const mounted = await playHls();
    await expect.poll(() => shown(mounted), LIVE).toMatch(SUBTITLE);
    expect(manifestTrack(mounted)?.mode).toBe('hidden');
    expect(showing(mounted)).toEqual([]);
    expect(subtitleTrack(mounted)).toBe(0);
    expect(buttonShown(mounted)).toBe(true);
    expect(button(mounted)?.hasAttribute('data-active')).toBe(true);
    // The CEA-608 captions, also "English", come once their data shows up: a badge tells them apart (as Video.js)
    await expect.poll(() => menuItems(mounted), LIVE).toEqual(['Off', 'English SUB', 'English CC']);
    expect([manifestTrack(mounted)?.mode, subtitleTrack(mounted), showing(mounted)]).toEqual(['hidden', 0, []]);

    // Off stops the hls.js subtitles; on again, their cues flow again
    pressC(mounted);
    expect([manifestTrack(mounted)?.mode, subtitleTrack(mounted), shown(mounted)]).toEqual(['disabled', -1, '']);
    pressC(mounted);
    expect([manifestTrack(mounted)?.mode, subtitleTrack(mounted)]).toEqual(['hidden', 0]);
    await expect.poll(() => shown(mounted), LIVE).toMatch(SUBTITLE);
    // The menu writes back the `hidden` its trigger had when it linked it, as when the control bar changes order
    const menu = button(mounted)?.parentElement?.querySelector(':scope > .media-captions-button + media-tooltip + media-menu') as Element;
    menu.replaceWith(menu);
    await expect.poll(() => buttonShown(mounted), LIVE).toBe(true);
  });

  it('keeps the integrator\'s default and the viewer\'s off over the manifest default', LIVE_TEST, async () => {
    mockFiles({ '/own.vtt': () => text('WEBVTT\n\n00:00:00.000 --> 00:01:00.000\nOwn cue\n') });
    const mounted = await playHls({ textTracks: { subtitles: { label: 'Own', default: true, url: `${FILES}/own.vtt` } } });
    await expect.poll(() => shown(mounted), LIVE).toBe('Own cue');
    await expect.poll(() => menuItems(mounted).slice(0, 3), LIVE).toEqual(['Off', 'Own', 'English SUB']);
    expect([manifestTrack(mounted)?.mode, subtitleTrack(mounted), showing(mounted)]).toEqual(['disabled', -1, []]);

    pressC(mounted);
    // hls.js loads its subtitles later; off stays off
    await expect.poll(() => mounted.media.currentTime, LIVE).toBeGreaterThan(3);
    expect([manifestTrack(mounted)?.mode, subtitleTrack(mounted), showing(mounted), shown(mounted)]).toEqual(['disabled', -1, [], '']);
  });

  it('lets the browser draw in the iPhone native fullscreen, and keeps its menu choice on exit', LIVE_TEST, async () => {
    const mounted = await playHls();
    await expect.poll(() => shown(mounted), LIVE).toMatch(SUBTITLE);
    const track = manifestTrack(mounted) as TextTrack;
    mounted.media.dispatchEvent(new Event('webkitbeginfullscreen'));
    expect([track.mode, shown(mounted)]).toEqual(['showing', '']);
    // The native menu turns the subtitles off
    track.mode = 'disabled';
    mounted.media.dispatchEvent(new Event('webkitendfullscreen'));
    expect([track.mode, subtitleTrack(mounted), button(mounted)?.hasAttribute('data-active')]).toEqual(['disabled', -1, false]);

    mounted.media.dispatchEvent(new Event('webkitbeginfullscreen'));
    // The native menu turns them on again
    track.mode = 'showing';
    mounted.media.dispatchEvent(new Event('webkitendfullscreen'));
    expect([track.mode, subtitleTrack(mounted), button(mounted)?.hasAttribute('data-active')]).toEqual(['hidden', 0, true]);
    await expect.poll(() => shown(mounted), LIVE).toMatch(SUBTITLE);
  });

  it('lists only the tracks of the new source after HLS (FR-018)', LIVE_TEST, async () => {
    mockFiles({ '/en.vtt': () => text(VTT) });
    const mounted = await playHls();
    await expect.poll(() => menuItems(mounted), LIVE).toContain('English SUB');
    mounted.layer.source(DEMO.seaTurtle, { sourceTypes: ['mp4'], textTracks: { captions: { label: 'Turtle', url: `${FILES}/en.vtt` } } });
    await expect.poll(() => menuItems(mounted), LIVE).toEqual(['Off', 'Turtle']);
    // The hls.js tracks left with their source; the own file loads on selection
    expect([...mounted.media.textTracks].filter(isCaption)).toEqual([]);
  });

  it('has no captions button and no `c` key for an HLS source without subtitles', LIVE_TEST, async () => {
    const mounted = mountLayer({ controls: true });
    mounted.layer.source(DEMO.seaTurtle, { sourceTypes: ['hls'] });
    await expect.poll(() => button(mounted), LIVE).not.toBeNull();
    await expect.poll(() => mounted.media.readyState, LIVE).toBeGreaterThanOrEqual(HTMLMediaElement.HAVE_METADATA);
    expect(buttonShown(mounted)).toBe(false);
    pressC(mounted);
    expect([status(mounted), button(mounted)?.hasAttribute('data-active')]).toEqual(['', false]);
  });
});
