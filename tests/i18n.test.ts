import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { en } from '../frontend/src/i18n/en.ts';
import { fr } from '../frontend/src/i18n/fr.ts';

const params = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();

describe('app translations', () => {
  it('French has exactly the English keys', () => {
    assert.deepEqual(Object.keys(fr).sort(), Object.keys(en).sort());
  });

  it('French keeps the same {placeholders} as English', () => {
    for (const key of Object.keys(en) as Array<keyof typeof en>) {
      assert.deepEqual(params(fr[key]), params(en[key]), key);
    }
  });

  it('French fills every key that English fills, and uses the agreed mode names', () => {
    for (const key of Object.keys(en) as Array<keyof typeof en>) {
      if (en[key] !== '') assert.notEqual(fr[key], '', key);
    }
    assert.equal(fr['home.surprise.kicker'], 'Surprise totale');
    assert.equal(fr['home.custom.kicker'], 'Personnalisé');
  });
});
