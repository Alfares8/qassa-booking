import { BookingRefused, type Booking, type BusyDay, type Refusal } from '@qassa/core';
import { ConnectionLost, WrongKey, type ShopClient } from './client.ts';

const REFUSALS: readonly string[] = ['closed', 'past', 'taken'] satisfies Refusal[];

export function createHttpClient(url: string): ShopClient {
  async function ask(path: string, init?: RequestInit): Promise<Response> {
    let response: Response;
    try {
      response = await fetch(`${url}${path}`, init);
    } catch {
      throw new ConnectionLost();
    }
    if (response.ok) return response;
    if (response.status === 401) throw new WrongKey();
    const { error } = (await response.json().catch(() => ({}))) as { error?: string };
    if (error && REFUSALS.includes(error)) throw new BookingRefused(error as Refusal);
    throw new ConnectionLost();
  }

  return {
    demo: false,
    day: async (date) => (await (await ask(`/api/days/${date}`)).json()) as BusyDay,
    book: async (request) => {
      const body = JSON.stringify(request);
      const response = await ask('/api/bookings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
      return (await response.json()) as Booking;
    },
    cancel: async (id) => void (await ask(`/api/bookings/${id}`, { method: 'DELETE' })),
    diary: async (date, key) => {
      const response = await ask(`/api/shop/days/${date}`, { headers: { Authorization: `Bearer ${key}` } });
      return (await response.json()) as Booking[];
    },
    watch: (date, onChange) => {
      const events = new EventSource(`${url}/api/days/${date}/events`);
      events.addEventListener('changed', onChange);
      return () => events.close();
    },
  };
}
