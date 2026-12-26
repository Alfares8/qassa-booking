import { busyDay, checkRules, MemoryStore, type Booking, type DateId } from '@qassa/core';
import type { ShopClient } from './client.ts';
import { sampleDay } from './sample.ts';

type Message =
  | { readonly type: 'hello' }
  | { readonly type: 'changes'; readonly booked: readonly Booking[]; readonly cancelled: readonly string[] };

const dayOfSample = (id: string): DateId => id.slice('sample-'.length, 'sample-0000-00-00'.length);

/**
 * Plays the server inside the browser with the same rules. Other windows of the same browser are
 * kept in step, so the customer's page and the diary can stand side by side.
 */
export function createDemoClient(now: () => Date = () => new Date()): ShopClient {
  const store = new MemoryStore(() => crypto.randomUUID());
  const filled = new Set<DateId>();
  const booked = new Map<string, Booking>();
  const cancelled = new Set<string>();
  const watchers = new Set<{ readonly date: DateId; readonly onChange: () => void }>();
  const channel = 'BroadcastChannel' in globalThis ? new BroadcastChannel('qassa-demo') : null;

  const tell = (message: Message): void => channel?.postMessage(message);
  const changed = (date: DateId): void => watchers.forEach((watcher) => watcher.date === date && watcher.onChange());

  function open(date: DateId): readonly Booking[] {
    if (!filled.has(date)) {
      filled.add(date);
      for (const booking of sampleDay(date)) if (!cancelled.has(booking.id)) store.restore(booking);
    }
    return store.on(date);
  }

  function apply({ booked: added, cancelled: removed }: Extract<Message, { type: 'changes' }>): void {
    const days = new Set<DateId>();
    for (const booking of added) {
      if (booked.has(booking.id) || cancelled.has(booking.id)) continue;
      open(booking.date);
      booked.set(booking.id, booking);
      store.restore(booking);
      days.add(booking.date);
    }
    for (const id of removed) {
      if (cancelled.has(id)) continue;
      cancelled.add(id);
      days.add(store.remove(id)?.date ?? dayOfSample(id));
      booked.delete(id);
    }
    days.forEach(changed);
  }

  channel?.addEventListener('message', ({ data }: MessageEvent<Message>) => {
    if (data.type === 'changes') apply(data);
    else if (booked.size + cancelled.size > 0) tell({ type: 'changes', booked: [...booked.values()], cancelled: [...cancelled] });
  });
  tell({ type: 'hello' });

  return {
    demo: true,
    day: async (date) => busyDay(date, open(date)),
    diary: async (date) => open(date),
    book: async (request) => {
      await new Promise((resolve) => setTimeout(resolve, 350));
      checkRules(request, now());
      open(request.date);
      const booking = store.add(request);
      booked.set(booking.id, booking);
      tell({ type: 'changes', booked: [booking], cancelled: [] });
      changed(booking.date);
      return booking;
    },
    cancel: async (id) => {
      const booking = store.remove(id);
      if (!booking) return;
      cancelled.add(id);
      booked.delete(id);
      tell({ type: 'changes', booked: [], cancelled: [id] });
      changed(booking.date);
    },
    watch: (date, onChange) => {
      const watcher = { date, onChange };
      watchers.add(watcher);
      return () => void watchers.delete(watcher);
    },
  };
}
