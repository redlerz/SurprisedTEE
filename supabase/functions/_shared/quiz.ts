import type { Boldness, QuizAnswers, StyleProfile, Vibe } from './types.ts';
import { AVOIDS, BOLDNESS, FITS, OCCASIONS, VIBES } from './types.ts';

export const COLOUR_OPTIONS = [
  { id: 'black', label: 'Black' },
  { id: 'white', label: 'White' },
  { id: 'navy', label: 'Navy' },
  { id: 'sand', label: 'Sand' },
  { id: 'forest', label: 'Forest' },
  { id: 'red', label: 'Red' },
  { id: 'pink', label: 'Pink' },
  { id: 'yellow', label: 'Yellow' },
] as const;

export const VIBE_OPTIONS: Array<{ id: Vibe; label: string; hint: string }> = [
  { id: 'minimal', label: 'Minimal', hint: 'Space, lines, very little going on' },
  { id: 'retro', label: 'Retro', hint: 'Vintage colour and old-print energy' },
  { id: 'funny', label: 'Funny', hint: 'A joke you can wear' },
  { id: 'typography', label: 'Typography', hint: 'The words are the design' },
];

export const AVOID_OPTIONS: Array<{ id: (typeof AVOIDS)[number]; label: string }> = [
  { id: 'none', label: 'Nothing in particular' },
  { id: 'text', label: 'Heavy text' },
  { id: 'neon', label: 'Neon' },
  { id: 'animals', label: 'Animals' },
  { id: 'sports', label: 'Sports' },
];

export const OCCASION_OPTIONS: Array<{ id: (typeof OCCASIONS)[number]; label: string }> = [
  { id: 'just_because', label: 'Just because' },
  { id: 'birthday', label: 'Birthday' },
  { id: 'thank_you', label: 'Thank you' },
  { id: 'holiday', label: 'Holiday' },
];

export const BOLDNESS_OPTIONS: Array<{ id: Boldness; label: string }> = [
  { id: 'subtle', label: 'Subtle' },
  { id: 'balanced', label: 'Balanced' },
  { id: 'loud', label: 'Loud' },
];

export const FIT_OPTIONS: Array<{ id: (typeof FITS)[number]; label: string }> = [
  { id: 'relaxed', label: 'Relaxed' },
  { id: 'regular', label: 'Regular' },
  { id: 'fitted', label: 'Fitted' },
];

const TITLES: Record<Vibe, Record<Boldness, string>> = {
  minimal: { subtle: 'Quiet', balanced: 'Clean', loud: 'Bold and simple' },
  retro: { subtle: 'Soft retro', balanced: 'Retro', loud: 'Full retro' },
  funny: { subtle: 'Dry humour', balanced: 'Playful', loud: 'Loud and funny' },
  typography: { subtle: 'Small words', balanced: 'Type-led', loud: 'Big type' },
};

function labelOf(id: string, options: ReadonlyArray<{ id: string; label: string }>): string {
  return options.find((option) => option.id === id)?.label ?? id;
}

export function isQuizAnswers(value: unknown): value is QuizAnswers {
  if (!value || typeof value !== 'object') return false;
  const v = value as QuizAnswers;
  return (
    Array.isArray(v.colours) &&
    v.colours.length > 0 &&
    v.colours.length <= 3 &&
    v.colours.every((c) => COLOUR_OPTIONS.some((option) => option.id === c)) &&
    (VIBES as readonly string[]).includes(v.vibe) &&
    (AVOIDS as readonly string[]).includes(v.avoid) &&
    (OCCASIONS as readonly string[]).includes(v.occasion) &&
    (BOLDNESS as readonly string[]).includes(v.boldness) &&
    (FITS as readonly string[]).includes(v.fit)
  );
}

export function buildStyleProfile(answers: QuizAnswers): StyleProfile {
  const colours = answers.colours.map((id) => labelOf(id, COLOUR_OPTIONS));
  const vibe = labelOf(answers.vibe, VIBE_OPTIONS).toLowerCase();
  const avoid =
    answers.avoid === 'none' ? 'nothing hard to avoid' : `avoiding ${labelOf(answers.avoid, AVOID_OPTIONS).toLowerCase()}`;
  const occasion = labelOf(answers.occasion, OCCASION_OPTIONS).toLowerCase();
  return {
    ...answers,
    title: TITLES[answers.vibe][answers.boldness],
    summary: `${colours.join(', ')} · ${vibe} · ${occasion} · ${avoid}.`,
  };
}
