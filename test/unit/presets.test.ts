// The examples site presets (T114, SC-003): every kept feature of the 5.0 feature list (`spec.md`) has a preset, and
// the preset ids are unique.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { findPreset, presets } from '../../examples/presets/index.ts';

/** The kept features and the presets that show them. */
const SHOWN_IN: Readonly<Record<string, readonly string[]>> = {
  'Adaptive streaming, quality menu, audio tracks': ['adaptive-streaming', 'all-controls'],
  'ABR strategy presets and HDR preference': ['adaptive-streaming'],
  'Seek thumbnails': ['seek-thumbnails'],
  Chapters: ['chapters'],
  'AI highlights graph': ['ai-highlights-graph'],
  'Captions: SRT, transcripts, word highlight, styles': ['captions'],
  'Title and description': ['title'],
  '±10 s jump buttons': ['all-controls'],
  'Picture-in-picture button': ['all-controls'],
  'Logo button': ['logo'],
  Colors: ['colors'],
  'Dark and light skins': ['minimal-v4', 'light-skin'],
  'Custom font': ['font-face'],
  'Big play button only at start': ['speed-and-big-play'],
  'Mobile big pause button': ['minimal-v4'],
  'Playlist, by tag, auto-advance, next/previous': ['playlist'],
  'Upcoming-video overlay': ['playlist'],
  'Playlist widget (vertical, horizontal, custom)': ['playlist-widget'],
  'Generic overlay feature': ['overlay'],
  'Recommendations end screen': ['recommendations'],
  'Ads (IMA)': ['ads'],
  'Download button': ['download'],
  'Source switcher': ['source-switcher'],
  'Autoplay on scroll': ['autoplay-on-scroll'],
  'Floating player': ['floating-player'],
  'Context menu': ['minimal-v4'],
  'Google Analytics plugin': ['google-analytics'],
  'Cloudinary analytics': ['cloudinary-analytics'],
  'Lazy loading': ['lazy-player'],
  Schedule: ['schedule'],
  'Profiles and per-asset configuration': ['profiles', 'saved-config'],
  'Cloudinary error messages': ['error-message'],
};

// Nothing on the page shows them: the unit and browser tests cover them
const NOT_VISIBLE = ['Played-percent and played-time events', 'Debug mode and validation'];

/** The rows of the spec's 5.0 feature list that 5.0 keeps, replaces or adds. */
function keptFeatures(): string[] {
  const spec = readFileSync(new URL('../../specs/001-v5-videojs10-rewrite/spec.md', import.meta.url), 'utf8');
  const table = spec.slice(spec.indexOf('### 5.0 feature list'), spec.indexOf('### Key Entities'));
  return table
    .split('\n')
    .map((line) => line.split('|').map((cell) => cell.trim()))
    .filter(([, , , status]) => /^(Keep|Replace|New)\b/.test(status ?? ''))
    .map(([, feature]) => feature as string);
}

describe('presets', () => {
  it('show every kept feature of the 5.0 feature list', () => {
    const kept = keptFeatures();
    expect(kept.length).toBeGreaterThan(30);
    expect(Object.keys(SHOWN_IN).sort()).toEqual(kept.filter((feature) => !NOT_VISIBLE.includes(feature)).sort());
    const ids = new Set(presets.map(({ id }) => id));
    expect(Object.values(SHOWN_IN).flat().filter((id) => !ids.has(id))).toEqual([]);
  });

  it('have unique ids', () => {
    const ids = presets.map(({ id }) => id);
    expect(ids.filter((id, index) => ids.indexOf(id) !== index)).toEqual([]);
  });
});

describe('the redirects of the v4 demo pages', () => {
  const lines = readFileSync(new URL('../../examples/_redirects', import.meta.url), 'utf8')
    .split('\n')
    .filter((line) => line && !line.startsWith('#'))
    .map((line) => line.split(/\s+/));

  it('go to presets that exist, or to the examples list', () => {
    const unknown = lines.filter(([, to = '']) => to !== '/' && !findPreset(new URL(to, 'https://x.test').searchParams.get('preset')));
    expect(lines.length).toBeGreaterThan(0);
    expect(unknown).toEqual([]);
  });

  it('name each page once', () => {
    const pages = lines.map(([from]) => from);
    expect(new Set(pages).size).toBe(pages.length);
  });
});
