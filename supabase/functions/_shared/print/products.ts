import type { GarmentColor, Size } from '../types.ts';

/**
 * Next Level 3600 unisex crewneck (Gelato "classic" quality, 100% cotton, front print only,
 * DTG "4-0"). Verified against the Gelato product catalog on 2026-12-03: every colour below
 * exists in S to 3XL. Gelato has no XS in any classic unisex crewneck, so XS is not sold.
 * Fulfilment country is chosen by Gelato from the ship-to address (EU and US both work).
 */
const GELATO_COLOUR: Record<GarmentColor, string> = {
  white: 'white',
  black: 'black',
  navy: 'midnight-navy',
  sand: 'sand',
  forest: 'forest-green',
  pink: 'light-pink',
};

const SIZE_CODE: Record<Size, string> = {
  S: 's',
  M: 'm',
  L: 'l',
  XL: 'xl',
  '2XL': '2xl',
  '3XL': '3xl',
};

export function defaultGelatoProductUid(color: GarmentColor, size: Size): string {
  return `apparel_product_gca_t-shirt_gsc_crewneck_gcu_unisex_gqa_classic_gsi_${SIZE_CODE[size]}_gco_${GELATO_COLOUR[color]}_gpr_4-0_next-level_3600`;
}

/** Optional GELATO_PRODUCT_UIDS secret (JSON keyed "colour|size") overrides the default. */
export function gelatoProductUid(color: GarmentColor, size: Size, overridesJson?: string | null): string {
  if (overridesJson) {
    try {
      const overrides = JSON.parse(overridesJson) as Record<string, string>;
      const hit = overrides[`${color}|${size}`];
      if (hit) return hit;
    } catch {
      // Fall through to the verified default.
    }
  }
  return defaultGelatoProductUid(color, size);
}
