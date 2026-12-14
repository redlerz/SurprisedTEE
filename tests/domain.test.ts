import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { validateArtwork, templateSvg, imagePlacement, centeredImageSvg, toBase64, inchesToCm } from '../supabase/functions/_shared/artwork.ts';
import { CODE_CATALOG, matchDesign } from '../supabase/functions/_shared/catalog.ts';
import { parseCreateOrder, toPublicOrder, type OrderRow } from '../supabase/functions/_shared/orderModel.ts';
import { formatMoney, teePrice } from '../supabase/functions/_shared/pricing.ts';
import { toGelatoOrderBody, toPrintfulOrderBody } from '../supabase/functions/_shared/print/payloads.ts';
import { createPrintProvider } from '../supabase/functions/_shared/print/index.ts';
import type { PrintJob } from '../supabase/functions/_shared/print/types.ts';
import { buildStyleProfile } from '../supabase/functions/_shared/quiz.ts';
import { shopForCountry } from '../supabase/functions/_shared/regions.ts';
import { recommendSize } from '../supabase/functions/_shared/sizing.ts';
import type { StyleProfile } from '../supabase/functions/_shared/types.ts';

const profile = (patch: Partial<StyleProfile>): StyleProfile =>
  buildStyleProfile({
    colours: ['sand'],
    vibe: 'minimal',
    avoid: 'none',
    occasion: 'just_because',
    boldness: 'subtle',
    fit: 'regular',
    ...patch,
  });

describe('style quiz', () => {
  it('builds a profile without naming a print', () => {
    const result = profile({ colours: ['sand', 'black'], vibe: 'minimal', boldness: 'subtle' });
    assert.equal(result.title, 'Quiet');
    assert.match(result.summary, /Sand, Black/);
    assert.equal(JSON.stringify(result).includes('horizon'), false);
  });
});

describe('catalog match', () => {
  it('picks a loud funny birthday print and skips animals when asked', () => {
    const match = matchDesign(
      profile({ colours: ['red'], vibe: 'funny', boldness: 'loud', occasion: 'birthday', avoid: 'animals' }),
    );
    assert.equal(match.id, 'birthday-burst');
  });

  it('keeps text off a quiet profile that avoids text', () => {
    const match = matchDesign(
      profile({ colours: ['sand'], vibe: 'minimal', boldness: 'subtle', occasion: 'just_because', avoid: 'text' }),
    );
    assert.equal(match.id, 'quiet-horizon');
    assert.equal(match.avoidTags.includes('text'), false);
  });

  it('is stable when two designs tie', () => {
    const first = matchDesign(profile({}), CODE_CATALOG);
    const second = matchDesign(profile({}), CODE_CATALOG);
    assert.equal(first.id, second.id);
  });
});

describe('money and region', () => {
  it('prices EU shipments in euros and US shipments in dollars', () => {
    assert.deepEqual(shopForCountry('de'), { region: 'EU', currency: 'eur' });
    assert.deepEqual(shopForCountry('US'), { region: 'US', currency: 'usd' });
    assert.equal(shopForCountry('GB'), null);
    assert.equal(formatMoney(teePrice('surprise', 'eur'), 'eur'), '€34.00');
    assert.equal(formatMoney(teePrice('custom', 'usd'), 'usd'), '$44.00');
  });
});

