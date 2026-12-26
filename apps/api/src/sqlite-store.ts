import { randomUUID } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import {
  BookingRefused,
  SERVICES,
  STEP,
  timeOf,
  type Booking,
  type BookingRequest,
  type BookingStore,
  type DateId,
} from '@qassa/core';

type Row = Booking & Record<string, string | number>;

const COLUMNS = 'id, date, barber, service, name, start, "end", cents';

/**
 * Double bookings are ruled out by the database itself: every quarter of an hour in a chair is
 * one row in `quarters`, and the primary key allows it only once. No check in this file, and no
 * second server process, can get that wrong.
 */
export class SqliteStore implements BookingStore {
  readonly #db: DatabaseSync;

  constructor(file: string) {
    this.#db = new DatabaseSync(file);
    this.#db.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA foreign_keys = ON;
      PRAGMA busy_timeout = 3000;
      CREATE TABLE IF NOT EXISTS bookings (
        id TEXT PRIMARY KEY,
        date TEXT NOT NULL,
        barber TEXT NOT NULL,
        service TEXT NOT NULL,
        name TEXT NOT NULL,
        start INTEGER NOT NULL,
        "end" INTEGER NOT NULL CHECK ("end" > start),
        cents INTEGER NOT NULL CHECK (cents > 0)
      ) STRICT;
      CREATE INDEX IF NOT EXISTS bookings_by_day ON bookings (date, start);
      CREATE TABLE IF NOT EXISTS quarters (
        date TEXT NOT NULL,
        barber TEXT NOT NULL,
        minute INTEGER NOT NULL,
        booking_id TEXT NOT NULL REFERENCES bookings (id) ON DELETE CASCADE,
        PRIMARY KEY (date, barber, minute)
      ) STRICT, WITHOUT ROWID;
    `);
  }

  on(date: DateId): readonly Booking[] {
    const rows = this.#db.prepare(`SELECT ${COLUMNS} FROM bookings WHERE date = ? ORDER BY start, barber`).all(date);
    return rows.map((row) => ({ ...(row as Row) }));
  }

  add(request: BookingRequest): Booking {
    const { start, end } = timeOf(request);
    const booking: Booking = { ...request, id: randomUUID(), end, cents: SERVICES[request.service].cents };
    this.#transaction(() => {
      this.#db
        .prepare(`INSERT INTO bookings (${COLUMNS}) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(booking.id, booking.date, booking.barber, booking.service, booking.name, start, end, booking.cents);
      const quarter = this.#db.prepare('INSERT INTO quarters (date, barber, minute, booking_id) VALUES (?, ?, ?, ?)');
      for (let minute = start; minute < end; minute += STEP) quarter.run(booking.date, booking.barber, minute, booking.id);
    });
    return booking;
  }

  remove(id: string): Booking | null {
    const row = this.#db.prepare(`DELETE FROM bookings WHERE id = ? RETURNING ${COLUMNS}`).get(id);
    return row ? { ...(row as Row) } : null;
  }

  close(): void {
    this.#db.close();
  }

  #transaction(work: () => void): void {
    this.#db.exec('BEGIN IMMEDIATE');
    try {
      work();
      this.#db.exec('COMMIT');
    } catch (error) {
      this.#db.exec('ROLLBACK');
      if (isDuplicate(error)) throw new BookingRefused('taken');
      throw error;
    }
  }
}

const SQLITE_CONSTRAINT_PRIMARYKEY = 1555;
const isDuplicate = (error: unknown): boolean => (error as { errcode?: unknown } | null)?.errcode === SQLITE_CONSTRAINT_PRIMARYKEY;
