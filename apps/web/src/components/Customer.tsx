import {
  BARBER_IDS,
  BookingRefused,
  freeStarts,
  nearestStart,
  openDays,
  SERVICES,
  shopTime,
  type BarberId,
  type Booking,
  type DateId,
  type ServiceId,
} from '@qassa/core';
import { useCallback, useMemo, useRef, useState, type FormEvent } from 'react';
import type { ShopClient } from '../client/index.ts';
import { formatTime, useLocale } from '../i18n/index.ts';
import { useDay, useNow } from '../useDay.ts';
import type { Arrival } from './Diary.tsx';
import { DayPicker, ServicePicker } from './Choices.tsx';
import { Poles, type Choice } from './Poles.tsx';

const DAYS_AHEAD = 5;

type Status =
  | { readonly step: 'choosing'; readonly problem?: 'taken' | 'failed' }
  | { readonly step: 'sending' }
  | { readonly step: 'booked'; readonly booking: Booking };

interface CustomerProps {
  readonly client: ShopClient;
  readonly date: DateId;
  readonly onDate: (date: DateId) => void;
  readonly onBooked: (arrival: Arrival) => void;
  /** Shown after booking, where the diary is on the same page but out of sight. */
  readonly onSeeDiary?: (() => void) | undefined;
}

type Starts = Readonly<Record<BarberId, readonly number[]>>;

/** Keeps the customer as close as possible to what they pointed at; at first, the earliest time wins. */
function choose(starts: Starts, wish: Choice | null): Choice | null {
  if (wish) {
    const start = nearestStart(starts[wish.barber], wish.start);
    if (start !== null) return { barber: wish.barber, start };
  }
  const first = BARBER_IDS.flatMap((barber) => starts[barber].slice(0, 1).map((start) => ({ barber, start })));
  return first.sort((a, b) => a.start - b.start)[0] ?? null;
}

export function Customer({ client, date, onDate, onBooked, onSeeDiary }: CustomerProps) {
  const { texts, longDate } = useLocale();
  const now = useNow();
  const [service, setService] = useState<ServiceId>('cut');
  const [wish, setWish] = useState<Choice | null>(null);
  const [name, setName] = useState('');
  const [status, setStatus] = useState<Status>({ step: 'choosing' });
  const marker = useRef<HTMLDivElement>(null);

  const load = useCallback((day: DateId) => client.day(day), [client]);
  const loaded = useDay(client, date, load);
  const day = loaded && 'data' in loaded ? loaded.data : null;
  const { minutes } = SERVICES[service];
  const { date: today } = shopTime(now);
  const days = useMemo(() => openDays(today, DAYS_AHEAD), [today]);

  const starts = useMemo(() => {
    const free = {} as Record<BarberId, readonly number[]>;
    for (const id of BARBER_IDS) free[id] = day ? freeStarts({ date: day.date, minutes, busy: day.busy[id], now }) : [];
    return free;
  }, [day, minutes, now]);
  const choice = useMemo(() => choose(starts, wish), [starts, wish]);
  const fill = (text: string, values: Record<string, string>): string => text.replace(/\{(\w+)\}/g, (_match, key: string) => values[key] ?? '');
  const choosing = status.step !== 'booked';

  async function book(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!choice || status.step === 'sending') return;
    const from = marker.current?.getBoundingClientRect();
    setStatus({ step: 'sending' });
    try {
      const booking = await client.book({ service, date, name: name.trim(), ...choice });
      if (from) onBooked({ id: booking.id, from });
      setStatus({ step: 'booked', booking });
    } catch (error) {
      setStatus({ step: 'choosing', problem: error instanceof BookingRefused ? 'taken' : 'failed' });
    }
  }

  async function cancel(booking: Booking): Promise<void> {
    try {
      await client.cancel(booking.id);
      setStatus({ step: 'choosing' });
    } catch {
      setStatus({ step: 'choosing', problem: 'failed' });
    }
  }

  return (
    <>
      <div className="px-5 pt-2 sm:px-8 xl:[grid-area:choices] xl:pe-0">
        <ServicePicker value={service} onChange={setService} />
        <DayPicker days={days} value={date} onChange={onDate} />
      </div>

      <section aria-label={texts.time} className="poles px-5 pt-6 pb-6 sm:px-8 xl:pt-0 xl:pb-3 xl:[grid-area:poles]">
        {day?.hours && (
          <Poles
            day={{ ...day, hours: day.hours }}
            now={now}
            minutes={minutes}
            choice={choosing ? choice : null}
            starts={starts}
            markerRef={marker}
            onWish={(barber, start) => setWish({ barber, start })}
          />
        )}
      </section>

      <div className="sticky bottom-0 z-20 border-t border-ink bg-tile px-5 py-3 sm:px-8 xl:static xl:border-0 xl:bg-transparent xl:py-0 xl:pe-0 xl:[grid-area:form]" aria-live="polite">
        {status.step === 'booked' ? (
          <div className="grid gap-x-4 gap-y-1">
            <p className="font-display text-2xl leading-tight">{texts.booked}</p>
            <p>
              {fill(texts.appointment, {
                day: longDate(status.booking.date),
                time: formatTime(status.booking.start),
                barber: texts.barbers[status.booking.barber],
              })}
            </p>
            <div className="flex flex-wrap gap-x-5 text-sm sm:text-base xl:text-sm">
              {onSeeDiary && (
                <button type="button" className="min-h-11 font-medium underline underline-offset-4 xl:hidden" onClick={onSeeDiary}>
                  {texts.seeDiary}
                </button>
              )}
              <button type="button" className="min-h-11 underline underline-offset-4" onClick={() => setStatus({ step: 'choosing' })}>
                {texts.another}
              </button>
              <button type="button" className="min-h-11 text-ink-soft underline underline-offset-4" onClick={() => void cancel(status.booking)}>
                {texts.cancel}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={(event) => void book(event)}>
            {status.step === 'choosing' && status.problem && (
              <p role="alert" className="mb-3 bg-ink px-3 py-2 text-sm text-porcelain">
                {texts[status.problem]}
              </p>
            )}
            {!choice && day && <p className="mb-3 text-sm">{texts.full}</p>}
            <div className="grid grid-cols-[1fr_1.8fr] items-end gap-3 xl:grid-cols-1">
              <label className="text-sm font-medium">
                {texts.name}
                <input
                  required
                  minLength={2}
                  maxLength={60}
                  autoComplete="given-name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  className="mt-1 block h-12 w-full border border-ink bg-porcelain px-3 text-base font-normal"
                />
              </label>
              <button
                type="submit"
                disabled={!choice || status.step === 'sending'}
                className="min-h-12 bg-red px-2 font-medium text-white hover:bg-[#b01f27] disabled:opacity-60"
              >
                {status.step === 'sending' || !choice
                  ? texts.sending
                  : fill(texts.book, { time: formatTime(choice.start), barber: texts.barbers[choice.barber] })}
              </button>
            </div>
          </form>
        )}
      </div>
    </>
  );
}
