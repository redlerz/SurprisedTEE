import type { CatalogDesign, StyleProfile } from './types.ts';

/**
 * Curated prints. Titles stay on the server. Surprise buyers receive a sealed
 * order, not this list. Replace printFileUrl with a real PNG/SVG before live
 * Gelato orders — see SETUP.md.
 */
export const CODE_CATALOG: CatalogDesign[] = [
  {
    id: 'quiet-horizon',
    title: 'Single horizon line',
    vibes: ['minimal'],
    colours: ['black', 'white', 'sand'],
    boldness: 'subtle',
    occasions: ['any', 'just_because', 'thank_you'],
    avoidTags: [],
    garmentColor: 'sand',
    printFileUrl: null,
  },
  {
    id: 'soft-block',
    title: 'Two soft blocks',
    vibes: ['minimal'],
    colours: ['pink', 'sand', 'white'],
    boldness: 'subtle',
    occasions: ['any', 'just_because'],
    avoidTags: [],
    garmentColor: 'pink',
    printFileUrl: null,
  },
  {
    id: 'retro-sun',
    title: 'Faded sun',
    vibes: ['retro'],
    colours: ['yellow', 'red', 'sand'],
    boldness: 'loud',
    occasions: ['any', 'holiday', 'birthday'],
    avoidTags: [],
    garmentColor: 'sand',
    printFileUrl: null,
  },
  {
    id: 'neon-grid',
    title: 'Neon grid',
    vibes: ['retro'],
    colours: ['pink', 'black'],
    boldness: 'loud',
    occasions: ['any', 'just_because'],
    avoidTags: ['neon'],
    garmentColor: 'black',
    printFileUrl: null,
  },
  {
    id: 'pun-club',
    title: 'Small pun',
    vibes: ['funny'],
    colours: ['black', 'white'],
    boldness: 'balanced',
    occasions: ['any', 'birthday', 'just_because'],
    avoidTags: ['text'],
    garmentColor: 'white',
    printFileUrl: null,
  },
  {
    id: 'birthday-burst',
    title: 'Birthday burst',
    vibes: ['funny'],
    colours: ['red', 'yellow', 'black'],
    boldness: 'loud',
    occasions: ['birthday', 'holiday'],
    avoidTags: ['text'],
    garmentColor: 'black',
    printFileUrl: null,
  },
  {
    id: 'animal-wink',
    title: 'Winking animal',
    vibes: ['funny'],
    colours: ['forest', 'sand'],
    boldness: 'loud',
    occasions: ['any', 'birthday'],
    avoidTags: ['animals'],
    garmentColor: 'forest',
    printFileUrl: null,
  },
  {
    id: 'sport-stripe',
    title: 'Varsity stripe',
    vibes: ['retro', 'minimal'],
    colours: ['navy', 'white', 'red'],
    boldness: 'balanced',
    occasions: ['any'],
    avoidTags: ['sports'],
    garmentColor: 'navy',
    printFileUrl: null,
  },
  {
    id: 'big-type',
    title: 'One huge word',
    vibes: ['typography'],
    colours: ['black', 'white'],
    boldness: 'loud',
    occasions: ['any', 'just_because'],
    avoidTags: ['text'],
    garmentColor: 'black',
    printFileUrl: null,
  },
  {
    id: 'thanks-note',
    title: 'Small thank-you',
    vibes: ['typography', 'minimal'],
    colours: ['white', 'sand', 'black'],
    boldness: 'subtle',
    occasions: ['thank_you', 'just_because'],
    avoidTags: ['text'],
    garmentColor: 'white',
    printFileUrl: null,
  },
  {
    id: 'holiday-star',
    title: 'Holiday star',
    vibes: ['retro'],
    colours: ['red', 'yellow', 'forest'],
    boldness: 'balanced',
    occasions: ['holiday'],
    avoidTags: [],
    garmentColor: 'white',
    printFileUrl: null,
  },
  {
    id: 'navy-line',
    title: 'Navy rule',
    vibes: ['minimal', 'typography'],
    colours: ['navy', 'white'],
    boldness: 'balanced',
    occasions: ['any', 'thank_you'],
    avoidTags: [],
    garmentColor: 'navy',
    printFileUrl: null,
  },
];

export function matchDesign(profile: StyleProfile, catalog: CatalogDesign[] = CODE_CATALOG): CatalogDesign {
  if (catalog.length === 0) {
    throw new Error('The print catalog is empty.');
  }
  let best = catalog[0];
  let bestScore = Number.NEGATIVE_INFINITY;
  for (const design of catalog) {
    let score = 0;
    if (design.vibes.includes(profile.vibe)) score += 5;
    if (design.boldness === profile.boldness) score += 2;
    if (design.occasions.includes(profile.occasion) || design.occasions.includes('any')) score += 3;
    for (const colour of profile.colours) {
      if (design.colours.includes(colour)) score += 2;
    }
    if (profile.avoid !== 'none' && design.avoidTags.includes(profile.avoid)) score -= 8;
    if (score > bestScore || (score === bestScore && design.id < best.id)) {
      best = design;
      bestScore = score;
    }
  }
  return best;
}
