import { describe, expect, it } from 'vitest';
import { addDays, easterSunday, isDate, openDays, openingHours, publicHolidays, shopTime } from '../src/index.ts';

describe('shopTime', () => {
  it('uses the clock in the shop, not the one on the server', () => {
    expect(shopTime(new Date('2026-12-29T23:30:00Z'))).toEqual({ date: '2026-12-30', minute: 30 });
    expect(shopTime(new Date('2026-07-01T08:05:00Z'))).toEqual({ date: '2026-07-01', minute: 10 * 60 + 5 });
  });

  it('follows the change to summer time', () => {
    expect(shopTime(new Date('2027-03-28T00:59:00Z')).minute).toBe(119);
    expect(shopTime(new Date('2027-03-28T01:00:00Z')).minute).toBe(180);
  });
});

describe('dates', () => {
  it('counts across months, leap days and years', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
  });

  it.each(['2026-02-30', '2026-13-01', '26-01-01', 'today', ''])('refuses %j', (text) => {
    expect(isDate(text)).toBe(false);
  });

  it.each([
    [2024, '2024-03-31'],
    [2025, '2025-04-20'],
    [2026, '2026-04-05'],
    [2027, '2027-03-28'],
    [2038, '2038-04-25'],
  ])('knows Easter %i', (year, date) => {
    expect(easterSunday(year)).toBe(date);
  });

  it('knows holidays that move with Easter', () => {
    const holidays = publicHolidays(2026);
    for (const date of ['2026-04-03', '2026-04-06', '2026-05-14', '2026-05-25']) expect(holidays).toContain(date);
  });
});

describe('opening hours', () => {
  it('is closed on Sundays, Mondays and public holidays', () => {
    expect(openingHours('2026-12-27')).toBeNull();
    expect(openingHours('2026-12-28')).toBeNull();
    expect(openingHours('2026-12-26')).toBeNull();
  });

  it('closes earlier on Saturdays', () => {
    expect(openingHours('2027-01-09')).toEqual({ start: 540, end: 1020 });
  });

  it('lists the next open days', () => {
    expect(openDays('2026-12-26', 4)).toEqual(['2026-12-29', '2026-12-30', '2026-12-31', '2027-01-02']);
  });
});
