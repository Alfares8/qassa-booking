import { openingHours, shopTime, type DateId } from './calendar.ts';
import { BARBER_IDS, BREAKS, NOTICE, STEP, type BarberId, type Interval } from './shop.ts';

export const overlaps = (a: Interval, b: Interval): boolean => a.start < b.end && b.start < a.end;

/** Joins intervals that touch, so nobody can tell one long appointment from two short ones. */
export function merge(intervals: readonly Interval[]): readonly Interval[] {
  const merged: { start: number; end: number }[] = [];
  for (const { start, end } of [...intervals].sort((a, b) => a.start - b.start)) {
    const last = merged.at(-1);
    if (last && start <= last.end) last.end = Math.max(last.end, end);
    else merged.push({ start, end });
  }
  return merged;
}

/** Times a barber cannot take customers: booked ones and the break. */
export const busyTimes = (barber: BarberId, booked: readonly Interval[]): readonly Interval[] => merge([...booked, BREAKS[barber]]);

/** What customers may know about a day: when each barber is busy, and nothing about who or why. */
export interface BusyDay {
  readonly date: DateId;
  readonly hours: Interval | null;
  readonly busy: Readonly<Record<BarberId, readonly Interval[]>>;
}

export function busyDay(date: DateId, bookings: readonly (Interval & { readonly barber: BarberId })[]): BusyDay {
  const busy = {} as Record<BarberId, readonly Interval[]>;
  for (const id of BARBER_IDS) {
    busy[id] = busyTimes(id, bookings.filter(({ barber }) => barber === id).map(({ start, end }) => ({ start, end })));
  }
  return { date, hours: openingHours(date), busy };
}

/** First minute of `date` that can still be booked. */
export function earliestStart(date: DateId, now: Date): number {
  const today = shopTime(now);
  if (date > today.date) return 0;
  if (date < today.date) return Infinity;
  return Math.ceil((today.minute + NOTICE) / STEP) * STEP;
}

export interface SlotQuestion {
  readonly date: DateId;
  readonly minutes: number;
  readonly busy: readonly Interval[];
  readonly now: Date;
}

/** Every start time at which an appointment of this length fits. */
export function freeStarts({ date, minutes, busy, now }: SlotQuestion): readonly number[] {
  const hours = openingHours(date);
  if (!hours) return [];
  const starts: number[] = [];
  const first = Math.max(hours.start, earliestStart(date, now));
  for (let start = first; start + minutes <= hours.end; start += STEP) {
    const wanted = { start, end: start + minutes };
    if (!busy.some((taken) => overlaps(taken, wanted))) starts.push(start);
  }
  return starts;
}

/** The start closest to `wanted`; the earlier one if two are equally close. */
export function nearestStart(starts: readonly number[], wanted: number): number | null {
  let best: number | null = null;
  for (const start of starts) {
    if (best === null || Math.abs(start - wanted) < Math.abs(best - wanted)) best = start;
  }
  return best;
}
