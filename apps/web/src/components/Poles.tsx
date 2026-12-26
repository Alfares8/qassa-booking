import { BARBER_IDS, earliestStart, STEP, type BarberId, type BusyDay, type Interval } from '@qassa/core';
import { motion } from 'framer-motion';
import { useEffect, useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { formatTime, useLocale } from '../i18n/index.ts';
import { whirl } from '../motion.ts';
import { Stripes } from './Stripes.tsx';

export interface Choice {
  readonly barber: BarberId;
  readonly start: number;
}

interface PolesProps {
  readonly day: BusyDay & { readonly hours: Interval };
  readonly now: Date;
  readonly minutes: number;
  readonly choice: Choice | null;
  /** Free start times, by barber. */
  readonly starts: Readonly<Record<BarberId, readonly number[]>>;
  readonly markerRef: React.RefObject<HTMLDivElement | null>;
  /** The time the customer points at. The page answers with the closest one that is free. */
  readonly onWish: (barber: BarberId, start: number) => void;
}

const SPRING = { type: 'spring', stiffness: 480, damping: 38 } as const;

/** One pole per barber. Stripes are taken, white is free, the red marker is the customer. */
export function Poles({ day, now, minutes, choice, starts, markerRef, onWish }: PolesProps) {
  const { texts, direction } = useLocale();
  const area = useRef<HTMLDivElement>(null);
  const { hours } = day;
  useEffect(() => whirl(), []);
  const length = hours.end - hours.start;
  const percent = (value: number): string => `${(value / length) * 100}%`;
  const past = Math.min(Math.max(earliestStart(day.date, now) - hours.start, 0), length);
  const columnOf = (barber: BarberId): number => {
    const index = BARBER_IDS.indexOf(barber);
    return direction === 'rtl' ? BARBER_IDS.length - 1 - index : index;
  };

  function wishAt(event: { clientX: number; clientY: number }): void {
    const box = area.current?.getBoundingClientRect();
    if (!box) return;
    const column = Math.floor(((event.clientX - box.left) / box.width) * BARBER_IDS.length);
    const barber = BARBER_IDS.find((id) => columnOf(id) === Math.min(Math.max(column, 0), BARBER_IDS.length - 1));
    const middle = hours.start + ((event.clientY - box.top) / box.height) * length;
    if (barber) onWish(barber, middle - minutes / 2);
  }

  function drag(event: PointerEvent<HTMLDivElement>): void {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) wishAt(event);
  }

  function pressKey(event: KeyboardEvent<HTMLDivElement>): void {
    if (!choice) return;
    const times = starts[choice.barber];
    const index = times.indexOf(choice.start);
    const sideways = (event.key === 'ArrowRight' ? 1 : -1) * (direction === 'rtl' ? -1 : 1);
    const neighbour = BARBER_IDS[BARBER_IDS.indexOf(choice.barber) + sideways];
    const next: Partial<Record<string, number>> = { ArrowDown: times[index + 1], ArrowUp: times[index - 1], Home: times[0], End: times.at(-1) };
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      if (neighbour) onWish(neighbour, choice.start);
    } else if (event.key in next) {
      const start = next[event.key];
      if (start !== undefined) onWish(choice.barber, start);
    } else return;
    event.preventDefault();
  }

  return (
    <div>
      <div className="grid grid-cols-[3.4rem_1fr] gap-x-2">
        <div className="col-start-2 grid grid-cols-3">
          {BARBER_IDS.map((id) => (
            <p key={id} className={`text-center text-lg ${choice?.barber === id ? 'font-medium' : 'text-ink-soft'}`}>
              {texts.barbers[id]}
            </p>
          ))}
        </div>

        <div className="col-start-2 grid grid-cols-3">
          {BARBER_IDS.map((id) => (
            <Cap key={id} />
          ))}
        </div>

        <div className="comb relative col-start-1" style={{ height: `calc(var(--quarter) * ${length / STEP})` }} aria-hidden="true">
          {Array.from({ length: length / 60 + 1 }, (_, hour) => (
            <span key={hour} className="absolute start-0 -translate-y-1/2 text-xs text-ink-soft tabular-nums" style={{ top: percent(hour * 60) }}>
              {formatTime(hours.start + hour * 60)}
            </span>
          ))}
          {choice && (
            <motion.span
              className="absolute start-0 z-10 bg-red px-1.5 py-0.5 text-sm font-medium text-white tabular-nums"
              initial={false}
              animate={{ top: percent(choice.start - hours.start) }}
              transition={SPRING}
              style={{ y: '-50%' }}
            >
              {formatTime(choice.start)}
            </motion.span>
          )}
        </div>

        <div ref={area} className="relative col-start-2 grid grid-cols-3" onClick={wishAt}>
          {BARBER_IDS.map((id) => (
            <div key={id} className="mx-auto w-[min(100%-1.4rem,4.4rem)] shadow-[0_14px_22px_-12px_rgb(15_47_43/0.55)]">
              <div className="tube">
                {day.busy[id].map(({ start, end }) => (
                  <motion.div
                    key={start}
                    className="stripes absolute inset-x-0"
                    initial={{ clipPath: 'inset(0 0 100% 0)' }}
                    animate={{ clipPath: 'inset(0 0 0% 0)', top: percent(start - hours.start), height: percent(end - start) }}
                    transition={{ duration: 0.45, ease: 'easeOut' }}
                  >
                    <Stripes barber={id} />
                  </motion.div>
                ))}
                {past > 0 && <div className="absolute inset-x-0 top-0 bg-ink-soft/70" style={{ height: percent(past) }} />}
              </div>
            </div>
          ))}

          {choice && (
            <motion.div
              ref={markerRef}
              role="slider"
              tabIndex={0}
              aria-label={texts.time}
              aria-orientation="vertical"
              aria-valuemin={hours.start}
              aria-valuemax={hours.end - minutes}
              aria-valuenow={choice.start}
              aria-valuetext={`${formatTime(choice.start)}, ${texts.barbers[choice.barber]}`}
              className="absolute w-1/3 cursor-grab touch-none before:absolute before:-inset-y-3 before:inset-x-0 active:cursor-grabbing"
              initial={false}
              animate={{
                left: `${(columnOf(choice.barber) / BARBER_IDS.length) * 100}%`,
                top: percent(choice.start - hours.start),
                height: percent(minutes),
              }}
              transition={SPRING}
              onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
              onPointerMove={drag}
              onClick={(event) => event.stopPropagation()}
              onKeyDown={pressKey}
            >
              <span className="chrome absolute inset-x-[max(0.3rem,calc(50%-2.6rem))] -top-1 h-1 rounded-full" />
              <span className="absolute inset-y-0 inset-x-[max(0.7rem,calc(50%-2.2rem))] flex items-center justify-center bg-red text-xs leading-none font-medium text-white tabular-nums">
                {formatTime(choice.start)}
              </span>
              <span className="chrome absolute inset-x-[max(0.3rem,calc(50%-2.6rem))] -bottom-1 h-1 rounded-full" />
            </motion.div>
          )}
        </div>

        <div className="col-start-2 grid -scale-y-100 grid-cols-3">
          {BARBER_IDS.map((id) => (
            <Cap key={id} />
          ))}
        </div>
      </div>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-soft">{texts.hint}</p>
    </div>
  );
}

function Cap() {
  return (
    <div className="mt-1 flex flex-col items-center" aria-hidden="true">
      <span className="chrome size-2.5 rounded-full" />
      <span className="chrome h-2 w-9 rounded-t-full" />
      <span className="chrome h-2 w-[min(100%-0.8rem,5rem)] rounded-xs" />
    </div>
  );
}
