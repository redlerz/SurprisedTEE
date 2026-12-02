import type { Fit, Size } from './types.ts';

export type SizeHelpInput = {
  heightCm: number;
  weightKg: number;
  fit: Fit;
};

/**
 * A unisex-tee guide, not a fit guarantee. Chest is estimated from height and
 * weight, then nudged by the preferred fit.
 */
export function recommendSize(input: SizeHelpInput): { size: Size; note: string } {
  const height = input.heightCm;
  const weight = input.weightKg;
  if (!Number.isFinite(height) || !Number.isFinite(weight) || height < 120 || height > 220 || weight < 35 || weight > 200) {
    throw new Error('Enter a height between 120 and 220 cm and a weight between 35 and 200 kg.');
  }

  let index = 2; // M
  if (height < 160 || weight < 55) index = 1;
  else if (height < 170 || weight < 68) index = 2;
  else if (height < 180 || weight < 82) index = 3;
  else if (height < 190 || weight < 98) index = 4;
  else index = 5;
  if (weight >= 110) index = Math.max(index, 5);
  if (weight >= 130) index = 6;

  if (input.fit === 'fitted') index -= 1;
  if (input.fit === 'relaxed') index += 1;
  index = Math.min(6, Math.max(0, index));

  const sizes: Size[] = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL'];
  const size = sizes[index];
  return {
    size,
    note: `From ${Math.round(height)} cm and ${Math.round(weight)} kg, ${input.fit} fit. This is a guide — the tee is a standard unisex cut.`,
  };
}

export function cmFromFeet(feet: number, inches: number): number {
  return (feet * 12 + inches) * 2.54;
}

export function kgFromPounds(pounds: number): number {
  return pounds * 0.45359237;
}
