// The public events for the features (T110): sent on, to the listeners of each event until their source changes, and
// `videoload` and `start` of the current source again to a feature that sets up after them (its chunk loads later).
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PlayerEventName } from '../../../src/core/events.ts';
import { featureEvents } from '../../../src/player/feature-events.ts';
import type { Emit } from '../../../src/shell/types.ts';

afterEach(() => {
  vi.restoreAllMocks();
});

function create(): { sent: PlayerEventName[]; events: ReturnType<typeof featureEvents> } {
  const sent: PlayerEventName[] = [];
  const events = featureEvents(((type: PlayerEventName) => sent.push(type)) as Emit);
  return { sent, events };
}

describe('featureEvents', () => {
  it('sends every event on, and each one to its listeners until their source changes', () => {
    const { sent, events } = create();
    const source = new AbortController();
    const percents: number[] = [];
    events.listen(source.signal)('percentsplayed', ({ percent }) => percents.push(percent));
    events.emit('percentsplayed', { percent: 25 });
    events.emit('play');
    source.abort();
    events.emit('percentsplayed', { percent: 50 });
    expect([sent, percents]).toEqual([['percentsplayed', 'play', 'percentsplayed'], [25]]);
  });

  it('gives `videoload` and `start` of this source to a later listener, not other events or those of the last source', () => {
    const { events } = create();
    const got: string[] = [];
    const listen = (): void => {
      const on = events.listen(new AbortController().signal);
      for (const type of ['videoload', 'start', 'play'] as const) on(type, () => got.push(type));
    };
    events.emit('videoload');
    events.emit('start');
    events.emit('play');
    listen();
    expect(got).toEqual(['videoload', 'start']);
    events.reset();
    got.length = 0;
    listen();
    expect(got).toEqual([]);
  });

  it('adds no listener for a feature whose source changed before it set up', () => {
    const { events } = create();
    const got: string[] = [];
    events.emit('start');
    events.listen(AbortSignal.abort())('start', () => got.push('start'));
    events.reset();
    events.emit('start');
    expect(got).toEqual([]);
  });

  it('a broken listener stops neither the event nor the other listeners', () => {
    const reported = vi.spyOn(window, 'reportError').mockImplementation(() => {});
    const { sent, events } = create();
    const on = events.listen(new AbortController().signal);
    const got: string[] = [];
    on('start', () => {
      throw new Error('broken');
    });
    on('start', () => got.push('start'));
    events.emit('start');
    expect([sent, got, reported.mock.calls.length]).toEqual([['start'], ['start'], 1]);
  });
});
