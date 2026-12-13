import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  artworkOwnedBy,
  artworkReason,
  failureProps,
  isPaidStatus,
  photoResultProps,
  sessionChanged,
  shortMessage,
  stripeFailure,
} from '../frontend/src/lib/checkoutFlow.ts';
import { validateArtwork } from '../supabase/functions/_shared/artwork.ts';
import { en } from '../frontend/src/i18n/en.ts';
import { fr } from '../frontend/src/i18n/fr.ts';

const GUEST = '41c490ea-92c0-4444-8816-834289abd2ce';
const GOOGLE = 'd5272b2c-0000-4000-8000-000000000000';

describe('checkout: guest to Google switch (Dec 13, SM-A066B)', () => {
  it('detects that the signed-in user changed while paying', () => {
    assert.equal(sessionChanged(GUEST, GOOGLE), true);
    assert.equal(sessionChanged(GUEST, GUEST), false);
    assert.equal(sessionChanged(null, GOOGLE), false);
    assert.equal(sessionChanged(GUEST, null), false);
  });

  it('reports session_changed, not payment_not_completed, when the user switched', () => {
    const switched = stripeFailure({ resultType: 'dismiss', sessionSwitched: true, lastStatus: null, polls: 0 });
    assert.equal(switched.code, 'session_changed');
    assert.equal(switched.detail, 'browser=dismiss;order=unreadable;polls=0');
    const closed = stripeFailure({ resultType: 'cancel', sessionSwitched: false, lastStatus: 'pending_payment', polls: 6 });
    assert.equal(closed.code, 'payment_not_completed');
    assert.equal(closed.detail, 'browser=cancel;order=pending_payment;polls=6');
  });

  it('only re-uses an uploaded artwork file that belongs to the current user', () => {
    assert.equal(artworkOwnedBy(GUEST + '/req-1.svg', GUEST), true);
    assert.equal(artworkOwnedBy(GUEST + '/req-1.svg', GOOGLE), false);
    assert.equal(artworkOwnedBy(GUEST + '/../x.svg', GUEST), false);
    assert.equal(artworkOwnedBy(null, GUEST), false);
  });

  it('create-tee-order refuses another user\'s artwork path, which is why it must be uploaded again', async () => {
    const { parseCreateOrder } = await import('../supabase/functions/_shared/orderModel.ts');
    const recipient = { forWhom: 'self', name: 'A B', line1: '1 Rue', line2: '', city: 'Paris', regionCode: '', postalCode: '75001', country: 'FR', email: 'a@b.co', size: 'M', occasion: 'just_because', needBy: null, giftMessage: '' };
    const body = { mode: 'custom', clientRequestId: 'abcdefgh1', garmentColor: 'white', artworkPath: GUEST + '/req-1.svg', customText: 'x', templateId: 'chest', recipient };
    assert.equal(parseCreateOrder(body, GUEST).ok, true);
    assert.equal(parseCreateOrder(body, GOOGLE).ok, false);
  });
});

describe('analytics helpers', () => {
  it('treats the statuses after the Stripe webhook as paid and nothing earlier', () => {
    for (const s of ['paid', 'submitted_to_print', 'in_production', 'shipped', 'delivered']) assert.equal(isPaidStatus(s), true, s);
    for (const s of ['pending_payment', 'cancelled', 'failed', '', null, undefined]) assert.equal(isPaidStatus(s as string), false, String(s));
  });

  it('photo_upload_result carries sizes and a reason, never a file name', () => {
    const ok = photoResultProps({ stage: 'pick', ok: true, kind: 'jpeg', width: 750, height: 1335, bytes: 2.5 * 1048576 });
    assert.deepEqual(ok, { stage: 'pick', success: true, reason: null, kind: 'jpeg', width: 750, height: 1335, megabytes: 2.5, edited: false });
    const bad = photoResultProps({ stage: 'upload', ok: false, reason: 'low_res', kind: 'png', width: 200, height: 300, bytes: null, edited: true });
    assert.equal(bad.success, false);
    assert.equal(bad.reason, 'low_res');
    assert.equal(bad.megabytes, null);
    assert.ok(Object.values(bad).every((v) => v === null || ['string', 'number', 'boolean'].includes(typeof v)));
  });

  it('maps the shared validator messages to stable reason codes', () => {
    assert.equal(artworkReason(validateArtwork({ kind: 'png', width: 200, height: 250, byteSize: 1000 }).errors[0]), 'low_res');
    assert.equal(artworkReason(validateArtwork({ kind: 'png', width: 2000, height: 2500, byteSize: 0 }).errors[0]), 'empty');
    assert.equal(artworkReason(validateArtwork({ kind: 'png', width: 2000, height: 2500, byteSize: 20 * 1048576 }).errors[0]), 'too_big');
    assert.equal(artworkReason(undefined), 'unknown');
  });

  it('checkout_failed keeps the raw detail, shortened', () => {
    const p = failureProps({ status: 502, reason: 'stripe_error', step: 'create-tee-checkout', rawCode: 'x', errorName: 'ApiError', message: 'a'.repeat(300), detail: null });
    assert.equal(p.reason, 'stripe_error');
    assert.equal(p.raw_code, 'x');
    assert.equal((p.error_message as string).length, 100);
    assert.equal(shortMessage(undefined), null);
  });
});

describe('checkout copy', () => {
  it('has the session-changed message in English and French', () => {
    assert.ok(en['checkout.sessionChanged'].length > 20);
    assert.ok(fr['checkout.sessionChanged'].length > 20);
  });
});
