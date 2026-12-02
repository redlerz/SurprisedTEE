import type { Currency, OrderMode } from './types.ts';

/** Amounts are integer cents. The server recomputes these; the app must not be trusted. */
export const TEE_PRICES: Record<OrderMode, Record<Currency, number>> = {
  surprise: { eur: 3400, usd: 3900 },
  custom: { eur: 3900, usd: 4400 },
};

export const FLAT_SHIPPING: Record<Currency, number> = {
  eur: 690,
  usd: 790,
};

export function formatMoney(cents: number, currency: Currency): string {
  const amount = (cents / 100).toFixed(2);
  return currency === 'eur' ? `€${amount}` : `$${amount}`;
}

export function teePrice(mode: OrderMode, currency: Currency): number {
  return TEE_PRICES[mode][currency];
}
