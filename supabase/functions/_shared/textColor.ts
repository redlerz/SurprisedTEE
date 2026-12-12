import type { GarmentColor } from './types.ts';

/**
 * Text colours for custom-words tees. Shared by the app (preview and print SVG) and the
 * order function (validation). Print-safe solid colours; none changes the Gelato product or the price.
 */
export const TEXT_COLORS = ['black', 'white', 'red', 'navy', 'gold', 'pink'] as const;
export type TextColor = (typeof TEXT_COLORS)[number];
/** 'auto' is the original behaviour: black or white, whichever reads on the tee. */
export type TextColorChoice = 'auto' | TextColor;

export const TEXT_HEX: Record<TextColor, string> = {
  black: '#161616',
  white: '#F7F4EF',
  red: '#C8102E',
  navy: '#1B2A4A',
  gold: '#D4A017',
  pink: '#FF4F9A',
};

/** Tee colours as drawn in the app (same values as GARMENT_HEX in the app theme). */
export const GARMENT_SWATCH_HEX: Record<GarmentColor, string> = {
  white: '#F7F4EF',
  black: '#1E1E1E',
  navy: '#1B2A4A',
  sand: '#D9C7A3',
  forest: '#1E3A32',
  pink: '#F2B6C6',
};

/**
 * Minimum contrast ratio (WCAG formula) for big printed words. Lower than the 3:1 screen rule
 * because the words are large, but it blocks the unreadable pairs (navy on black, pink on pink,
 * gold on sand, red on forest).
 */
export const MIN_TEXT_CONTRAST = 2.1;

/** Today's behaviour, unchanged: white ink on dark tees, near-black on light ones. */
export function autoTextColor(garment: GarmentColor): TextColor {
  return garment === 'black' || garment === 'navy' || garment === 'forest' ? 'white' : 'black';
}

function luminance(hex: string): number {
  const channel = (i: number) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

export function contrastRatio(a: string, b: string): number {
  const x = luminance(a);
  const y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

export function isReadable(garment: GarmentColor, color: TextColor): boolean {
  return contrastRatio(GARMENT_SWATCH_HEX[garment], TEXT_HEX[color]) >= MIN_TEXT_CONTRAST;
}

export type ResolvedTextColor = {
  /** Colour actually printed. */
  color: TextColor;
  hex: string;
  /** True when the print uses the automatic colour (chosen Auto, or fell back to it). */
  auto: boolean;
  /** True when a chosen colour was unreadable on this tee and Auto was used instead. */
  fellBack: boolean;
};

/** What gets printed for a choice on a tee. An unreadable choice falls back to Auto, which always reads. */
export function resolveTextColor(garment: GarmentColor, choice: TextColorChoice | null | undefined): ResolvedTextColor {
  if (choice && choice !== 'auto' && (TEXT_COLORS as readonly string[]).includes(choice) && isReadable(garment, choice)) {
    return { color: choice, hex: TEXT_HEX[choice], auto: false, fellBack: false };
  }
  const color = autoTextColor(garment);
  const fellBack = Boolean(choice && choice !== 'auto');
  return { color, hex: TEXT_HEX[color], auto: true, fellBack };
}

/** Order payload field: a known colour or null (null = Auto, which is also what older apps send). */
export function parseTextColor(value: unknown): TextColor | null {
  return typeof value === 'string' && (TEXT_COLORS as readonly string[]).includes(value) ? (value as TextColor) : null;
}

/** Value to store on the order: null for Auto, so old and new Auto orders look the same. */
export function storedTextColor(garment: GarmentColor, choice: TextColorChoice | null | undefined): TextColor | null {
  const resolved = resolveTextColor(garment, choice);
  return resolved.auto ? null : resolved.color;
}