describe('artwork', () => {
  it('rejects only truly tiny images and accepts a sharp one', () => {
    const tiny = validateArtwork({ kind: 'png', width: 250, height: 800, byteSize: 20_000 });
    assert.equal(tiny.ok, false);
    assert.match(tiny.errors[0], /^This image is 250×800px/);
    const ok = validateArtwork({ kind: 'png', width: 1800, height: 2400, byteSize: 2_000_000 });
    assert.equal(ok.ok, true);
    assert.equal(ok.warnings.length, 0);
  });

  it('accepts small images with a note instead of an error, and keeps the other checks', () => {
    for (const [w, h] of [[750, 1335], [400, 400], [300, 300]]) {
      const check = validateArtwork({ kind: 'png', width: w, height: h, byteSize: 500_000 });
      assert.equal(check.ok, true, w + 'x' + h);
      assert.equal(check.errors.length, 0);
      assert.equal(check.warnings.length, 1);
    }
    assert.equal(validateArtwork({ kind: 'jpeg', width: 3000, height: 4000, byteSize: 16 * 1024 * 1024 }).ok, false);
    assert.equal(validateArtwork({ kind: 'jpeg', width: 3000, height: 4000, byteSize: 0 }).ok, false);
    const svg = validateArtwork({ kind: 'svg', byteSize: 400 });
    assert.equal(svg.ok, true);
  });

  it('prints a 750x1335 image at 150 DPI, smaller and centered', () => {
    const p = imagePlacement(750, 1335);
    assert.equal(p.mode, 'centered');
    assert.equal(p.dpi, 150);
    assert.equal(p.printWidthIn, 5);
    assert.equal(p.printHeightIn, 8.9);
    assert.equal(inchesToCm(p.printWidthIn), 12.7);
    assert.equal(inchesToCm(p.printHeightIn), 22.6);
    assert.ok(p.widthFrac < 0.5 && p.heightFrac < 0.6);
  });

  it('keeps a 1080x2340 screenshot at about full height, sent as it is', () => {
    const p = imagePlacement(1080, 2340);
    assert.equal(p.mode, 'fill');
    assert.equal(p.printHeightIn, 16);
    assert.equal(p.heightFrac, 1);
    assert.ok(p.dpi >= 140);
  });

  it('never prints below 150 DPI when centered, never exceeds the print area, never upscales past it', () => {
    for (const [w, h] of [[300, 300], [300, 3000], [999, 999], [1100, 1500], [1199, 1599], [3000, 500], [4000, 5000]]) {
      const p = imagePlacement(w, h);
      assert.ok(p.printWidthIn <= 12.01 && p.printHeightIn <= 16.01, w + 'x' + h);
      assert.ok(p.widthFrac <= 1 && p.heightFrac <= 1);
      if (p.mode === 'centered') assert.ok(p.dpi >= 150);
      else assert.ok(p.dpi >= 140);
    }
    // A large image still fills the area exactly as before.
    const big = imagePlacement(1800, 2400);
    assert.equal(big.mode, 'fill');
    assert.equal(big.widthFrac, 1);
    assert.equal(big.heightFrac, 1);
  });

  it('base64 matches Buffer for every remainder length', () => {
    for (let n = 0; n < 40; n++) {
      const bytes = Uint8Array.from({ length: n }, (_, i) => (i * 37 + 11) % 256);
      assert.equal(toBase64(bytes), Buffer.from(bytes).toString('base64'), 'len ' + n);
    }
  });

  it('wraps a small photo in a centered print file on the 3600x4800 canvas', () => {
    const bytes = Uint8Array.from([1, 2, 3, 4, 5]);
    const svg = centeredImageSvg({ bytes, mime: 'image/png', width: 750, height: 1335 });
    assert.match(svg, /width="3600" height="4800" viewBox="0 0 3600 4800"/);
    // 5 in × 8.9 in at 300 DPI = 1500 × 2670 px, centered on the canvas.
    assert.match(svg, /<image x="1050" y="1065" width="1500" height="2670"/);
    assert.match(svg, /xlink:href="data:image\/png;base64,AQIDBAU="/);
    // Equal margins on both sides.
    assert.equal(1050 * 2 + 1500, 3600);
    assert.equal(1065 * 2 + 2670, 4800);
  });

  it('escapes template text', () => {
    const svg = templateSvg({ template: 'big-word', text: '<hi &>', ink: '#111111' });
    // The words now wrap at the space, so the escaped text is on two lines.
    assert.match(svg, /&lt;hi/);
    assert.match(svg, /&amp;&gt;/);
    assert.doesNotMatch(svg, /<hi/);
    assert.doesNotMatch(svg, /<hi/);
  });
});

describe('size guide', () => {
  it('recommends a larger relaxed size', () => {
    const fitted = recommendSize({ heightCm: 178, weightKg: 80, fit: 'fitted' });
    const relaxed = recommendSize({ heightCm: 178, weightKg: 80, fit: 'relaxed' });
    assert.notEqual(fitted.size, relaxed.size);
  });
});

