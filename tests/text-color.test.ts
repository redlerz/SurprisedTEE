import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { templateSvg } from '../supabase/functions/_shared/artwork.ts';
import { parseCreateOrder, toPublicOrder, type OrderRow } from '../supabase/functions/_shared/orderModel.ts';
import { teePrice } from '../supabase/functions/_shared/pricing.ts';
import {
  GARMENT_SWATCH_HEX,
  TEXT_COLORS,
  TEXT_HEX,
  autoTextColor,
  isReadable,
  parseTextColor,
  resolveTextColor,
  storedTextColor,
} from '../supabase/functions/_shared/textColor.ts';
import { GARMENT_COLORS } from '../supabase/functions/_shared/types.ts';
import { GARMENT_HEX, inkFor } from '../frontend/src/theme.ts';

const recipient = {
  forWhom: 'self',
  name: 'Test Person',
  line1: '1 Rue de Rivoli',
  city: 'Paris',
  postalCode: '75001',
  country: 'FR',
  email: 'a@b.co',
  size: 'M',
};
const customOrder = (patch: Record<string, unknown>) =>
  parseCreateOrder(
    { mode: 'custom', clientRequestId: 'abcdefgh1', garmentColor: 'black', artworkPath: 'u1/a.svg', customText: 'Hi', templateId: 'big-word', recipient, ...patch },
    'u1',
  );

describe('text colour contrast', () => {
  it('Auto is exactly the old inkFor behaviour and always readable', () => {
    for (const garment of GARMENT_COLORS) {
      const auto = resolveTextColor(garment, 'auto');
      assert.equal(auto.hex.toUpperCase(), inkFor(garment).toUpperCase(), garment);
      assert.equal(auto.auto, true);
      assert.equal(auto.fellBack, false);
      assert.equal(isReadable(garment, autoTextColor(garment)), true, garment);
    }
  });

  it('uses the same tee colours as the app theme', () => {
    assert.deepEqual(GARMENT_SWATCH_HEX, GARMENT_HEX);
  });

  it('blocks the unreadable pairs and keeps the good ones', () => {
    assert.equal(isReadable('black', 'navy'), false);
    assert.equal(isReadable('pink', 'pink'), false);
    assert.equal(isReadable('sand', 'gold'), false);
    assert.equal(isReadable('forest', 'red'), false);
    assert.equal(isReadable('white', 'white'), false);
    assert.equal(isReadable('black', 'gold'), true);
    assert.equal(isReadable('white', 'red'), true);
    assert.equal(isReadable('navy', 'pink'), true);
    assert.equal(isReadable('white', 'gold'), true);
  });

  it('every tee has at least three readable colours besides Auto', () => {
    for (const garment of GARMENT_COLORS) {
      assert.ok(TEXT_COLORS.filter((c) => isReadable(garment, c)).length >= 3, garment);
    }
  });

  it('falls back to Auto when the chosen colour does not read on the tee', () => {
    const r = resolveTextColor('sand', 'gold');
    assert.equal(r.fellBack, true);
    assert.equal(r.auto, true);
    assert.equal(r.color, 'black');
    assert.equal(r.hex, TEXT_HEX.black);
    const ok = resolveTextColor('black', 'gold');
    assert.deepEqual(ok, { color: 'gold', hex: TEXT_HEX.gold, auto: false, fellBack: false });
  });

  it('stores null for Auto and for a fallback', () => {
    assert.equal(storedTextColor('black', 'auto'), null);
    assert.equal(storedTextColor('black', 'navy'), null);
    assert.equal(storedTextColor('black', 'gold'), 'gold');
    assert.equal(storedTextColor('black', undefined), null);
  });

  it('parses only known colours', () => {
    assert.equal(parseTextColor('gold'), 'gold');
    assert.equal(parseTextColor('#ff0000'), null);
    assert.equal(parseTextColor(undefined), null);
    assert.equal(parseTextColor(3), null);
  });
});

describe('text colour in the order payload', () => {
  it('an older app (no textColor) still parses, as Auto', () => {
    const parsed = customOrder({});
    assert.equal(parsed.ok, true);
    if (parsed.ok) assert.equal(parsed.value.textColor, null);
  });

  it('keeps a readable colour', () => {
    const parsed = customOrder({ textColor: 'gold' });
    assert.equal(parsed.ok, true);
    if (parsed.ok) assert.equal(parsed.value.textColor, 'gold');
  });

  it('stores Auto for an unreadable or unknown colour, never fails the order', () => {
    for (const textColor of ['navy', 'chartreuse', 42, null]) {
      const parsed = customOrder({ textColor });
      assert.equal(parsed.ok, true);
      if (parsed.ok) assert.equal(parsed.value.textColor, null, String(textColor));
    }
  });

  it('ignores the colour for uploaded artwork (no template) and for surprise orders', () => {
    const upload = customOrder({ templateId: null, textColor: 'gold', artworkPath: 'u1/a.png' });
    assert.equal(upload.ok && upload.value.textColor, null);
    const surprise = parseCreateOrder(
      { mode: 'surprise', clientRequestId: 'abcdefgh1', textColor: 'gold', quiz: { colours: ['black'], vibe: 'retro', avoid: 'none', occasion: 'birthday', boldness: 'loud', fit: 'regular' }, recipient },
      'u1',
    );
    assert.equal(surprise.ok && surprise.value.textColor, null);
  });

  it('does not change the price', () => {
    const plain = customOrder({});
    const gold = customOrder({ textColor: 'gold' });
    assert.ok(plain.ok && gold.ok);
    if (plain.ok && gold.ok) {
      assert.equal(gold.value.totalCents, plain.value.totalCents);
      assert.equal(gold.value.subtotalCents, teePrice('custom', 'eur'));
    }
  });

  it('the print file carries the chosen colour', () => {
    const svg = templateSvg({ template: 'two-line', text: 'Hi', subtitle: 'there', ink: resolveTextColor('black', 'gold').hex });
    assert.equal((svg.match(/fill="#D4A017"/g) ?? []).length, 2);
  });

  it('public orders expose textColor, and old rows without the column read as Auto', () => {
    const row = {
      id: 'o1', user_id: 'u1', mode: 'custom', status: 'paid', currency: 'eur', ship_region: 'EU', ship_country: 'FR',
      subtotal_cents: 1, shipping_cents: 1, total_cents: 2, garment_color: 'black', size: 'M', for_whom: 'self',
      recipient_name: 'A', address_line1: 'x', address_line2: null, city: 'P', region_code: null, postal_code: '1',
      recipient_email: null, occasion: null, need_by: null, gift_message: null, hide_price: false, design_id: null,
      design_title: null, artwork_path: 'u1/a.svg', custom_text: 'Hi', template_id: 'big-word', tracking_number: null,
      tracking_url: null, provider: null, provider_status: null, provider_error: null, created_at: '', updated_at: '',
      paid_at: null, shipped_at: null,
    } as OrderRow;
    assert.equal(toPublicOrder(row).textColor, null);
    assert.equal(toPublicOrder({ ...row, text_color: 'gold' }).textColor, 'gold');
    assert.equal(toPublicOrder({ ...row, mode: 'surprise', text_color: 'gold' }).textColor, null);
  });
});
