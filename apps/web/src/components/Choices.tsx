import { SERVICE_IDS, SERVICES, type DateId, type ServiceId } from '@qassa/core';
import type { ReactNode } from 'react';
import { useLocale } from '../i18n/index.ts';

interface RadioProps<T extends string> {
  readonly name: string;
  readonly value: T;
  readonly checked: boolean;
  readonly className: string;
  readonly onChange: (value: T) => void;
  readonly children: ReactNode;
}

/** A native radio button under our own look, so arrow keys and screen readers just work. */
function Radio<T extends string>({ name, value, checked, className, onChange, children }: RadioProps<T>) {
  return (
    <label
      className={`relative ${className} transition-colors has-checked:bg-ink has-checked:text-porcelain has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-blue`}
    >
      <input type="radio" name={name} value={value} checked={checked} onChange={() => onChange(value)} className="sr-only" />
      {children}
    </label>
  );
}

interface ServicePickerProps {
  readonly value: ServiceId;
  readonly onChange: (service: ServiceId) => void;
}

export function ServicePicker({ value, onChange }: ServicePickerProps) {
  const { texts, price, minutes } = useLocale();
  return (
    <fieldset>
      <legend className="mb-2 font-medium">{texts.service}</legend>
      <div className="grid grid-cols-2 gap-px border border-line bg-line xl:grid-cols-1">
        {SERVICE_IDS.map((id) => (
          <Radio key={id} name="service" value={id} checked={id === value} onChange={onChange} className="grid min-h-12 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 bg-tile px-2.5 py-1.5 max-[359px]:text-sm sm:px-3 xl:min-h-11 odd:last:col-span-2 xl:odd:last:col-span-1">
            <span className="leading-tight">
              {texts.services[id]} <span className="block text-xs opacity-80 xl:inline xl:ps-1">{minutes(SERVICES[id].minutes)}</span>
            </span>
            <span className="font-medium tabular-nums">{price(SERVICES[id].cents)}</span>
          </Radio>
        ))}
      </div>
    </fieldset>
  );
}

interface DayPickerProps {
  readonly days: readonly DateId[];
  readonly value: DateId;
  readonly onChange: (date: DateId) => void;
}

export function DayPicker({ days, value, onChange }: DayPickerProps) {
  const { texts, weekday, dayOfMonth, longDate } = useLocale();
  return (
    <fieldset className="mt-5 xl:mt-4">
      <legend className="mb-2 font-medium">{texts.day}</legend>
      <div className="grid auto-cols-fr grid-flow-col gap-px border border-line bg-line">
        {days.map((date) => (
          <Radio key={date} name="day" value={date} checked={date === value} onChange={onChange} className="flex min-h-14 flex-col items-center justify-center bg-tile px-0.5 text-center">
            <span className="text-xs">{weekday(date)}</span>
            <span aria-hidden="true" className="text-lg leading-tight font-medium tabular-nums">{dayOfMonth(date)}</span>
            <span className="sr-only">{longDate(date)}</span>
          </Radio>
        ))}
      </div>
    </fieldset>
  );
}