describe('orders', () => {
  const recipient = {
    forWhom: 'gift' as const,
    name: 'Ada Lovelace',
    line1: '1 Analytical Engine',
    city: 'London',
    postalCode: 'SW1A 1AA',
    country: 'DE',
    size: 'M' as const,
    regionCode: '',
    giftMessage: 'Happy birthday',
    needBy: '2026-12-20',
  };

  it('prices a gift in EUR and hides the price flag', () => {
    const parsed = parseCreateOrder(
      {
        mode: 'surprise',
        clientRequestId: 'req-12345678',
        quiz: profile({ occasion: 'birthday' }),
        recipient,
      },
      'user-1',
    );
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    assert.equal(parsed.value.currency, 'eur');
    assert.equal(parsed.value.hidePrice, true);
    assert.equal(parsed.value.totalCents, 3400 + 690);
    assert.equal(parsed.value.giftMessage, 'Happy birthday');
  });

  it('rejects a custom upload outside the user folder', () => {
    const parsed = parseCreateOrder(
      {
        mode: 'custom',
        garmentColor: 'black',
        artworkPath: 'someone-else/file.png',
        clientRequestId: 'req-12345678',
        recipient: { ...recipient, forWhom: 'self', giftMessage: '' },
      },
      'user-1',
    );
    assert.equal(parsed.ok, false);
  });

  it('strips the print title from a surprise order', () => {
    const row = {
      id: '11111111-1111-1111-1111-111111111111',
      user_id: 'user-1',
      mode: 'surprise',
      status: 'paid',
      currency: 'usd',
      ship_region: 'US',
      ship_country: 'US',
      subtotal_cents: 3900,
      shipping_cents: 790,
      total_cents: 4690,
      garment_color: 'black',
      size: 'L',
      for_whom: 'self',
      recipient_name: 'Sam',
      address_line1: '1 Main',
      address_line2: null,
      city: 'Austin',
      region_code: 'TX',
      postal_code: '78701',
      recipient_email: null,
      occasion: 'just_because',
      need_by: null,
      gift_message: null,
      hide_price: false,
      design_id: 'birthday-burst',
      design_title: 'Birthday burst',
      artwork_path: null,
      custom_text: 'secret words',
      template_id: null,
      tracking_number: null,
      tracking_url: null,
      provider: 'mock',
      provider_status: 'sandbox',
      provider_error: null,
      created_at: '2026-12-02T00:00:00Z',
      paid_at: null,
      shipped_at: null,
    } satisfies OrderRow;
    const pub = toPublicOrder(row);
    assert.equal(pub.sealed, true);
    assert.equal(pub.customText, null);
    assert.equal(JSON.stringify(pub).includes('Birthday burst'), false);
    assert.equal(JSON.stringify(pub).includes('birthday-burst'), false);
  });
});

describe('print providers', () => {
  const job: PrintJob = {
    orderId: 'order-1',
    userId: 'user-1',
    currency: 'EUR',
    productUid: 'uid',
    variantKey: 'black|M',
    printFileUrl: 'https://example.com/print.svg',
    address: {
      name: 'Ada Lovelace',
      line1: '1 Street',
      line2: null,
      city: 'Berlin',
      regionCode: null,
      postalCode: '10115',
      country: 'DE',
      email: 'ada@example.com',
    },
    giftMessage: 'For you',
    hidePrice: true,
    needBy: '2026-12-24',
    retailCents: 4090,
  };

  it('never sends the retail price to Gelato and keeps the gift message', () => {
    const body = toGelatoOrderBody(job);
    const encoded = JSON.stringify(body);
    assert.equal(encoded.includes('4090'), false);
    assert.equal(encoded.includes('40.90'), false);
    assert.match(encoded, /For you/);
    assert.match(encoded, /hideRetailPrice/);
    assert.equal((body.shippingAddress as { country: string }).country, 'DE');
  });

  it('omits Printful retail_price when the box should hide the price', () => {
    const hidden = JSON.stringify(toPrintfulOrderBody(job, 4012));
    assert.equal(hidden.includes('retail_price'), false);
    assert.match(hidden, /For you/);
    const shown = JSON.stringify(toPrintfulOrderBody({ ...job, hidePrice: false }, 4012));
    assert.match(shown, /retail_price/);
  });

  it('uses the mock provider when Gelato is not configured', async () => {
    const provider = createPrintProvider({});
    assert.equal(provider.name, 'mock');
    const submission = await provider.createOrder(job);
    assert.equal(submission.provider, 'mock');
    assert.match(submission.providerOrderId, /^mock_/);
  });
});

describe('gelato products', () => {
  it('maps every app colour and size to a verified Next Level 3600 front-print UID', async () => {
    const { gelatoProductUid } = await import('../supabase/functions/_shared/print/products.ts');
    const { GARMENT_COLORS, SIZES } = await import('../supabase/functions/_shared/types.ts');
    assert.equal(
      gelatoProductUid('navy', 'XL'),
      'apparel_product_gca_t-shirt_gsc_crewneck_gcu_unisex_gqa_classic_gsi_xl_gco_midnight-navy_gpr_4-0_next-level_3600',
    );
    const all = new Set(GARMENT_COLORS.flatMap((c) => SIZES.map((s) => gelatoProductUid(c, s))));
    assert.equal(all.size, GARMENT_COLORS.length * SIZES.length);
    assert.equal(gelatoProductUid('black', 'M', '{"black|M":"override"}'), 'override');
  });
});
