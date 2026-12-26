import type { DateId } from '@qassa/core';
import { useEffect, useState } from 'react';
import type { ShopClient } from './client/index.ts';

export type Loaded<T> = { readonly date: DateId; readonly data: T } | { readonly date: DateId; readonly error: unknown };

/** Loads one day and loads it again whenever the shop reports a change. */
export function useDay<T>(client: ShopClient, date: DateId, load: (date: DateId) => Promise<T>): Loaded<T> | null {
  const [loaded, setLoaded] = useState<Loaded<T> | null>(null);
  useEffect(() => {
    let current = true;
    const refresh = (): void => {
      load(date).then(
        (data) => current && setLoaded({ date, data }),
        (error: unknown) => current && setLoaded({ date, error }),
      );
    };
    refresh();
    const stop = client.watch(date, refresh);
    return () => {
      current = false;
      stop();
    };
  }, [client, date, load]);
  return loaded?.date === date ? loaded : null;
}

/** The current time, fresh enough that passed appointments disappear while the page is open. */
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}
