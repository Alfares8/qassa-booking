import { BookingRefused, timeOf, type Booking, type BookingRequest, type BookingStore } from './booking.ts';
import type { DateId } from './calendar.ts';
import { SERVICES } from './shop.ts';
import { overlaps } from './slots.ts';

export class MemoryStore implements BookingStore {
  readonly #bookings = new Map<string, Booking>();
  readonly #createId: () => string;

  constructor(createId: () => string) {
    this.#createId = createId;
  }

  on(date: DateId): readonly Booking[] {
    return [...this.#bookings.values()].filter((booking) => booking.date === date).sort((a, b) => a.start - b.start);
  }

  add(request: BookingRequest): Booking {
    const time = timeOf(request);
    if (this.on(request.date).some((other) => other.barber === request.barber && overlaps(other, time))) {
      throw new BookingRefused('taken');
    }
    const booking = { ...request, ...time, id: this.#createId(), cents: SERVICES[request.service].cents };
    this.#bookings.set(booking.id, booking);
    return booking;
  }

  remove(id: string): Booking | null {
    const booking = this.#bookings.get(id) ?? null;
    this.#bookings.delete(id);
    return booking;
  }

  /** Puts back a booking that already has an id, for example one made in another window. */
  restore(booking: Booking): void {
    this.#bookings.set(booking.id, booking);
  }
}
