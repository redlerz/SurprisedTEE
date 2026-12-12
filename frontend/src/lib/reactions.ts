/** Quiz reaction toasts: one short line per answer, or none. Returns an i18n key suffix under "toast.". */
export type ReactionStep = 'colours' | 'vibe' | 'avoid' | 'occasion' | 'boldness' | 'fit';

export const REACTIONS: Partial<Record<ReactionStep, Record<string, string>>> = {
  vibe: { minimal: 'vibe.minimal', retro: 'vibe.retro', funny: 'vibe.funny', typography: 'vibe.typography' },
  avoid: { neon: 'avoid.neon', none: 'avoid.none' },
  occasion: { birthday: 'occasion.birthday', just_because: 'occasion.just_because' },
  boldness: { subtle: 'boldness.subtle', loud: 'boldness.loud' },
  fit: { relaxed: 'fit.relaxed', fitted: 'fit.fitted' },
};

/**
 * Line for an answer. For colours, pass the list after the tap; only a new pick reacts.
 * A few answers get no toast on purpose so it never feels spammy.
 */
export function reactionFor(step: ReactionStep, answer: string, coloursAfter?: readonly string[]): string | null {
  if (step === 'colours') {
    if (!coloursAfter?.includes(answer)) return null;
    if (coloursAfter.length === 3) return 'colours.three';
    if (answer === 'black') return 'colours.black';
    if (answer === 'pink' || answer === 'red') return 'colours.spicy';
    return null;
  }
  return REACTIONS[step]?.[answer] ?? null;
}
