import type { ScheduleRange } from '../core/options/types.js';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const WEEK = 7 * 24 * HOUR;

// The v4 day names: full or short, any case (Sunday first, as `Date#getDay`)
const DAYS = [/^sun(day)?$/, /^mon(day)?$/, /^tue(s|sday)?$/, /^wed(nesday)?$/, /^thu(rs?|rsday)?$/, /^fri(day)?$/, /^sat(urday)?$/];

/**
 * Milliseconds from `date` (local time) to the start of the next weekly range: 0 inside a range or
 * when `weekly` is empty, `Infinity` when no range is valid. Invalid ranges are skipped, as in v4.
 */
export function untilOpen(weekly: readonly ScheduleRange[], date: Date): number {
  if (!weekly.length) return 0;
  const now = ((date.getDay() * 24 + date.getHours()) * 60 + date.getMinutes()) * MINUTE + date.getSeconds() * 1000 + date.getMilliseconds();
  let wait = Infinity;
  for (const { day, start, duration } of weekly) {
    // Options are not validated at run time: a wrong type is skipped too (v4), never thrown
    const weekday = DAYS.findIndex((name) => name.test(String(day).trim().toLowerCase()));
    const time = /^(\d{1,2}):(\d{2})$/.exec(String(start).trim());
    const hours = Number(time?.[1]);
    const minutes = Number(time?.[2]);
    if (weekday < 0 || !time || hours > 23 || minutes > 59 || !(typeof duration === 'number' && duration > 0)) continue;
    const elapsed = (now - ((weekday * 24 + hours) * 60 + minutes) * MINUTE + WEEK) % WEEK;
    if (elapsed < duration * HOUR) return 0;
    wait = Math.min(wait, WEEK - elapsed);
  }
  return wait;
}

/**
 * Schedules (FR-025): settles once a weekly range is open, at once or later without a reload. The end
 * of a range changes nothing, as in v4. It never settles after `signal` aborts.
 */
export function whenScheduled(weekly: readonly ScheduleRange[], signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const check = (): void => {
      const wait = untilOpen(weekly, new Date());
      if (!wait) resolve();
      // An hour at most per timer: a DST change or a sleeping device moves the start by an hour at most
      else if (wait < Infinity) timer = setTimeout(check, Math.min(wait, HOUR));
    };
    signal.addEventListener('abort', () => clearTimeout(timer), { once: true });
    if (!signal.aborted) check();
  });
}
