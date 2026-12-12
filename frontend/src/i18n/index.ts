import { useMemo } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocales } from 'expo-localization';
import { create } from 'zustand';
import type { Currency, StyleProfile } from '../../../supabase/functions/_shared/types.ts';
import { formatMoney as formatMoneyEn } from '../../../supabase/functions/_shared/pricing.ts';
import { en, type Key } from './en';
import { fr } from './fr';

export type { Key } from './en';
export type Language = 'en' | 'fr';
export type LanguagePreference = 'system' | Language;

const STORAGE_KEY = 'st:language';

/** French typography: no-break space before : ; ? ! and ’ inside words. Printed preset text is left alone. */
function frenchTypography(key: string, value: string): string {
  if (key.startsWith('preset.') && key.endsWith('.text')) return value;
  return value
    .replace(/(\p{L})'(\p{L})/gu, '$1\u2019$2')
    .replace(/ ([:;?!»])/g, '\u00A0$1')
    .replace(/« /g, '«\u00A0');
}

const DICTIONARIES: Record<Language, Record<string, string>> = {
  en,
  fr: Object.fromEntries(Object.entries(fr).map(([key, value]) => [key, frenchTypography(key, value)])),
};

/** Language the device asks for: French for fr-*, English for everything else. */
export function languageFromLocale(): Language {
  try {
    const locale = getLocales()[0];
    const code = (locale?.languageCode ?? locale?.languageTag ?? '').toLowerCase();
    return code === 'fr' || code.startsWith('fr-') ? 'fr' : 'en';
  } catch {
    return 'en';
  }
}

type LanguageState = {
  /** The saved choice. "system" follows the device locale. */
  preference: LanguagePreference;
  hydrated: boolean;
  hydrate: () => Promise<void>;
  choose: (preference: LanguagePreference) => Promise<void>;
};

export const useLanguageStore = create<LanguageState>((set) => ({
  preference: 'system',
  hydrated: false,
  hydrate: async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      set({ preference: raw === 'en' || raw === 'fr' ? raw : 'system', hydrated: true });
    } catch {
      set({ hydrated: true });
    }
  },
  choose: async (preference) => {
    set({ preference });
    try {
      if (preference === 'system') await AsyncStorage.removeItem(STORAGE_KEY);
      else await AsyncStorage.setItem(STORAGE_KEY, preference);
    } catch {
      // Keep the in-memory choice if storage fails.
    }
  },
}));

function resolve(preference: LanguagePreference): Language {
  return preference === 'system' ? languageFromLocale() : preference;
}

export function currentLanguage(): Language {
  return resolve(useLanguageStore.getState().preference);
}

export type Params = Record<string, string | number>;

export function translate(language: Language, key: Key, params?: Params): string {
  const template = DICTIONARIES[language][key] ?? en[key] ?? key;
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) => (name in params ? String(params[name]) : match));
}

/** Translate outside React (errors, helpers). Components should use useI18n() so they re-render on a switch. */
export function t(key: Key, params?: Params): string {
  return translate(currentLanguage(), key, params);
}

/** Look up a key built from an id, such as quiz.colour.black. */
export function tDyn(prefix: string, id: string, params?: Params): string {
  const key = `${prefix}.${id}`;
  return key in en ? t(key as Key, params) : id;
}

/** Prices in the shape the language expects: "$34.00" / "€34.00" in English, "34 €" / "40,90 €" in French. */
export function formatMoney(cents: number, currency: Currency, language: Language = currentLanguage()): string {
  if (language === 'fr') {
    const whole = cents % 100 === 0;
    const amount = whole ? String(cents / 100) : (cents / 100).toFixed(2).replace('.', ',');
    return `${amount}\u00A0${currency === 'eur' ? '€' : '$'}`;
  }
  return formatMoneyEn(cents, currency);
}

/** Whole-unit "from" price: "$39" / "€34" in English, "34 €" in French. */
export function formatFromPrice(cents: number, currency: Currency, language: Language = currentLanguage()): string {
  const units = Math.round(cents / 100);
  if (language === 'fr') return `${units}\u00A0${currency === 'eur' ? '€' : '$'}`;
  return currency === 'eur' ? `€${units}` : `$${units}`;
}

export function useLanguage(): Language {
  return useLanguageStore((state) => resolve(state.preference));
}

/** Translator bound to the active language. Re-renders the component when the language changes. */
export function useI18n() {
  const language = useLanguage();
  return useMemo(
    () => ({
      language,
      t: (key: Key, params?: Params) => translate(language, key, params),
      money: (cents: number, currency: Currency) => formatMoney(cents, currency, language),
      fromPrice: (cents: number, currency: Currency) => formatFromPrice(cents, currency, language),
    }),
    [language],
  );
}

const FR_COUNTRIES: Record<string, string> = {
  AT: 'Autriche', BE: 'Belgique', BG: 'Bulgarie', HR: 'Croatie', CY: 'Chypre', CZ: 'Tchéquie',
  DK: 'Danemark', EE: 'Estonie', FI: 'Finlande', FR: 'France', DE: 'Allemagne', GR: 'Grèce',
  HU: 'Hongrie', IE: 'Irlande', IT: 'Italie', LV: 'Lettonie', LT: 'Lituanie', LU: 'Luxembourg',
  MT: 'Malte', NL: 'Pays-Bas', PL: 'Pologne', PT: 'Portugal', RO: 'Roumanie', SK: 'Slovaquie',
  SI: 'Slovénie', ES: 'Espagne', SE: 'Suède', US: 'États-Unis',
};

/** Country name in the active language. englishName is the shared catalog's name. */
export function countryLabel(code: string, englishName: string | null): string {
  if (currentLanguage() === 'fr') return FR_COUNTRIES[code] ?? englishName ?? code;
  return englishName ?? code;
}

/** Style profile text, built from the saved answers so it follows the active language. */
export function profileTitle(profile: StyleProfile): string {
  const key = `quiz.profileTitle.${profile.vibe}.${profile.boldness}`;
  return key in en ? t(key as Key) : profile.title;
}

export function profileSummary(profile: StyleProfile): string {
  if (!profile.colours?.length || !profile.vibe || !profile.occasion || !profile.avoid) return profile.summary;
  const colours = profile.colours.map((id) => tDyn('quiz.colour', id));
  const vibe = tDyn('quiz.vibe', profile.vibe).toLowerCase();
  const occasion = tDyn('quiz.occasion', profile.occasion).toLowerCase();
  const avoid = tDyn('quiz.avoidPhrase', profile.avoid);
  return `${colours.join(', ')} · ${vibe} · ${occasion} · ${avoid}.`;
}
