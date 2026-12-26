import { TIME_ZONE, WEEK, type Interval } from './shop.ts';

/** A calendar day such as 2026-12-29. Text sorts correctly and has no time zone to get wrong. */
export type DateId = string;

const DAY = 86_400_000;
const toId = (time: number): DateId => new Date(time).toISOString().slice(0, 10);
const toTime = (date: DateId): number => Date.parse(`${date}T00:00:00Z`);

export const addDays = (date: DateId, days: number): DateId => toId(toTime(date) + days * DAY);

export const isDate = (text: string): boolean => /^\d{4}-\d{2}-\d{2}$/.test(text) && Number.isFinite(toTime(text)) && toId(toTime(text)) === text;

const clock = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE,
  hourCycle: 'h23',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});

/** What the clock on the shop wall says, wherever the customer or the server is. */
export function shopTime(now: Date): { readonly date: DateId; readonly minute: number } {
  const parts = Object.fromEntries(clock.formatToParts(now).map(({ type, value }) => [type, value]));
  return {
    date: `${parts['year']}-${parts['month']}-${parts['day']}`,
    minute: Number(parts['hour']) * 60 + Number(parts['minute']),
  };
}

/** Anonymous Gregorian algorithm (Meeus, Jones, Butcher). */
export function easterSunday(year: number): DateId {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return toId(Date.UTC(year, month - 1, day));
}

/** Public holidays in Lower Saxony. */
export function publicHolidays(year: number): ReadonlySet<DateId> {
  const easter = easterSunday(year);
  const moving = [-2, 1, 39, 50].map((days) => addDays(easter, days));
  const fixed = ['01-01', '05-01', '10-03', '10-31', '12-25', '12-26'].map((day) => `${year}-${day}`);
  return new Set([...moving, ...fixed]);
}

export function openingHours(date: DateId): Interval | null {
  if (publicHolidays(Number(date.slice(0, 4))).has(date)) return null;
  return WEEK[new Date(toTime(date)).getUTCDay()] ?? null;
}

/** The next days on which the shop is open, starting with `from`. */
export function openDays(from: DateId, count: number): readonly DateId[] {
  const days: DateId[] = [];
  for (let date = from; days.length < count; date = addDays(date, 1)) {
    if (openingHours(date)) days.push(date);
  }
  return days;
}
