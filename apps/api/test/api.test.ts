import { mkdtempSync, rmSync } from 'node:fs';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Booking } from '@qassa/core';
import { describeStore } from '../../../packages/core/test/store-contract.ts';
import { createApp } from '../src/app.ts';
import { loadConfig } from '../src/config.ts';
import { SqliteStore } from '../src/sqlite-store.ts';

const KEY = 'a-long-key-for-the-tests';
const wanted = { service: 'cut', barber: 'emre', date: '2026-12-29', start: 600, name: 'Leyla' };

describeStore('SqliteStore', () => new SqliteStore(':memory:'));

describe('SqliteStore', () => {
  it('stops two server processes from selling the same time', () => {
    const folder = mkdtempSync(join(tmpdir(), 'qassa-'));
    const first = new SqliteStore(join(folder, 'shared.db'));
    const second = new SqliteStore(join(folder, 'shared.db'));
    first.add({ ...wanted, service: 'cut', barber: 'emre' });
    expect(() => second.add({ ...wanted, service: 'beard', barber: 'emre', start: 615 })).toThrow('taken');
    expect(second.on(wanted.date)).toHaveLength(1);
    first.close();
    second.close();
    rmSync(folder, { recursive: true });
  });
});

describe('API', () => {
  let server: Server;
  let base: string;

  const start = (writesPerMinute = 100): void => {
    const app = createApp({
      store: new SqliteStore(':memory:'),
      shopKey: KEY,
      corsOrigins: ['https://shop.example'],
      now: () => new Date('2026-12-28T12:00:00Z'),
      writesPerMinute,
    });
    server = app.listen(0);
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  };
  const book = (body: unknown): Promise<Response> =>
    fetch(`${base}/api/bookings`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const diary = (authorization: string): Promise<Response> =>
    fetch(`${base}/api/shop/days/2026-12-29`, { headers: { Authorization: authorization } });

  beforeEach(() => start());
  afterEach(() => {
    server.closeAllConnections();
    server.close();
  });

  it('books a time, works out the price and shows it as busy', async () => {
    const response = await book(wanted);
    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({ ...wanted, end: 630, cents: 2400 });
    const day = await (await fetch(`${base}/api/days/2026-12-29`)).json();
    expect(day).toEqual({
      date: '2026-12-29',
      hours: { start: 600, end: 1140 },
      busy: {
        samer: [{ start: 780, end: 810 }],
        emre: [{ start: 600, end: 630 }, { start: 810, end: 840 }],
        yusuf: [{ start: 840, end: 870 }],
      },
    });
  });

  it('gives one of twenty simultaneous customers the time', async () => {
    const answers = await Promise.all(Array.from({ length: 20 }, () => book(wanted)));
    const count = (status: number): number => answers.filter((answer) => answer.status === status).length;
    expect([count(201), count(409)]).toEqual([1, 19]);
  });

  it('never shows customers a name', async () => {
    await book(wanted);
    const text = await (await fetch(`${base}/api/days/2026-12-29`)).text();
    expect(text).not.toContain('Leyla');
    expect(text).not.toContain('cut');
  });

  it('opens the diary only with the right key', async () => {
    await book(wanted);
    for (const wrong of ['', 'Bearer ', `Bearer ${KEY}x`, KEY]) expect((await diary(wrong)).status).toBe(401);
    const entries = (await (await diary(`Bearer ${KEY}`)).json()) as Booking[];
    expect(entries.map(({ name }) => name)).toEqual(['Leyla']);
  });

  it('cancels with the id of the booking and frees the time', async () => {
    const { id } = (await (await book(wanted)).json()) as Booking;
    expect((await fetch(`${base}/api/bookings/${id}`, { method: 'DELETE' })).status).toBe(204);
    expect((await fetch(`${base}/api/bookings/${id}`, { method: 'DELETE' })).status).toBe(404);
    expect((await book(wanted)).status).toBe(201);
  });

  it.each([
    ['a price from the customer', { ...wanted, cents: 1 }, 400],
    ['a time between two quarters', { ...wanted, start: 601 }, 400],
    ['a closed day', { ...wanted, date: '2026-12-27' }, 409],
    ['the past', { ...wanted, date: '2026-12-23' }, 409],
    ['the break', { ...wanted, start: 810 }, 409],
  ])('refuses %s', async (_reason, body, status) => {
    expect((await book(body)).status).toBe(status);
  });

  it('answers broken JSON and unknown paths without internals', async () => {
    const broken = await fetch(`${base}/api/bookings`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{' });
    expect(broken.status).toBe(400);
    expect(await broken.json()).toEqual({ error: 'invalid_request' });
    expect((await fetch(`${base}/api/nothing`)).status).toBe(404);
  });

  it('limits how often one address can book', async () => {
    server.close();
    start(2);
    const statuses = [];
    for (const minute of [600, 630, 660]) statuses.push((await book({ ...wanted, start: minute })).status);
    expect(statuses).toEqual([201, 201, 429]);
  });

  it('allows only the configured website', async () => {
    const response = await fetch(`${base}/api/health`, { headers: { Origin: 'https://other.example' } });
    expect(response.headers.get('access-control-allow-origin')).not.toBe('https://other.example');
    expect(response.headers.get('x-powered-by')).toBeNull();
    expect(response.headers.get('content-security-policy')).toBeTruthy();
  });

  it('tells open pages about a change without saying what changed', async () => {
    const stop = new AbortController();
    const stream = await fetch(`${base}/api/days/2026-12-29/events`, { signal: stop.signal });
    expect(stream.headers.get('content-type')).toBe('text/event-stream');
    let received = '';
    const reading = (async () => {
      for await (const chunk of stream.body!.pipeThrough(new TextDecoderStream())) received += chunk;
    })().catch(() => undefined);
    await book({ ...wanted, date: '2026-12-30' });
    await book(wanted);
    await vi.waitFor(() => expect(received).toContain('event: changed'));
    expect(received.match(/event: changed/g)).toHaveLength(1);
    expect(received).not.toContain('Leyla');
    stop.abort();
    await reading;
  });
});

describe('settings', () => {
  it('refuses to start without a proper key', () => {
    expect(() => loadConfig({})).toThrow('SHOP_KEY');
    expect(() => loadConfig({ SHOP_KEY: 'short' })).toThrow('16 characters');
    expect(loadConfig({ SHOP_KEY: KEY })).toMatchObject({ PORT: 4000, CORS_ORIGINS: ['http://localhost:5173'] });
  });
});
