import type { GarmentColor, Size } from '../types.ts';

const SIZE_CODE: Record<Size, string> = {
  XS: 'xs',
  S: 's',
  M: 'm',
  L: 'l',
  XL: 'xl',
  '2XL': '2xl',
  '3XL': '3xl',
};

/**
 * Gelato's documented unisex classic tee UID pattern. Confirm every UID in the
 * Gelato product catalog before taking live orders, or replace the map with
 * the GELATO_PRODUCT_UIDS secret (JSON object keyed "colour|size").
 */
export function defaultGelatoProductUid(color: GarmentColor, size: Size): string {
  return `apparel_product_gca_t-shirt_gsc_crewneck_gcu_unisex_gqa_classic_gsi_${SIZE_CODE[size]}_gco_${color}_gpr_4-4`;
}

export function gelatoProductUid(color: GarmentColor, size: Size, overridesJson?: string | null): string {
  if (overridesJson) {
    try {
      const overrides = JSON.parse(overridesJson) as Record<string, string>;
      const hit = overrides[`${color}|${size}`];
      if (hit) return hit;
    } catch {
      // Fall through to the documented pattern and surface a bad secret in logs at the call site.
    }
  }
  return defaultGelatoProductUid(color, size);
}
