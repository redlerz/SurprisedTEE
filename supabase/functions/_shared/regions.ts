import type { Currency, ShipRegion } from './types.ts';

/** EU member states. The UK is not included; v1 ships to the EU and the US. */
export const EU_COUNTRIES: ReadonlyArray<readonly [string, string]> = [
  ['AT', 'Austria'],
  ['BE', 'Belgium'],
  ['BG', 'Bulgaria'],
  ['HR', 'Croatia'],
  ['CY', 'Cyprus'],
  ['CZ', 'Czechia'],
  ['DK', 'Denmark'],
  ['EE', 'Estonia'],
  ['FI', 'Finland'],
  ['FR', 'France'],
  ['DE', 'Germany'],
  ['GR', 'Greece'],
  ['HU', 'Hungary'],
  ['IE', 'Ireland'],
  ['IT', 'Italy'],
  ['LV', 'Latvia'],
  ['LT', 'Lithuania'],
  ['LU', 'Luxembourg'],
  ['MT', 'Malta'],
  ['NL', 'Netherlands'],
  ['PL', 'Poland'],
  ['PT', 'Portugal'],
  ['RO', 'Romania'],
  ['SK', 'Slovakia'],
  ['SI', 'Slovenia'],
  ['ES', 'Spain'],
  ['SE', 'Sweden'],
];

export const US_COUNTRY: readonly [string, string] = ['US', 'United States'];

const EU_CODES = new Set(EU_COUNTRIES.map(([code]) => code));

export function countryName(code: string): string | null {
  if (code === 'US') return 'United States';
  return EU_COUNTRIES.find(([c]) => c === code)?.[1] ?? null;
}

export function shopForCountry(countryCode: string): { region: ShipRegion; currency: Currency } | null {
  const code = countryCode.trim().toUpperCase();
  if (code === 'US') return { region: 'US', currency: 'usd' };
  if (EU_CODES.has(code)) return { region: 'EU', currency: 'eur' };
  return null;
}

export function currencyForRegion(region: string | null | undefined): Currency {
  return region === 'EU' ? 'eur' : 'usd';
}
