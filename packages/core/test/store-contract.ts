import { describe, expect, it } from 'vitest';
import type { BookingRequest, BookingStore } from '../src/index.ts';

const request: BookingRequest = { service: 'cut', barber: 'emre', date: '2026-12-29', start: 600, name: 'Test' };

/** Every store has to pass the same tests, so the demo behaves exactly like the server. */
export function describeStore(name: string, create: () => BookingStore): void {
  describe(name, () => {
    it('keeps a booking and works out its end and price', () => {
      const store = create();
      const booking = store.add(request);
      expect(booking).toMatchObject({ ...request, end: 630, cents: 2400 });
      expect(store.on('2026-12-29')).toEqual([booking]);
      expect(store.on('2026-12-30')).toEqual([]);
    });

    it('refuses a time that overlaps by even a quarter of an hour', () => {
      const store = create();
      store.add(request);
      for (const start of [585, 600, 615]) {
        expect(() => store.add({ ...request, start })).toThrow('taken');
      }
      expect(store.on('2026-12-29')).toHaveLength(1);
    });

    it('allows appointments back to back and with another barber', () => {
      const store = create();
      store.add(request);
      store.add({ ...request, start: 630 });
      store.add({ ...request, barber: 'samer' });
      expect(store.on('2026-12-29')).toHaveLength(3);
    });

    it('frees the time again when a booking is removed', () => {
      const store = create();
      const booking = store.add(request);
      expect(store.remove(booking.id)).toEqual(booking);
      expect(store.remove(booking.id)).toBeNull();
      expect(() => store.add(request)).not.toThrow();
    });

    it('returns the day in order', () => {
      const store = create();
      store.add({ ...request, start: 900 });
      store.add(request);
      expect(store.on('2026-12-29').map(({ start }) => start)).toEqual([600, 900]);
    });
  });
}
