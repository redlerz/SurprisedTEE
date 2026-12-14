/** Where a launch goes first. Pure, so it can be tested without React Native. */
export type StartRoute = '/welcome' | '/(tabs)';

/**
 * The intro shows once, before anything else. Anyone who has already finished or skipped the
 * quiz is an existing user and goes straight home. The quiz is no longer forced: it starts
 * from the Complete Surprise card.
 */
export function startRoute({ welcomeSeen, quizSeen }: { welcomeSeen: boolean; quizSeen: boolean }): StartRoute {
  if (welcomeSeen || quizSeen) return '/(tabs)';
  return '/welcome';
}

export const WELCOME_STEPS = 3;
