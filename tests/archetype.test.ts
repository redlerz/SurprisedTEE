import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ARCHETYPES, archetypeFor, traitChips } from '../frontend/src/lib/archetype.ts';
import { reactionFor } from '../frontend/src/lib/reactions.ts';
import { en } from '../frontend/src/i18n/en.ts';

const EXPECTED = {
  minimal: { subtle: 'quiet_legend', balanced: 'chaotic_minimalist', loud: 'chaotic_minimalist' },
  retro: { subtle: 'vintage_soul', balanced: 'vintage_soul', loud: 'disco_menace' },
  funny: { subtle: 'dry_wit', balanced: 'class_clown', loud: 'class_clown' },
  typography: { subtle: 'word_nerd', balanced: 'word_nerd', loud: 'billboard_brain' },
} as const;

describe('archetypeFor', () => {
  it('maps all 12 vibe x boldness cells (colourful picks, no override)', () => {
    let n = 0;
    for (const vibe of Object.keys(EXPECTED) as Array<keyof typeof EXPECTED>) {
      for (const boldness of ['subtle', 'balanced', 'loud'] as const) {
        assert.equal(archetypeFor({ vibe, boldness, colours: ['pink', 'black'] }), EXPECTED[vibe][boldness], vibe + '/' + boldness);
        n += 1;
      }
    }
    assert.equal(n, 12);
  });

  it('reaches all 8 archetypes', () => {
    const seen = new Set(Object.values(EXPECTED).flatMap((row) => Object.values(row)));
    assert.deepEqual([...seen].sort(), [...ARCHETYPES].sort());
  });

  it('override: only black/white + loud is Chaotic Minimalist for every vibe', () => {
    for (const vibe of ['minimal', 'retro', 'funny', 'typography'] as const) {
      for (const colours of [['black'], ['white'], ['black', 'white']]) {
        assert.equal(archetypeFor({ vibe, boldness: 'loud', colours }), 'chaotic_minimalist', vibe + ' ' + colours.join('+'));
      }
    }
  });

  it('override needs loud and only mono colours', () => {
    assert.equal(archetypeFor({ vibe: 'retro', boldness: 'balanced', colours: ['black'] }), 'vintage_soul');
    assert.equal(archetypeFor({ vibe: 'funny', boldness: 'subtle', colours: ['white', 'black'] }), 'dry_wit');
    assert.equal(archetypeFor({ vibe: 'retro', boldness: 'loud', colours: ['black', 'red'] }), 'disco_menace');
    assert.equal(archetypeFor({ vibe: 'typography', boldness: 'loud', colours: ['navy'] }), 'billboard_brain');
  });

  it('every archetype has an English name and line', () => {
    for (const id of ARCHETYPES) {
      assert.ok((en as Record<string, string>)['archetype.' + id + '.name'], id);
      assert.ok((en as Record<string, string>)['archetype.' + id + '.line'], id);
    }
  });
});

describe('traitChips', () => {
  it('colours (max 2), vibe, boldness', () => {
    assert.deepEqual(traitChips({ colours: ['pink', 'black', 'sand'], vibe: 'minimal', boldness: 'loud', occasion: 'birthday' }), [
      { kind: 'colours', ids: ['pink', 'black'] },
      { kind: 'vibe', id: 'minimal' },
      { kind: 'boldness', id: 'loud' },
    ]);
  });
  it('balanced boldness shows the occasion instead', () => {
    assert.deepEqual(traitChips({ colours: ['red'], vibe: 'retro', boldness: 'balanced', occasion: 'birthday' })[2], { kind: 'occasion', id: 'birthday' });
  });
});

describe('reactionFor', () => {
  it('keys exist for every reaction', () => {
    const lines = [
      reactionFor('colours', 'black', ['black']),
      reactionFor('colours', 'pink', ['pink']),
      reactionFor('colours', 'sand', ['black', 'pink', 'sand']),
      reactionFor('vibe', 'retro'),
      reactionFor('avoid', 'neon'),
      reactionFor('occasion', 'birthday'),
      reactionFor('boldness', 'loud'),
      reactionFor('fit', 'relaxed'),
    ];
    for (const line of lines) {
      assert.ok(line);
      assert.ok((en as Record<string, string>)['toast.' + line], line);
    }
    assert.equal(reactionFor('boldness', 'loud'), 'boldness.loud');
  });
  it('no toast for deselect or quiet answers', () => {
    assert.equal(reactionFor('colours', 'black', []), null);
    assert.equal(reactionFor('colours', 'sand', ['sand']), null);
    assert.equal(reactionFor('boldness', 'balanced'), null);
    assert.equal(reactionFor('fit', 'regular'), null);
    assert.equal(reactionFor('avoid', 'animals'), null);
  });
});
