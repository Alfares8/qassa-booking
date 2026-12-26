import type { DateId } from '@qassa/core';
import { createContext, createElement, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { ar } from './ar.ts';
import { de } from './de.ts';
import { en } from './en.ts';
import { es } from './es.ts';
import { fa } from './fa.ts';
import { fr } from './fr.ts';
import { it } from './it.ts';
import { nl } from './nl.ts';
import { pl } from './pl.ts';
import { ru } from './ru.ts';
import { tr } from './tr.ts';
import { uk } from './uk.ts';
import type { Texts } from './texts.ts';

interface LanguageEntry {
  readonly name: string;
  readonly direction: 'ltr' | 'rtl';
  /** For dates, numbers and prices. Latin digits everywhere, so times read the same in every language. */
  readonly locale: string;
  readonly texts: Texts;
}

/** To add a language: copy en.ts, translate it and add one line here. */
export const LANGUAGES = {
  ar: { name: 'العربية', direction: 'rtl', locale: 'ar-u-ca-gregory-nu-latn', texts: ar },
  en: { name: 'English', direction: 'ltr', locale: 'en-GB', texts: en },
  de: { name: 'Deutsch', direction: 'ltr', locale: 'de-DE', texts: de },
  es: { name: 'Español', direction: 'ltr', locale: 'es-ES', texts: es },
  fr: { name: 'Français', direction: 'ltr', locale: 'fr-FR', texts: fr },
  it: { name: 'Italiano', direction: 'ltr', locale: 'it-IT', texts: it },
  nl: { name: 'Nederlands', direction: 'ltr', locale: 'nl-NL', texts: nl },
  pl: { name: 'Polski', direction: 'ltr', locale: 'pl-PL', texts: pl },
  tr: { name: 'Türkçe', direction: 'ltr', locale: 'tr-TR', texts: tr },
  ru: { name: 'Русский', direction: 'ltr', locale: 'ru-RU', texts: ru },
  uk: { name: 'Українська', direction: 'ltr', locale: 'uk-UA', texts: uk },
  fa: { name: 'فارسی', direction: 'rtl', locale: 'fa-u-ca-gregory-nu-latn', texts: fa },
} as const satisfies Record<string, LanguageEntry>;

export type Language = keyof typeof LANGUAGES;
export const LANGUAGE_IDS = Object.keys(LANGUAGES) as Language[];
const DEFAULT_LANGUAGE: Language = 'ar';

/** 14:15 in every language. */
export const formatTime = (minute: number): string =>
  `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`;

function createLocale(language: Language) {
  const { locale, direction, texts } = LANGUAGES[language];
  // A DateId is a calendar day without a time zone, so it is always read as UTC.
  const date = (options: Intl.DateTimeFormatOptions) => {
    const format = new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' });
    return (day: DateId): string => format.format(new Date(`${day}T00:00:00Z`));
  };
  const number = (options: Intl.NumberFormatOptions = {}) => {
    const format = new Intl.NumberFormat(locale, options);
    return (value: number): string => format.format(value);
  };
  const euros = number({ style: 'currency', currency: 'EUR', currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0 });
  return {
    texts,
    direction,
    weekday: date({ weekday: 'short' }),
    dayOfMonth: date({ day: 'numeric' }),
    longDate: date({ weekday: 'long', day: 'numeric', month: 'long' }),
    number: number(),
    minutes: number({ style: 'unit', unit: 'minute', unitDisplay: 'short' }),
    price: (cents: number): string => euros(cents / 100),
  };
}

export type Locale = ReturnType<typeof createLocale>;

const LocaleContext = createContext<Locale>(createLocale(DEFAULT_LANGUAGE));
export const useLocale = (): Locale => useContext(LocaleContext);

export function LocaleProvider({ language, children }: { readonly language: Language; readonly children: ReactNode }) {
  const locale = useMemo(() => createLocale(language), [language]);
  return createElement(LocaleContext, { value: locale }, children);
}

/** The language lives in the address, so a shared link opens in the language it was sent in. */
export function useLanguage(): readonly [Language, (language: Language) => void] {
  const [language, setLanguage] = useState<Language>(() => {
    const wanted = new URLSearchParams(location.search).get('lang');
    return LANGUAGE_IDS.find((id) => id === wanted) ?? DEFAULT_LANGUAGE;
  });
  useEffect(() => {
    const { direction, texts } = LANGUAGES[language];
    document.documentElement.lang = language;
    document.documentElement.dir = direction;
    document.title = `${texts.brand} | ${texts.intro}`;
    const address = new URL(location.href);
    address.searchParams.set('lang', language);
    history.replaceState(null, '', address);
  }, [language]);
  return [language, setLanguage];
}
