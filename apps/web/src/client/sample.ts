import {
  BARBER_IDS,
  BREAKS,
  openingHours,
  overlaps,
  SERVICES,
  STEP,
  timeOf,
  type Booking,
  type DateId,
  type ServiceId,
} from '@qassa/core';

/** Made-up customers. More than a day can hold, so nobody comes in twice. */
const CUSTOMERS = [
  'Jonas', 'Ahmad S.', 'Leon', 'Mehmet', 'Oskar', 'Karim', 'Finn', 'Omar', 'Luca', 'Deniz', 'Noah W.', 'Hassan',
  'Elias', 'Can', 'Felix', 'Rami', 'Ben', 'Murat A.', 'Samuel', 'Tarek', 'Moritz', 'Nabil', 'Emre T.', 'Kerem',
  'Jannik', 'Bilal', 'Paul', 'Murat D.', 'Ole', 'Ibrahim', 'Tim', 'Ahmad H.', 'David', 'Marek', 'Emil', 'Yassin',
  'Noah B.', 'Serkan', 'Lukas', 'Fadi', 'Bruno', 'Kaan', 'Leon K.', 'Adam', 'Matteo', 'Hussein', 'Till', 'Baran',
] as const;

/** What ten customers ask for. Most of them just want a haircut. */
const TEN_CUSTOMERS: readonly ServiceId[] = ['cut', 'cut', 'cut', 'cut', 'both', 'both', 'child', 'child', 'beard', 'shave'];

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

function shuffled<T>(list: readonly T[], random: () => number): T[] {
  const cards = [...list];
  for (let last = cards.length - 1; last > 0; last -= 1) {
    const other = Math.floor(random() * (last + 1));
    [cards[last], cards[other]] = [cards[other] as T, cards[last] as T];
  }
  return cards;
}

/** A believable day for the demo: about two thirds full, with gaps to book. */
export function sampleDay(date: DateId): readonly Booking[] {
  const hours = openingHours(date);
  if (!hours) return [];
  const bookings: Booking[] = [];
  const names = shuffled(CUSTOMERS, randomFrom(date));
  for (const barber of BARBER_IDS) {
    const random = randomFrom(date + barber);
    let start = hours.start + (random() < 0.5 ? 0 : STEP * 2);
    while (start < hours.end) {
      const service = TEN_CUSTOMERS[Math.floor(random() * TEN_CUSTOMERS.length)] as ServiceId;
      const time = timeOf({ service, start });
      if (overlaps(time, BREAKS[barber])) start = BREAKS[barber].end;
      else if (time.end > hours.end) break;
      else {
        const name = names[bookings.length % names.length] as string;
        bookings.push({ id: `sample-${date}-${barber}-${start}`, service, barber, date, ...time, name, cents: SERVICES[service].cents });
        start = time.end + (random() < 0.5 ? 0 : STEP * (2 + Math.floor(random() * 4)));
      }
    }
  }
  return bookings;
}
