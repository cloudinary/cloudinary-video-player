// Schedules (FR-025, US8-2) with fake timers: the gate modules directly, then the player around them with a fake layer.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { normalizeOptions } from '../../../src/core/options/normalize.ts';
import type { ScheduleRange } from '../../../src/core/options/types.ts';
import { videoPlayer } from '../../../src/shell/factories.ts';
import { whenLoadable } from '../../../src/shell/gate.ts';
import { untilOpen, whenScheduled } from '../../../src/shell/schedule.ts';
import { addVideo, cleanPage, layers, page, realModules, resetFakeModules, useFakeModules } from '../helpers/shell.ts';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const WEEK = 7 * 24 * HOUR;

// Local time, so the tests pass in every time zone. 29 November 2026 is a Sunday.
const at = (day: number, hours: number, minutes = 0, seconds = 0): Date => new Date(2026, 10, 29 + day, hours, minutes, seconds);
const MONDAY_9AM: ScheduleRange[] = [{ day: 'monday', start: '09:00', duration: 1 }];

useFakeModules();

// The fake time does not wait for a file that loads: a slow first load came after the time the test looks at
beforeAll(async () => {
  await Promise.all([realModules.options(), realModules.schedule()]);
});

beforeEach(() => {
  resetFakeModules();
  vi.useFakeTimers({ now: at(1, 8) });
});

afterEach(() => {
  vi.useRealTimers();
  cleanPage();
});

/** Whether `promise` settled once the pending microtasks ran. */
async function hasSettled(promise: Promise<unknown>): Promise<boolean> {
  let settled = false;
  void promise.then(() => (settled = true));
  await vi.advanceTimersByTimeAsync(0);
  return settled;
}

describe('untilOpen', () => {
  it('is 0 inside a range, and without ranges', () => {
    expect(untilOpen([], at(1, 8))).toBe(0);
    expect(untilOpen([{ day: 'monday', start: '7:30', duration: 1 }], at(1, 8))).toBe(0);
    expect(untilOpen([{ day: 'monday', start: '07:00', duration: 1.5 }], at(1, 8, 29))).toBe(0);
  });

  it('is the time to the nearest start outside a range, to the millisecond', () => {
    expect(untilOpen(MONDAY_9AM, at(1, 8))).toBe(HOUR);
    expect(untilOpen(MONDAY_9AM, at(1, 8, 0, 30))).toBe(HOUR - 30_000);
    expect(untilOpen([{ day: 'friday', start: '09:00', duration: 1 }, ...MONDAY_9AM], at(1, 8))).toBe(HOUR);
  });

  it('is outside at the end of a range, until the next week', () => {
    expect(untilOpen(MONDAY_9AM, at(1, 10))).toBe(WEEK - HOUR);
  });

  it('wraps a range past the end of the week', () => {
    const saturdayNight = [{ day: 'saturday', start: '23:00', duration: 2 }];
    expect(untilOpen(saturdayNight, at(0, 0, 30))).toBe(0);
    expect(untilOpen(saturdayNight, at(6, 22))).toBe(HOUR);
  });

  it.each([
    ['sun', 0],
    ['Sunday', 0],
    ['MON', 1],
    [' monday ', 1],
    ['tue', 2],
    ['tues', 2],
    ['wed', 3],
    ['wednesday', 3],
    ['thu', 4],
    ['thur', 4],
    ['thurs', 4],
    ['fri', 5],
    ['sat', 6],
    ['saturday', 6],
  ])('reads the v4 day name %j', (day, weekday) => {
    expect(untilOpen([{ day, start: '08:00', duration: 1 }], at(weekday, 8))).toBe(0);
  });

  it('skips invalid ranges, as v4', () => {
    const invalid: ScheduleRange[] = [
      { day: 'funday', start: '08:00', duration: 1 },
      { day: 'mo', start: '08:00', duration: 1 },
      { day: 'monday', start: '24:00', duration: 1 },
      { day: 'monday', start: '08:60', duration: 1 },
      { day: 'monday', start: '8', duration: 1 },
      { day: 'monday', start: '08:00', duration: 0 },
      { day: 'monday', start: '08:00', duration: -1 },
      // Wrong types: options are not validated at run time
      ...([
        { day: 1, start: '08:00', duration: 1 },
        { day: 'monday', start: 800, duration: 1 },
        { day: 'monday', start: '08:00', duration: '1' },
        { start: '08:00', duration: 1 },
      ] as unknown as ScheduleRange[]),
    ];
    expect(untilOpen(invalid, at(1, 8))).toBe(Number.POSITIVE_INFINITY);
    expect(untilOpen([...invalid, ...MONDAY_9AM], at(1, 8))).toBe(HOUR);
  });
});

