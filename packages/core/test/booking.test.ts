import { describe, expect, it } from 'vitest';
import { bookingSchema, checkRules, MemoryStore, type BookingRequest } from '../src/index.ts';
import { describeStore } from './store-contract.ts';

const request: BookingRequest = { service: 'both', barber: 'yusuf', date: '2026-12-29', start: 600, name: 'Test' };
const before = new Date('2026-12-28T12:00:00Z');

describe('bookingSchema', () => {
  it.each([
    ['a price of its own', { ...request, cents: 1 }],
    ['a time between two quarters', { ...request, start: 607 }],
    ['an unknown barber', { ...request, barber: 'nobody' }],
    ['a date that does not exist', { ...request, date: '2026-02-30' }],
    ['a blank name', { ...request, name: '   ' }],
  ])('refuses %s', (_reason, input) => {
    expect(bookingSchema.safeParse(input).success).toBe(false);
  });
});

describe('checkRules', () => {
  it.each([
    ['before opening', { start: 585 }, 'closed'],
    ['past closing', { start: 1110 }, 'closed'],
    ['into the break', { start: 810 }, 'closed'],
    ['on a Sunday', { date: '2026-12-27' }, 'closed'],
    ['yesterday', { date: '2026-12-23' }, 'past'],
  ])('refuses an appointment %s', (_reason, change, expected) => {
    expect(() => checkRules({ ...request, ...change }, before)).toThrow(expected);
  });

  it('accepts one that ends exactly at closing time', () => {
    expect(() => checkRules({ ...request, start: 1095 }, before)).not.toThrow();
  });
});

describeStore('MemoryStore', () => {
  let count = 0;
  return new MemoryStore(() => `booking-${++count}`);
});
