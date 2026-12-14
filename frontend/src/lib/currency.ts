import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocales } from 'expo-localization';
import { create } from 'zustand';
import type { Currency } from '../../../supabase/functions/_shared/types.ts';
import { shopForCountry } from '../../../supabase/functions/_shared/regions.ts';

const KEY = 'st:currency';

/**
 * Currency the device's locale suggests: euros when the region is an EU country
 * or the locale already uses EUR, dollars otherwise.
 */
export function currencyFromLocale(): Currency {
  try {
    const locale = getLocales()[0];
    if (locale?.currencyCode?.toUpperCase() === 'EUR') return 'eur';
    const shop = locale?.regionCode ? shopForCountry(locale.regionCode) : null;
    return shop?.currency ?? 'usd';
  } catch {
    return 'usd';
  }
}

type CurrencyState = {
  /** The user's saved choice, or null to follow the device locale. */
  chosen: Currency | null;
  hydrated: boolean;
  hydrate: () => Promise<void>;
  choose: (currency: Currency) => Promise<void>;
};

export const useCurrencyStore = create<CurrencyState>((set) => ({
  chosen: null,
  hydrated: false,
  hydrate: async () => {
    try {
      const raw = await AsyncStorage.getItem(KEY);
      set({ chosen: raw === 'eur' || raw === 'usd' ? raw : null, hydrated: true });
    } catch {
      set({ hydrated: true });
    }
  },
  choose: async (currency) => {
    set({ chosen: currency });
    try {
      await AsyncStorage.setItem(KEY, currency);
    } catch {
      // Keep the in-memory choice if storage fails.
    }
  },
}));

/**
 * Currency for showing "from" prices before a ship-to country is known.
 * Checkout still charges in the ship-to country's currency (the server recomputes it).
 */
export function useDisplayCurrency(): Currency {
  const chosen = useCurrencyStore((state) => state.chosen);
  return chosen ?? currencyFromLocale();
}
