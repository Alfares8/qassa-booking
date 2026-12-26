import type { Request, Response } from 'express';
import type { DateId } from '@qassa/core';

const HEARTBEAT = 25_000;

/**
 * Tells open pages that a day has changed. The message carries no data: each page then asks for
 * what it is allowed to see, so a customer can never receive a name by accident.
 */
export class LiveDays {
  readonly #listeners = new Map<DateId, Set<Response>>();

  listen(date: DateId, request: Request, response: Response): void {
    response.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' });
    response.write('retry: 3000\n\n');
    const day = this.#listeners.get(date) ?? new Set();
    this.#listeners.set(date, day.add(response));
    // Proxies close connections that stay silent.
    const heartbeat = setInterval(() => response.write(': still here\n\n'), HEARTBEAT);
    request.once('close', () => {
      clearInterval(heartbeat);
      day.delete(response);
      if (day.size === 0) this.#listeners.delete(date);
    });
  }

  changed(date: DateId): void {
    for (const response of this.#listeners.get(date) ?? []) response.write('event: changed\ndata: {}\n\n');
  }

  close(): void {
    for (const day of this.#listeners.values()) for (const response of day) response.end();
    this.#listeners.clear();
  }
}
