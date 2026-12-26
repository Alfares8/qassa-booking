import type { Booking, BookingRequest, BusyDay, DateId } from '@qassa/core';

/** Everything the page asks of the outside world. The components never know who answers. */
export interface ShopClient {
  /** True if there is no server and all data is made up. */
  readonly demo: boolean;
  day(date: DateId): Promise<BusyDay>;
  /** Rejects with BookingRefused if the time is gone, or with ConnectionLost. */
  book(request: BookingRequest): Promise<Booking>;
  cancel(id: string): Promise<void>;
  /** Rejects with WrongKey if the key does not open the diary. */
  diary(date: DateId, key: string): Promise<readonly Booking[]>;
  /** Calls back whenever that day changes, until the returned function is called. */
  watch(date: DateId, onChange: () => void): () => void;
}

export class ConnectionLost extends Error {}
export class WrongKey extends Error {}
