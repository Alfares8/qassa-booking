/** Facts about the shop. Texts live in the web app. All times are minutes after midnight, shop time. */
export const TIME_ZONE = 'Europe/Berlin';

/** Appointments start and end on a quarter of an hour. */
export const STEP = 15;

/** A customer cannot book a time that begins in the next few minutes. */
export const NOTICE = 15;

export const SERVICE_IDS = ['cut', 'both', 'beard', 'shave', 'child'] as const;
export type ServiceId = (typeof SERVICE_IDS)[number];

export interface Service {
  readonly minutes: number;
  /** Whole cents, so sums never pick up rounding errors. */
  readonly cents: number;
}

export const SERVICES: Readonly<Record<ServiceId, Service>> = {
  cut: { minutes: 30, cents: 2400 },
  both: { minutes: 45, cents: 3400 },
  beard: { minutes: 15, cents: 1300 },
  shave: { minutes: 30, cents: 1900 },
  child: { minutes: 30, cents: 1600 },
};

export const BARBER_IDS = ['samer', 'emre', 'yusuf'] as const;
export type BarberId = (typeof BARBER_IDS)[number];

export interface Interval {
  readonly start: number;
  readonly end: number;
}

const at = (hour: number, minute = 0): number => hour * 60 + minute;

/** Sunday first, as in Date.getUTCDay(). */
export const WEEK: readonly (Interval | null)[] = [
  null,
  null,
  { start: at(10), end: at(19) },
  { start: at(10), end: at(19) },
  { start: at(10), end: at(19) },
  { start: at(10), end: at(19) },
  { start: at(9), end: at(17) },
];

/** Breaks are staggered, so two of the three chairs always work. */
export const BREAKS: Readonly<Record<BarberId, Interval>> = {
  samer: { start: at(13), end: at(13, 30) },
  emre: { start: at(13, 30), end: at(14) },
  yusuf: { start: at(14), end: at(14, 30) },
};
