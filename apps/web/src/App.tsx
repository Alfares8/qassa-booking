import { openDays, shopTime, type DateId } from '@qassa/core';
import { MotionConfig } from 'framer-motion';
import { useCallback, useState } from 'react';
import type { ShopClient } from './client/index.ts';
import { Customer } from './components/Customer.tsx';
import type { Arrival } from './components/Diary.tsx';
import { LanguageSwitch } from './components/LanguageSwitch.tsx';
import { Shop } from './components/Shop.tsx';
import { LANGUAGES, LocaleProvider, useLanguage, type Language } from './i18n/index.ts';

const SIDES = ['customer', 'shop'] as const;
type Side = (typeof SIDES)[number];

/** `?view=shop` or `?view=customer` shows one side only. The demo shows both, a real shop the customer's. */
function sidesFromAddress(demo: boolean): readonly Side[] {
  const wanted = SIDES.find((side) => side === new URLSearchParams(location.search).get('view'));
  if (wanted) return [wanted];
  return demo ? SIDES : ['customer'];
}

export function App({ client }: { readonly client: ShopClient }) {
  const [language, setLanguage] = useLanguage();
  const { texts } = LANGUAGES[language];
  const [sides] = useState(() => sidesFromAddress(client.demo));
  const both = sides.length === 2;
  const [front, setFront] = useState<Side>(sides[0] ?? 'customer');
  const [unseen, setUnseen] = useState(0);
  const [date, setDate] = useState<DateId>(() => openDays(shopTime(new Date()).date, 1)[0] as DateId);
  const [arrival, setArrival] = useState<Arrival | null>(null);

  const receive = useCallback((next: Arrival) => {
    setArrival(next);
    setUnseen((count) => count + 1);
  }, []);
  function show(side: Side): void {
    setFront(side);
    if (side === 'shop') setUnseen(0);
  }
  /** Both sides share the page on wide screens; on a phone only the one in front is visible. */
  const visibility = (side: Side): string => (front === side ? '' : 'max-xl:hidden');

  return (
    <LocaleProvider language={language}>
      <MotionConfig reducedMotion="user">
        <div className={`min-h-dvh xl:h-dvh ${both ? 'xl:grid xl:grid-cols-[minmax(0,48rem)_minmax(30rem,1fr)]' : ''}`}>
          <div className={`mx-auto w-full max-w-3xl flex-col xl:flex xl:min-h-0 xl:overflow-y-auto ${sides.includes('customer') ? '' : 'xl:hidden'}`}>
            <header className="flex flex-wrap items-center justify-between gap-x-6 px-5 pt-3 sm:px-8 xl:flex-nowrap xl:pt-4 xl:pb-4">
              <h1 className="font-display text-5xl leading-none">{texts.brand}</h1>
              <p className="order-last mt-2 mb-3 w-full text-lg leading-snug text-pretty xl:order-none xl:my-0 xl:flex-1">{both ? texts.introDemo : texts.intro}</p>
              <LanguageSwitch language={language} label={texts.language} onChange={setLanguage} />
            </header>

            {both && (
              <div role="group" className="sticky top-0 z-20 mb-4 grid grid-cols-2 border-y border-ink bg-tile xl:hidden">
                {SIDES.map((side) => (
                  <button
                    key={side}
                    type="button"
                    aria-pressed={front === side}
                    className="min-h-12 font-medium aria-pressed:bg-ink aria-pressed:text-porcelain"
                    onClick={() => show(side)}
                  >
                    {texts[side]}
                    {side === 'shop' && unseen > 0 && <span className="ms-2 inline-block min-w-6 bg-red px-1.5 text-white tabular-nums">{unseen}</span>}
                  </button>
                ))}
              </div>
            )}

            {sides.includes('customer') && (
              <main
                className={`grid content-start xl:flex-1 xl:grid-cols-[19rem_minmax(0,1fr)] xl:grid-rows-[auto_1fr] xl:gap-y-5 xl:[grid-template-areas:'choices_poles'_'form_poles'] ${visibility('customer')}`}
              >
                <Customer client={client} date={date} onDate={setDate} onBooked={receive} onSeeDiary={both ? () => show('shop') : undefined} />
              </main>
            )}
            {client.demo && <DemoNote language={language} className={`xl:hidden ${visibility('customer')}`} />}
          </div>

          {sides.includes('shop') && (
            <section aria-label={texts.shop} className={`flex min-h-0 flex-col bg-porcelain xl:h-dvh xl:shadow-[0_0_40px_rgb(15_47_43/0.25)] ${visibility('shop')}`}>
              <Shop client={client} date={date} arrival={arrival} shown={front === 'shop'} />
              {client.demo && <DemoNote language={language} offerWindow={both} className="border-t border-rule max-xl:hidden" />}
            </section>
          )}
        </div>
      </MotionConfig>
    </LocaleProvider>
  );
}

interface DemoNoteProps {
  readonly language: Language;
  readonly className: string;
  readonly offerWindow?: boolean;
}

function DemoNote({ language, className, offerWindow = false }: DemoNoteProps) {
  const { texts } = LANGUAGES[language];
  return (
    <p className={`px-5 py-3 text-sm text-ink-soft sm:px-8 ${className}`}>
      {texts.demo}{' '}
      {offerWindow && (
        <a className="underline underline-offset-4" href={`?view=shop&lang=${language}`} target="_blank" rel="noreferrer">
          {texts.secondWindow}
        </a>
      )}
    </p>
  );
}
