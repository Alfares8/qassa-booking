import { createHash, timingSafeEqual } from 'node:crypto';
import cors from 'cors';
import express, { type ErrorRequestHandler, type Express, type RequestHandler } from 'express';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import { z } from 'zod';
import {
  BARBER_IDS,
  BookingRefused,
  bookingSchema,
  busyTimes,
  checkRules,
  dateSchema,
  openingHours,
  type BookingStore,
} from '@qassa/core';
import { LiveDays } from './live.ts';

export interface AppOptions {
  readonly store: BookingStore;
  readonly shopKey: string;
  readonly corsOrigins: readonly string[];
  readonly live?: LiveDays;
  readonly now?: () => Date;
  /** Bookings and cancellations one address may send per minute. */
  readonly writesPerMinute?: number;
}

class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    readonly details?: unknown,
  ) {
    super(code);
  }
}

/** Validates untrusted input and turns a failure into a readable 400 answer. */
function parse<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (result.success) return result.data;
  const details = result.error.issues.map(({ path, message }) => ({ field: path.join('.'), message }));
  throw new HttpError(400, 'invalid_request', details);
}

const digest = (text: string): Buffer => createHash('sha256').update(text).digest();

/** Compares digests, so neither the length nor the first wrong letter shows in the timing. */
function requireShopKey(key: string): RequestHandler {
  const expected = digest(`Bearer ${key}`);
  return (request, _response, next) => {
    if (!timingSafeEqual(digest(request.get('authorization') ?? ''), expected)) throw new HttpError(401, 'wrong_key');
    next();
  };
}

export function createApp(options: AppOptions): Express {
  const { store, shopKey, corsOrigins, live = new LiveDays(), now = () => new Date(), writesPerMinute = 10 } = options;
  const shopOnly = requireShopKey(shopKey);
  const limit = (perMinute: number): RequestHandler =>
    rateLimit({ windowMs: 60_000, limit: perMinute, standardHeaders: 'draft-8', legacyHeaders: false });

  const app = express();
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({ origin: [...corsOrigins] }));
  app.use(express.json({ limit: '10kb' }));

  app.get('/api/health', (_request, response) => {
    response.json({ status: 'ok' });
  });

  /** For customers: when each barber is busy, and nothing about who or why. */
  app.get('/api/days/:date', (request, response) => {
    const date = parse(dateSchema, request.params['date']);
    const booked = store.on(date);
    const busy = Object.fromEntries(BARBER_IDS.map((id) => [id, busyTimes(id, booked.filter(({ barber }) => barber === id))]));
    response.set('Cache-Control', 'no-store').json({ date, hours: openingHours(date), busy });
  });

  app.get('/api/days/:date/events', (request, response) => {
    live.listen(parse(dateSchema, request.params['date']), request, response);
  });

  app.post('/api/bookings', limit(writesPerMinute), (request, response) => {
    const wanted = parse(bookingSchema, request.body);
    checkRules(wanted, now());
    const booking = store.add(wanted);
    live.changed(booking.date);
    response.status(201).json(booking);
  });

  /** The random id is only known to the customer who booked and to the shop. */
  app.delete('/api/bookings/:id', limit(writesPerMinute), (request, response) => {
    const booking = store.remove(parse(z.uuid(), request.params['id']));
    if (!booking) throw new HttpError(404, 'booking_not_found');
    live.changed(booking.date);
    response.status(204).end();
  });

  app.get('/api/shop/days/:date', limit(120), shopOnly, (request, response) => {
    response.set('Cache-Control', 'no-store').json(store.on(parse(dateSchema, request.params['date'])));
  });

  app.use(() => {
    throw new HttpError(404, 'not_found');
  });
  app.use(errorHandler);
  return app;
}

/** Known errors keep their status, anything else is logged and answered without internals. */
const errorHandler: ErrorRequestHandler = (error: unknown, _request, response, next) => {
  if (response.headersSent) return next(error);
  if (error instanceof BookingRefused) {
    response.status(409).json({ error: error.reason });
    return;
  }
  if (error instanceof HttpError) {
    response.status(error.status).json({ error: error.code, details: error.details });
    return;
  }
  const status = (error as { status?: unknown } | null)?.status;
  if (typeof status === 'number' && status >= 400 && status < 500) {
    response.status(status).json({ error: 'invalid_request' });
    return;
  }
  console.error(error);
  response.status(500).json({ error: 'internal_error' });
};
