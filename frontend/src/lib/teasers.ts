/** Teaser print ideas for the shake hint. Generic jokes, never tied to the print we pick. */
export const TEASER_EMOJI = ['🦝', '😼', '🤖', '🌵', '🪩', '🦥', '🐉', '🍕'] as const;
export const TEASER_COUNT = TEASER_EMOJI.length;

/** A random idea index, never the same as the previous one. */
export function nextTeaser(previous: number | null, random: () => number = Math.random): number {
  if (TEASER_COUNT < 2) return 0;
  let index = Math.floor(random() * TEASER_COUNT) % TEASER_COUNT;
  if (index === previous) index = (index + 1) % TEASER_COUNT;
  return index;
}

/** i18n key of an idea (home.shake.idea1..8). */
export function teaserKey(index: number): `home.shake.idea${1 | 2 | 3 | 4 | 5 | 6 | 7 | 8}` {
  return `home.shake.idea${(index % TEASER_COUNT) + 1}` as `home.shake.idea${1 | 2 | 3 | 4 | 5 | 6 | 7 | 8}`;
}
