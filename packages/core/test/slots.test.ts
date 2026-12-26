import { describe, expect, it } from 'vitest';
import { busyTimes, freeStarts, merge, nearestStart } from '../src/index.ts';

const TUESDAY = '2026-12-29';
const before = new Date('2026-12-28T12:00:00Z');

describe('merge', () => {
  it('joins touching and overlapping times', () => {
    expect(merge([{ start: 60, end: 90 }, { start: 0, end: 30 }, { start: 30, end: 45 }, { start: 80, end: 100 }])).toEqual([
      { start: 0, end: 45 },
      { start: 60, end: 100 },
    ]);
  });
});

describe('freeStarts', () => {
  it('fills an empty day from opening until the last time that still fits', () => {
    const starts = freeStarts({ date: TUESDAY, minutes: 45, busy: [], now: before });
    expect(starts[0]).toBe(600);
    expect(starts.at(-1)).toBe(19 * 60 - 45);
    expect(starts).toHaveLength(34);
  });

  it('uses a gap that fits exactly and skips one that is too short', () => {
    const busy = [{ start: 600, end: 660 }, { start: 690, end: 1140 }];
    expect(freeStarts({ date: TUESDAY, minutes: 30, busy, now: before })).toEqual([660]);
    expect(freeStarts({ date: TUESDAY, minutes: 45, busy, now: before })).toEqual([]);
  });

  it('keeps the break of a barber free', () => {
    const starts = freeStarts({ date: TUESDAY, minutes: 30, busy: busyTimes('samer', []), now: before });
    expect(starts).toContain(750);
    expect(starts).not.toContain(765);
    expect(starts).not.toContain(795);
    expect(starts).toContain(810);
  });

  it('offers nothing in the past and leaves some notice today', () => {
    const now = new Date('2026-12-29T13:07:00Z');
    expect(freeStarts({ date: TUESDAY, minutes: 15, busy: [], now })[0]).toBe(14 * 60 + 30);
    expect(freeStarts({ date: '2026-12-23', minutes: 15, busy: [], now })).toEqual([]);
  });

  it('offers nothing on a closed day', () => {
    expect(freeStarts({ date: '2026-12-28', minutes: 15, busy: [], now: before })).toEqual([]);
  });
});

describe('nearestStart', () => {
  it('snaps to the closest free time', () => {
    expect(nearestStart([600, 660, 900], 700)).toBe(660);
    expect(nearestStart([600, 660], 630)).toBe(600);
    expect(nearestStart([], 630)).toBeNull();
  });
});
