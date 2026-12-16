// The overlay triggers and the handle the player returns before the overlay exists (T098, FR-039).
import { describe, expect, it, vi } from 'vitest';
import { deferredOverlay, type Overlay, triggerHolds } from '../../src/core/overlay.ts';

const at = (currentTime: number, duration = 15, ended = false) => ({ currentTime, duration, ended });

describe('triggerHolds', () => {
  it('holds from a time on, and again after a seek back past it', () => {
    expect([1.9, 2, 14].map((time) => triggerHolds({ at: 2 }, at(time)))).toEqual([false, true, true]);
  });

  it('holds a number of seconds before the end, until the end; never for a live stream', () => {
    expect([9.9, 10, 14.9].map((time) => triggerHolds({ beforeEnd: 5 }, at(time)))).toEqual([false, true, true]);
    expect(triggerHolds({ beforeEnd: 5 }, at(15, 15, true))).toBe(false);
    expect(triggerHolds({ beforeEnd: 5 }, at(100, Number.POSITIVE_INFINITY))).toBe(false);
    expect(triggerHolds({ beforeEnd: 5 }, at(0, Number.NaN))).toBe(false);
  });

  it('holds at the end, and never for a manual overlay', () => {
    expect([triggerHolds('ended', at(15, 15, true)), triggerHolds('ended', at(14.9))]).toEqual([true, false]);
    expect(triggerHolds('manual', at(15, 15, true))).toBe(false);
  });
});

describe('deferredOverlay', () => {
  const fake = (): Overlay & { calls: string[] } => {
    const calls: string[] = [];
    return { calls, visible: true, show: () => calls.push('show'), hide: () => calls.push('hide'), remove: () => calls.push('remove') };
  };

  it('applies the calls in order once the overlay exists, and reads `visible` from it then', async () => {
    const made = fake();
    let create: (overlay: Overlay) => void = () => {};
    const overlay = deferredOverlay(new Promise((resolve) => {
      create = resolve;
    }));
    overlay.show();
    overlay.hide();
    overlay.remove();
    expect(overlay.visible).toBe(false);
    create(made);
    await vi.waitFor(() => expect(made.calls).toEqual(['show', 'hide', 'remove']));
    expect(overlay.visible).toBe(true);
  });

  it('does nothing when the overlay is never made', async () => {
    const overlay = deferredOverlay(Promise.reject(new Error('chunk did not load')));
    overlay.show();
    await Promise.resolve();
    expect(overlay.visible).toBe(false);
  });
});
