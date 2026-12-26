import { z } from 'zod';
import { isDate, openingHours, type DateId } from './calendar.ts';
import { BARBER_IDS, BREAKS, SERVICE_IDS, SERVICES, STEP, type Interval } from './shop.ts';
import { earliestStart, overlaps } from './slots.ts';

export const dateSchema = z.string().refine(isDate, 'Expected a date such as 2026-12-29');

/** Strict: a request that brings its own price or length is refused, not corrected. */
export const bookingSchema = z.strictObject({
  service: z.enum(SERVICE_IDS),
  barber: z.enum(BARBER_IDS),
  date: dateSchema,
  start: z.int().min(0).max(24 * 60 - STEP).multipleOf(STEP),
  name: z.string().trim().min(2).max(60),
});

export type BookingRequest = z.infer<typeof bookingSchema>;

export interface Booking extends BookingRequest {
  readonly id: string;
  readonly end: number;
  readonly cents: number;
}

export type Refusal = 'closed' | 'past' | 'taken';

export class BookingRefused extends Error {
  constructor(readonly reason: Refusal) {
    super(reason);
  }
}

export const timeOf = ({ service, start }: Pick<BookingRequest, 'service' | 'start'>): Interval => ({
  start,
  end: start + SERVICES[service].minutes,
});

/** Rules that do not depend on other customers. Whether the time is still free is up to the store. */
export function checkRules(request: BookingRequest, now: Date): void {
  const hours = openingHours(request.date);
  const wanted = timeOf(request);
  if (!hours || wanted.start < hours.start || wanted.end > hours.end) throw new BookingRefused('closed');
  if (overlaps(wanted, BREAKS[request.barber])) throw new BookingRefused('closed');
  if (wanted.start < earliestStart(request.date, now)) throw new BookingRefused('past');
}

/** What the app needs from storage. The server uses SQLite, the demo and the tests use memory. */
export interface BookingStore {
  on(date: DateId): readonly Booking[];
  /** Throws BookingRefused('taken') if any part of the time is gone. */
  add(request: BookingRequest): Booking;
  remove(id: string): Booking | null;
}
