import type { GarmentColor } from '../../supabase/functions/_shared/types.ts';

export const colors = {
  bg: '#0a0a0a',
  card: '#141414',
  cardAlt: '#1c1c1c',
  line: '#2a2a2a',
  text: '#f5f5f5',
  muted: '#8e8e93',
  pink: '#FF3366',
  pinkSoft: '#FF6B6B',
  teal: '#00D4AA',
  violet: '#7C4DFF',
  danger: '#ff8a80',
};

export const GARMENT_HEX: Record<GarmentColor, string> = {
  white: '#F7F4EF',
  black: '#161616',
  navy: '#1B2A4A',
  sand: '#D9C7A3',
  forest: '#1E3A32',
  pink: '#F2B6C6',
};

export function inkFor(color: GarmentColor): string {
  return color === 'black' || color === 'navy' || color === 'forest' ? '#F7F4EF' : '#161616';
}
