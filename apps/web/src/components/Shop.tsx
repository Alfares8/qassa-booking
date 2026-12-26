import type { DateId } from '@qassa/core';
import { useCallback, useState, type FormEvent, type ReactNode } from 'react';
import { WrongKey, type ShopClient } from '../client/index.ts';
import { useLocale } from '../i18n/index.ts';
import { useDay } from '../useDay.ts';
import { Diary, type Arrival } from './Diary.tsx';

interface ShopProps {
  readonly client: ShopClient;
  readonly date: DateId;
  readonly arrival: Arrival | null;
  /** False while a phone shows the customer's side. */
  readonly shown: boolean;
}

/** The diary, behind the key of the shop. The demo has no secrets and opens at once. */
export function Shop(props: ShopProps) {
  const { client } = props;
  const [key, setKey] = useState(client.demo ? 'demo' : null);
  const { texts } = useLocale();
  if (key === null) return <KeyForm onKey={setKey} />;
  return <OpenDiary {...props} shopKey={key} retry={<KeyForm problem={texts.wrongKey} onKey={setKey} />} />;
}

interface OpenDiaryProps extends ShopProps {
  readonly shopKey: string;
  readonly retry: ReactNode;
}

function OpenDiary({ client, date, arrival, shown, shopKey, retry }: OpenDiaryProps) {
  const { texts } = useLocale();
  const load = useCallback((day: DateId) => client.diary(day, shopKey), [client, shopKey]);
  const loaded = useDay(client, date, load);
  if (!loaded) return null;
  if ('error' in loaded) {
    return loaded.error instanceof WrongKey ? retry : <p className="p-7">{texts.failed}</p>;
  }
  return <Diary key={date} date={date} bookings={loaded.data} arrival={arrival} shown={shown} onCancel={(id) => void client.cancel(id)} />;
}

function KeyForm({ problem, onKey }: { readonly problem?: string; readonly onKey: (key: string) => void }) {
  const { texts } = useLocale();
  function open(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    onKey(String(new FormData(event.currentTarget).get('key')));
  }
  return (
    <form className="max-w-sm p-7" onSubmit={open}>
      <label className="font-medium">
        {texts.key}
        <input name="key" type="password" required autoComplete="current-password" className="mt-1 block h-12 w-full border border-ink bg-porcelain px-3 font-normal" />
      </label>
      {problem && <p role="alert" className="mt-2 text-sm text-red">{problem}</p>}
      <button type="submit" className="mt-3 min-h-12 bg-ink px-5 font-medium text-porcelain">{texts.openDiary}</button>
    </form>
  );
}
