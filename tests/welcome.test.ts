import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { startRoute, WELCOME_STEPS } from '../frontend/src/lib/welcomeRoute.ts';

describe('welcome routing', () => {
  it('shows the intro to a brand-new user', () => {
    assert.equal(startRoute({ welcomeSeen: false, quizSeen: false }), '/welcome');
  });

  it('goes home once the intro has been seen', () => {
    assert.equal(startRoute({ welcomeSeen: true, quizSeen: false }), '/(tabs)');
  });

  it('skips the intro for existing users who already did or skipped the quiz', () => {
    assert.equal(startRoute({ welcomeSeen: false, quizSeen: true }), '/(tabs)');
    assert.equal(startRoute({ welcomeSeen: true, quizSeen: true }), '/(tabs)');
  });

  it('never routes to the quiz any more', () => {
    for (const welcomeSeen of [true, false]) {
      for (const quizSeen of [true, false]) {
        assert.notEqual(startRoute({ welcomeSeen, quizSeen }) as string, '/quiz');
      }
    }
  });

  it('has three steps', () => {
    assert.equal(WELCOME_STEPS, 3);
  });
});
