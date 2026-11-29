import type { PlayerOptions } from 'cloudinary-video-player';
import type { Preset } from './types.ts';

type ScheduleRange = NonNullable<NonNullable<PlayerOptions['schedule']>['weekly']>[number];

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const pad = (value: number): string => String(value).padStart(2, '0');

// A one-hour weekly window from the next whole minute at least 30 s away (local time): the page shows
// the poster first, then the player, without a reload.
const soon = (): ScheduleRange => {
  const start = new Date(Date.now() + 30_000);
  if (start.getSeconds() || start.getMilliseconds()) start.setMinutes(start.getMinutes() + 1, 0, 0);
  return { day: DAYS[start.getDay()] as string, start: `${pad(start.getHours())}:${pad(start.getMinutes())}`, duration: 1 };
};

export const loading: Preset[] = [
  {
    id: 'lazy-player',
    title: 'Lazy player',
    feature: 'Loading',
    // Only the poster and a play button until the viewer clicks: the player files load then
    players: [{ options: { cloudName: 'demo', lazy: true }, source: 'sea_turtle' }],
  },
  {
    id: 'schedule',
    title: 'Scheduled player',
    feature: 'Loading',
    players: [{ options: { cloudName: 'demo', schedule: { weekly: [soon()] } }, source: 'sea_turtle' }],
  },
];
