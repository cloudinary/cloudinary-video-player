import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { debugReport } from '../../../src/core/options/validate.js';

// T119 (S7, SC-004): the player options of every collected v4 sample (docs pages, built-in and saved profiles)
const ROOT = join(import.meta.dirname, '../../fixtures/v4-configs');
const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => (statSync(join(dir, name)).isDirectory() ? files(join(dir, name)) : [join(dir, name)]));

interface Sample {
  name: string;
  options: Record<string, unknown>;
}

const samples: Sample[] = files(ROOT)
  .filter((file) => file.endsWith('.json') && !file.endsWith('v4-defaults.json'))
  .flatMap((file) => {
    const name = relative(ROOT, file);
    const json = JSON.parse(readFileSync(file, 'utf8'));
    const profile = json.config ?? json.response;
    if (profile) return [{ name, options: profile.playerOptions }];
    return (json.players as Array<{ options: Record<string, unknown> }>).map((player, index) => ({
      name: `${name}#${index}`,
      options: player.options,
    }));
  });

// Each message names the option and what to do: rename, removal (with the fix), ignored, or the invalid value
const NAMES_THE_FIX = /^Option "[^"]+" (is renamed to "[^"]+": |is removed: |has an invalid value: |has no effect without )|^Unknown option "[^"]+": it is ignored\.$/;

// The samples that need a change, each a deliberate break with the fix in its debug message. A new entry here is a
// new break: add it only with the reason, and to the migration guide.
const EXPECTED_CHANGES: Record<string, string> = {
  'docs/analytics.json#0': 'analytics: an events object (v5 takes true; GA turns on with the v4 events)',
  'docs/components.json#0': 'videojs: a Video.js 8 options object',
  'docs/debug.json#0': 'the debug page passes a value that is not valid on purpose',
  'docs/force-hls-subtitles-ios.json#0': 'html5: a Video.js 8 option',
  'docs/interaction-area.json#0': 'interaction areas: a dropped feature (D-01)',
  'docs/interaction-area.json#1': 'interaction areas: a dropped feature (D-01)',
  'docs/interaction-area.json#2': 'interaction areas: a dropped feature (D-01)',
  'docs/interaction-area.json#3': 'interaction areas: a dropped feature (D-01)',
  'docs/vast-vpaid.json#0': 'ads.debug: ignored (v4 read `ads.denug`, so it had no effect there either)',
  'docs/vast-vpaid.json#1': 'ads.debug: ignored (v4 read `ads.denug`, so it had no effect there either)',
};

describe('v4 samples (SC-004)', () => {
  const reports = samples.map((sample) => ({ ...sample, messages: debugReport(sample.options) }));

  it('[qa:VIDEO-21579/v4-samples-run-unchanged risk:high] only the known breaks need a change', () => {
    const changed = reports.filter((report) => report.messages.length).map((report) => report.name);
    expect(samples.length).toBeGreaterThan(40);
    expect(changed.sort()).toEqual(Object.keys(EXPECTED_CHANGES).sort());
  });

  it('every debug message names the option and the fix', () => {
    for (const { name, messages } of reports) {
      for (const message of messages) expect(message, name).toMatch(NAMES_THE_FIX);
    }
  });
});
