import type { BarberId, ServiceId } from '@qassa/core';

/** Every language must fill in all of these, or the build fails. */
export interface Texts {
  readonly brand: string;
  /** Shown to customers of a real shop. */
  readonly intro: string;
  /** Shown while customer and shop share one page. */
  readonly introDemo: string;
  readonly customer: string;
  readonly shop: string;
  readonly service: string;
  readonly services: Readonly<Record<ServiceId, string>>;
  readonly day: string;
  readonly time: string;
  /** Explains the poles. */
  readonly hint: string;
  readonly barbers: Readonly<Record<BarberId, string>>;
  readonly name: string;
  /** Placeholders: {time} and {barber}. */
  readonly book: string;
  readonly sending: string;
  readonly booked: string;
  /** Placeholders: {day}, {time} and {barber}. */
  readonly appointment: string;
  readonly cancel: string;
  readonly another: string;
  readonly seeDiary: string;
  readonly taken: string;
  readonly failed: string;
  readonly full: string;
  readonly diary: string;
  readonly count: string;
  readonly sum: string;
  readonly remove: string;
  readonly removeSure: string;
  readonly empty: string;
  readonly demo: string;
  readonly secondWindow: string;
  readonly key: string;
  readonly openDiary: string;
  readonly wrongKey: string;
  readonly language: string;
}
