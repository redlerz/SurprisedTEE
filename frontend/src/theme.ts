import type { TextStyle, ViewStyle } from 'react-native';
import type { GarmentColor } from '../../supabase/functions/_shared/types.ts';

/**
 * "Pop Sticker" theme: sunny yellow halftone background, thick ink outlines,
 * hard offset shadows (no blur), hot pink + cobalt accents, mint/lilac cards.
 */
export const palette = {
  sun: '#FFD93B',
  sunSoft: '#FFE989',
  ink: '#141414',
  pink: '#FF4F9A',
  cobalt: '#3B4BFF',
  mint: '#35E0B0',
  lilac: '#C9B8FF',
  white: '#FFFFFF',
  cream: '#FFF7D6',
  red: '#C8102E',
};

export const colors = {
  bg: palette.sun,
  card: palette.white,
  cardAlt: palette.cream,
  line: palette.ink,
  text: palette.ink,
  /** Secondary text. 7:1+ on yellow and white. */
  muted: '#4A4433',
  pink: palette.pink,
  cobalt: palette.cobalt,
  mint: palette.mint,
  lilac: palette.lilac,
  /** Links and text accents. Cobalt reads on yellow and white; pink does not. */
  link: '#2B39E0',
  /** Prices: ink, set in the display font. */
  price: palette.ink,
  /** Kept for older call sites. */
  teal: palette.ink,
  violet: palette.lilac,
  danger: palette.red,
  dot: 'rgba(20,20,20,0.13)',
};

export const fonts = {
  display: 'LilitaOne_400Regular',
  body: 'SpaceGrotesk_500Medium',
  bodyRegular: 'SpaceGrotesk_400Regular',
  bodySemi: 'SpaceGrotesk_600SemiBold',
  bodyBold: 'SpaceGrotesk_700Bold',
};

export const outline = { thin: 2, base: 3, thick: 4 };
export const radii = { sm: 12, md: 18, lg: 24, pill: 999 };

/** Hard offset "sticker" shadow: a solid ink block, no blur (boxShadow works on Android, iOS and web with the new architecture). */
export function hardShadow(offset = 5): ViewStyle {
  return offset > 0 ? { boxShadow: `${offset}px ${offset}px 0px ${palette.ink}` } : {};
}

/** Outlined sticker surface: border plus an offset ink shadow. */
export function sticker(bg: string = colors.card, offset = 5, border: number = outline.base): ViewStyle {
  return {
    backgroundColor: bg,
    borderWidth: border,
    borderColor: palette.ink,
    borderRadius: radii.lg,
    ...hardShadow(offset),
  };
}

export const type = {
  display: { fontFamily: fonts.display, color: colors.text } as TextStyle,
  body: { fontFamily: fonts.body, color: colors.text } as TextStyle,
  bold: { fontFamily: fonts.bodyBold, color: colors.text } as TextStyle,
  kicker: {
    fontFamily: fonts.bodyBold,
    fontSize: 11,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    color: palette.sun,
    backgroundColor: palette.ink,
    alignSelf: 'flex-start',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radii.pill,
    overflow: 'hidden',
  } as TextStyle,
};

export const GARMENT_HEX: Record<GarmentColor, string> = {
  white: '#F7F4EF',
  black: '#1E1E1E',
  navy: '#1B2A4A',
  sand: '#D9C7A3',
  forest: '#1E3A32',
  pink: '#F2B6C6',
};

export function inkFor(color: GarmentColor): string {
  return color === 'black' || color === 'navy' || color === 'forest' ? '#F7F4EF' : '#161616';
}
