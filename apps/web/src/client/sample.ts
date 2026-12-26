import {
  BARBER_IDS,
  BREAKS,
  openingHours,
  overlaps,
  SERVICE_IDS,
  SERVICES,
  STEP,
  timeOf,
  type Booking,
  type DateId,
} from '@qassa/core';

const NAMES = [
  'Jonas', 'Ahmad', 'Leon', 'Mehmet', 'Paul', 'Karim', 'Finn', 'Omar', 'Luca', 'Deniz', 'Noah', 'Hassan',
  'Elias', 'Can', 'Felix', 'Rami', 'Ben', 'Murat', 'Samuel', 'Tarek', 'Moritz', 'Nabil', 'Anton', 'Kerem',
] as const;

/** Small seeded random generator (mulberry32), so a day looks the same in every window. */
function randomFrom(text: string): () => number {
  let seed = [...text].reduce((hash, letter) => Math.imul(hash ^ letter.charCodeAt(0), 16_777_619), 2_166_136_261);
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let value = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296;
  };
}

/** A believable day for the demo: about two thirds full, with gaps to book. */
export function sampleDay(date: DateId): readonly Booking[] {
  const hours = openingHours(date);
  if (!hours) return [];
  const bookings: Booking[] = [];
  for (const barber of BARBER_IDS) {
    const random = randomFrom(date + barber);
    const pick = <T>(list: readonly T[]): T => list[Math.floor(random() * list.length)] as T;
    let start = hours.start + (random() < 0.5 ? 0 : STEP * 2);
    while (start < hours.end) {
      const service = pick(SERVICE_IDS);
      const time = timeOf({ service, start });
      if (overlaps(time, BREAKS[barber])) start = BREAKS[barber].end;
      else if (time.end > hours.end) break;
      else {
        bookings.push({ id: `sample-${date}-${barber}-${start}`, service, barber, date, ...time, name: pick(NAMES), cents: SERVICES[service].cents });
        start = time.end + (random() < 0.5 ? 0 : STEP * (2 + Math.floor(random() * 4)));
      }
    }
  }
  return bookings;
}
