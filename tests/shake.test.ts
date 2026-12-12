import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createShakeDetector, STANDARD_GRAVITY as G } from '../frontend/src/lib/shake.ts';
import { TEASER_COUNT, nextTeaser, teaserKey } from '../frontend/src/lib/teasers.ts';
import { en } from '../frontend/src/i18n/en.ts';

describe('shake detector', () => {
  it('ignores a phone at rest and walking-size bumps', () => {
    const d = createShakeDetector();
    for (let t = 0; t < 3000; t += 50) assert.equal(d.push(0, 0, G * (t % 500 === 0 ? 1.6 : 1), t), false);
  });

  it('fires on three strong jolts within the window', () => {
    const d = createShakeDetector();
    assert.equal(d.push(2.5 * G, 0, 0, 0), false);
    assert.equal(d.push(-2.5 * G, 0, 0, 150), false);
    assert.equal(d.push(2.5 * G, 0, 0, 300), true);
  });

  it('counts one long jolt once (samples closer than the gap)', () => {
    const d = createShakeDetector();
    assert.equal(d.push(3 * G, 0, 0, 0), false);
    assert.equal(d.push(3 * G, 0, 0, 40), false);
    assert.equal(d.push(3 * G, 0, 0, 80), false);
  });

  it('needs the jolts inside the window', () => {
    const d = createShakeDetector();
    d.push(3 * G, 0, 0, 0);
    d.push(3 * G, 0, 0, 500);
    assert.equal(d.push(3 * G, 0, 0, 1000), false);
  });

  it('waits for the cooldown before firing again', () => {
    const d = createShakeDetector();
    [0, 150, 300].forEach((t) => d.push(3 * G, 0, 0, t));
    assert.equal([450, 600, 750].map((t) => d.push(3 * G, 0, 0, t)).includes(true), false);
    assert.equal([2400, 2550, 2700].map((t) => d.push(3 * G, 0, 0, t)).at(-1), true);
  });
});

describe('teaser ideas', () => {
  it('never repeats the previous idea and stays in range', () => {
    for (let prev = 0; prev < TEASER_COUNT; prev += 1) {
      for (const r of [0, 0.2, 0.5, 0.99]) {
        const next = nextTeaser(prev, () => r);
        assert.notEqual(next, prev);
        assert.ok(next >= 0 && next < TEASER_COUNT);
      }
    }
  });

  it('every idea has an English string', () => {
    for (let i = 0; i < TEASER_COUNT; i += 1) assert.ok(en[teaserKey(i)], teaserKey(i));
  });
});