describe('whenScheduled', () => {
  it('settles at once inside a range', async () => {
    expect(await hasSettled(whenScheduled([{ day: 'monday', start: '08:00', duration: 1 }], new AbortController().signal))).toBe(true);
  });

  it('settles when the next range opens, without a reload', async () => {
    const opened = whenScheduled(MONDAY_9AM, new AbortController().signal);
    await vi.advanceTimersByTimeAsync(HOUR - 1);
    expect(await hasSettled(opened)).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(await hasSettled(opened)).toBe(true);
    // The end of the range changes nothing (v4)
    expect(vi.getTimerCount()).toBe(0);
  });

  it('checks again within an hour, so a clock jump (DST, sleep) moves the start by an hour at most', async () => {
    const opened = whenScheduled([{ day: 'monday', start: '12:00', duration: 2 }], new AbortController().signal);
    vi.setSystemTime(at(1, 12, 30));
    await vi.advanceTimersByTimeAsync(HOUR);
    expect(await hasSettled(opened)).toBe(true);
  });

  it('waits without a timer when no range is valid (v4 stayed outside)', async () => {
    const opened = whenScheduled([{ day: 'funday', start: '08:00', duration: 1 }], new AbortController().signal);
    expect(vi.getTimerCount()).toBe(0);
    expect(await hasSettled(opened)).toBe(false);
  });

  it('on abort, clears its timer and never settles', async () => {
    const abort = new AbortController();
    const opened = whenScheduled(MONDAY_9AM, abort.signal);
    abort.abort();
    expect(vi.getTimerCount()).toBe(0);
    await vi.advanceTimersByTimeAsync(2 * HOUR);
    expect(await hasSettled(opened)).toBe(false);
  });

  it('never settles for a signal that already aborted, even inside a range', async () => {
    const abort = new AbortController();
    abort.abort();
    expect(await hasSettled(whenScheduled([{ day: 'monday', start: '08:00', duration: 1 }], abort.signal))).toBe(false);
  });
});

describe('whenLoadable', () => {
  it('settles at once with false without lazy mode or a schedule', async () => {
    const root = page().appendChild(document.createElement('div'));
    await expect(whenLoadable(root, normalizeOptions([{}]), new AbortController().signal)).resolves.toBe(false);
  });

  it('shows the poster only until the window opens, then the lazy play button', async () => {
    const root = page().appendChild(document.createElement('div'));
    const media = root.appendChild(document.createElement('video'));
    media.controls = true;
    const options = normalizeOptions([{ lazy: true, schedule: { weekly: MONDAY_9AM } }]);
    const opened = whenLoadable(root, options, new AbortController().signal);
    expect(media.controls).toBe(false);
    expect(root.querySelector('button')).toBeNull();

    await vi.advanceTimersByTimeAsync(HOUR);
    root.querySelector('button')?.click();
    await expect(opened).resolves.toBe(true);
  });
});

describe('the player with a schedule', () => {
  const options = { schedule: { weekly: MONDAY_9AM }, cloudName: 'demo', publicId: 'sea_turtle' };

  it('loads the layer when the window opens, and keeps it at the end', async () => {
    videoPlayer(addVideo(), options);
    await vi.advanceTimersByTimeAsync(HOUR - 1);
    expect(layers).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(1);
    expect(layers).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(2 * HOUR);
    expect(layers[0]?.calls).toEqual([]);
  });

  it('never loads the layer when disposed before the window opens', async () => {
    const player = videoPlayer(addVideo(), options);
    await vi.advanceTimersByTimeAsync(0);
    player.dispose();
    expect(vi.getTimerCount()).toBe(0);
    await vi.advanceTimersByTimeAsync(2 * HOUR);
    expect(layers).toHaveLength(0);
  });
});
