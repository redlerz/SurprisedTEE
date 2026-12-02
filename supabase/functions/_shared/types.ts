export const SIZES = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL'] as const;
export type Size = (typeof SIZES)[number];

export const VIBES = ['minimal', 'retro', 'funny', 'typography'] as const;
export type Vibe = (typeof VIBES)[number];

export const BOLDNESS = ['subtle', 'balanced', 'loud'] as const;
export type Boldness = (typeof BOLDNESS)[number];

export const FITS = ['relaxed', 'regular', 'fitted'] as const;
export type Fit = (typeof FITS)[number];

export const AVOIDS = ['none', 'text', 'neon', 'animals', 'sports'] as const;
export type Avoid = (typeof AVOIDS)[number];

export const OCCASIONS = ['just_because', 'birthday', 'thank_you', 'holiday'] as const;
export type Occasion = (typeof OCCASIONS)[number];

export const GARMENT_COLORS = ['white', 'black', 'navy', 'sand', 'forest', 'pink'] as const;
export type GarmentColor = (typeof GARMENT_COLORS)[number];

export const ORDER_STATUSES = [
  'pending_payment',
  'paid',
  'submitted_to_print',
  'in_production',
  'shipped',
  'delivered',
  'cancelled',
  'failed',
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export type Currency = 'eur' | 'usd';
export type ShipRegion = 'EU' | 'US';
export type OrderMode = 'surprise' | 'custom';
export type ForWhom = 'self' | 'gift';

export type QuizAnswers = {
  colours: string[];
  vibe: Vibe;
  avoid: Avoid;
  occasion: Occasion;
  boldness: Boldness;
  fit: Fit;
};

export type StyleProfile = QuizAnswers & {
  title: string;
  summary: string;
};

export type CatalogDesign = {
  id: string;
  title: string;
  vibes: Vibe[];
  colours: string[];
  boldness: Boldness;
  occasions: Array<Occasion | 'any'>;
  avoidTags: Array<Exclude<Avoid, 'none'>>;
  garmentColor: GarmentColor;
  printFileUrl: string | null;
};
