import type { Booking, DateId } from '@qassa/core';
import { AnimatePresence, motion } from 'framer-motion';
import { useLayoutEffect, useRef, useState } from 'react';
import { formatTime, useLocale } from '../i18n/index.ts';
import { flyIn, whirl } from '../motion.ts';
import { Stripes } from './Stripes.tsx';

/** A booking on its way from the customer's pole to the diary. */
export interface Arrival {
  readonly id: string;
  readonly from: DOMRect;
}

interface DiaryProps {
  readonly date: DateId;
  readonly bookings: readonly Booking[];
  readonly arrival: Arrival | null;
  readonly shown: boolean;
  readonly onCancel: (id: string) => void;
}

/** What the shop sees: the same day as the poles, but with names. */
export function Diary({ date, bookings, arrival, shown, onCancel }: DiaryProps) {
  const { texts, longDate, price, number } = useLocale();
  const [asking, setAsking] = useState<string | null>(null);
  const total = bookings.reduce((sum, { cents }) => sum + cents, 0);

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2 border-b-2 border-ink px-5 pt-5 pb-3 sm:px-7">
        <div>
          <h2 className="font-display text-3xl leading-none">{texts.diary}</h2>
          <p className="mt-1 text-ink-soft">{longDate(date)}</p>
        </div>
        <dl className="flex gap-6 text-sm">
          <Fact label={texts.count} value={number(bookings.length)} />
          <Fact label={texts.sum} value={price(total)} />
        </dl>
      </header>
      {bookings.length === 0 && <p className="px-5 py-8 text-ink-soft sm:px-7">{texts.empty}</p>}
      <ol className="relative flex-1 xl:overflow-y-auto">
        <AnimatePresence initial={false}>
          {bookings.map((booking) => (
            <Entry
              key={booking.id}
              booking={booking}
              from={arrival?.id === booking.id ? arrival.from : null}
              shown={shown}
              asking={asking === booking.id}
              onAsk={() => setAsking(booking.id)}
              onCancel={() => onCancel(booking.id)}
            />
          ))}
        </AnimatePresence>
      </ol>
    </>
  );
}

function Fact({ label, value }: { readonly label: string; readonly value: string }) {
  return (
    <div>
      <dt className="text-ink-soft">{label}</dt>
      <dd className="text-lg font-medium tabular-nums">{value}</dd>
    </div>
  );
}

/** Scrolls only the list if it has its own scroll bar, so the customer's side stays where it is. */
function bringIntoView(strip: HTMLElement): void {
  const row = strip.closest('li');
  const list = strip.closest('ol');
  if (!row || !list) return;
  if (list.scrollHeight > list.clientHeight) list.scrollTop = row.offsetTop - (list.clientHeight - row.offsetHeight) / 2;
  else row.scrollIntoView({ block: 'center' });
}

interface EntryProps {
  readonly booking: Booking;
  readonly from: DOMRect | null;
  readonly shown: boolean;
  readonly asking: boolean;
  readonly onAsk: () => void;
  readonly onCancel: () => void;
}

function Entry({ booking, from, shown, asking, onAsk, onCancel }: EntryProps) {
  const { texts, price } = useLocale();
  const strip = useRef<HTMLSpanElement>(null);
  const landed = useRef(false);

  useLayoutEffect(() => {
    // On a phone the diary is hidden at first, so the strip waits until somebody looks.
    if (!from || landed.current || !strip.current?.offsetWidth) return;
    landed.current = true;
    bringIntoView(strip.current);
    flyIn(strip.current, from);
    whirl(booking.barber);
  }, [from, shown, booking.barber]);

  return (
    <motion.li
      initial={from ? { backgroundColor: '#c3dfd7' } : false}
      animate={{ backgroundColor: '#c3dfd700', transition: { duration: 1.6, delay: 1.4 } }}
      exit={{ opacity: 0, height: 0, transition: { duration: 0.25 } }}
      className="grid min-h-12 grid-cols-[0.9rem_3.2rem_1fr_auto] items-center gap-x-3 overflow-hidden border-b border-rule py-1.5 pe-3 ps-5 sm:grid-cols-[0.9rem_3.2rem_1fr_1.2fr_4.5rem_4rem_auto] sm:ps-7"
    >
      <span ref={strip} className="stripes relative h-8 self-center">
        <Stripes barber={booking.barber} />
      </span>
      <span className="font-medium tabular-nums">{formatTime(booking.start)}</span>
      <span className="min-w-0">
        <span className="block truncate font-medium">
          <bdi>{booking.name}</bdi>
        </span>
        <span className="block truncate text-sm text-ink-soft sm:hidden">
          {texts.services[booking.service]}, {texts.barbers[booking.barber]}
        </span>
      </span>
      <span className="hidden truncate text-ink-soft sm:block">{texts.services[booking.service]}</span>
      <span className="hidden truncate text-ink-soft sm:block">{texts.barbers[booking.barber]}</span>
      <span className="hidden text-end tabular-nums sm:block">{price(booking.cents)}</span>
      <button
        type="button"
        className={`min-h-11 px-3 text-sm ${asking ? 'bg-red font-medium text-white' : 'text-ink-soft underline decoration-1 underline-offset-4 hover:text-red'}`}
        onClick={asking ? onCancel : onAsk}
      >
        {asking ? texts.removeSure : texts.remove}
        <span className="sr-only">
          {' '}
          {formatTime(booking.start)} {booking.name}
        </span>
      </button>
    </motion.li>
  );
}
