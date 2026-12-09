import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseCreateOrder, recipientIssues } from '../supabase/functions/_shared/orderModel.ts';

const quiz = { colours: ['black'], vibe: 'retro', avoid: 'none', occasion: 'birthday', boldness: 'loud', fit: 'regular' };
const base = {
  forWhom: 'gift',
  name: 'Test Person',
  line1: '1 Main St',
  line2: '',
  city: 'Springfield',
  regionCode: 'IL',
  postalCode: '62701',
  country: 'US',
  email: '',
  size: 'M',
  occasion: 'birthday',
  needBy: null,
  giftMessage: 'Happy birthday',
};

describe('checkout validation shared by app and create-tee-order', () => {
  it('accepts a complete US gift order', () => {
    assert.deepEqual(recipientIssues(base), []);
    assert.equal(parseCreateOrder({ mode: 'surprise', clientRequestId: 'abcdefgh1', quiz, recipient: base }, 'u1').ok, true);
  });

  it('reproduces the Dec 8 failure: missing postal code is refused before the quiz check', () => {
    const parsed = parseCreateOrder({ mode: 'surprise', quiz, recipient: { ...base, postalCode: '' } }, 'u1');
    assert.equal(parsed.ok, false);
    if (!parsed.ok) {
      assert.equal(parsed.code, 'postal_code_required');
      assert.equal(parsed.field, 'postalCode');
    }
  });

  it('flags every missing field at once for inline messages', () => {
    const codes = recipientIssues({ ...base, name: '', line1: '', city: '', postalCode: '', regionCode: '', giftMessage: '' }).map((i) => i.code);
    assert.deepEqual(codes, ['name_required', 'line1_required', 'city_required', 'postal_code_required', 'us_state_required', 'gift_message_required']);
  });

  it('requires a state only for the US and a message only for gifts', () => {
    assert.deepEqual(recipientIssues({ ...base, country: 'FR', regionCode: '', forWhom: 'self', giftMessage: '' }), []);
  });

  it('rejects countries outside the EU and US', () => {
    assert.deepEqual(recipientIssues({ ...base, country: 'IN' }).map((i) => i.code), ['unsupported_country']);
  });

  it('checks need-by dates', () => {
    const now = new Date('2026-12-09T10:00:00Z');
    assert.equal(recipientIssues({ ...base, needBy: '20-12-2026' }, now)[0]?.code, 'need_by_format');
    assert.equal(recipientIssues({ ...base, needBy: '2026-12-01' }, now)[0]?.code, 'need_by_past');
    assert.equal(recipientIssues({ ...base, needBy: '2028-01-01' }, now)[0]?.code, 'need_by_too_far');
  });
});
