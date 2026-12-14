import type { Boldness, QuizAnswers, Vibe } from '../../../supabase/functions/_shared/types.ts';

/** The 8 style archetypes shown on the quiz result card. Pure data and functions, no React Native. */
export const ARCHETYPES = [
  'quiet_legend',
  'chaotic_minimalist',
  'vintage_soul',
  'disco_menace',
  'dry_wit',
  'class_clown',
  'word_nerd',
  'billboard_brain',
] as const;
export type Archetype = (typeof ARCHETYPES)[number];

export const ARCHETYPE_EMOJI: Record<Archetype, string> = {
  quiet_legend: '🤫',
  chaotic_minimalist: '🌀',
  vintage_soul: '📼',
  disco_menace: '🪩',
  dry_wit: '🙃',
  class_clown: '🤡',
  word_nerd: '🔤',
  billboard_brain: '📢',
};

/** vibe x boldness: every one of the 12 cells maps to one archetype. */
export const ARCHETYPE_GRID: Record<Vibe, Record<Boldness, Archetype>> = {
  minimal: { subtle: 'quiet_legend', balanced: 'chaotic_minimalist', loud: 'chaotic_minimalist' },
  retro: { subtle: 'vintage_soul', balanced: 'vintage_soul', loud: 'disco_menace' },
  funny: { subtle: 'dry_wit', balanced: 'class_clown', loud: 'class_clown' },
  typography: { subtle: 'word_nerd', balanced: 'word_nerd', loud: 'billboard_brain' },
};

/** Colours that count as "monochrome" for the override (the quiz has no grey option). */
export const MONO_COLOURS: readonly string[] = ['black', 'white'];

/** Only black/white picked + loud = Chaotic Minimalist, whatever the vibe. */
export function isMonoLoud(answers: Pick<QuizAnswers, 'colours' | 'boldness'>): boolean {
  const colours = answers.colours ?? [];
  return answers.boldness === 'loud' && colours.length > 0 && colours.every((id) => MONO_COLOURS.includes(id));
}

export function archetypeFor(answers: Pick<QuizAnswers, 'vibe' | 'boldness' | 'colours'>): Archetype {
  if (isMonoLoud(answers)) return 'chaotic_minimalist';
  return ARCHETYPE_GRID[answers.vibe]?.[answers.boldness] ?? 'chaotic_minimalist';
}

export type TraitChip =
  | { kind: 'colours'; ids: string[] }
  | { kind: 'vibe'; id: Vibe }
  | { kind: 'boldness'; id: Boldness }
  | { kind: 'occasion'; id: QuizAnswers['occasion'] };

/** The 3 chips: first one or two colours, vibe, then boldness (or occasion when boldness is "balanced"). */
export function traitChips(answers: Pick<QuizAnswers, 'colours' | 'vibe' | 'boldness' | 'occasion'>): TraitChip[] {
  return [
    { kind: 'colours', ids: (answers.colours ?? []).slice(0, 2) },
    { kind: 'vibe', id: answers.vibe },
    answers.boldness === 'balanced' ? { kind: 'occasion', id: answers.occasion } : { kind: 'boldness', id: answers.boldness },
  ];
}
