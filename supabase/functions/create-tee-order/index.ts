import { buildStyleProfile } from '../_shared/quiz.ts';
import { matchDesign } from '../_shared/catalog.ts';
import { adminClient, empty, json, requireUser } from '../_shared/http.ts';
import { parseCreateOrder, toPublicOrder } from '../_shared/orderModel.ts';
import { loadCatalog } from '../_shared/submit.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return empty();
  if (req.method !== 'POST') return json({ error: 'POST only.' }, 405);
  try {
    const user = await requireUser(req);
    if (!user) return json({ error: 'Sign in to place an order.', code: 'not_signed_in', field: null }, 401);
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      console.log('create-tee-order 400: invalid_json (field: body)');
      return json({ error: 'The order could not be read. Please try again.', code: 'invalid_json', field: null }, 400);
    }
    const parsed = parseCreateOrder(body, user.id);
    if (!parsed.ok) {
      // Field names and codes only: never log the address, name or gift message.
      console.log(`create-tee-order 400: ${parsed.code} (field: ${parsed.field ?? '-'})`);
      return json({ error: parsed.error, code: parsed.code, field: parsed.field }, 400);
    }
    const order = parsed.value;
    const admin = adminClient();

    const { data: existing } = await admin
      .from('tee_orders')
      .select('*')
      .eq('client_request_id', order.clientRequestId)
      .maybeSingle();
    if (existing) return json({ order: toPublicOrder(existing) });

    let designId: string | null = null;
    let designTitle: string | null = null;
    let garmentColor = order.garmentColor;
    if (order.mode === 'surprise' && order.quiz) {
      const catalog = await loadCatalog(admin);
      const match = matchDesign(buildStyleProfile(order.quiz), catalog);
      designId = match.id;
      designTitle = match.title;
      garmentColor = match.garmentColor;
    }

    const { data, error } = await admin
      .from('tee_orders')
      .insert({
        user_id: user.id,
        client_request_id: order.clientRequestId,
        mode: order.mode,
        currency: order.currency,
        ship_region: order.shipRegion,
        ship_country: order.country,
        subtotal_cents: order.subtotalCents,
        shipping_cents: order.shippingCents,
        total_cents: order.totalCents,
        garment_color: garmentColor,
        size: order.size,
        for_whom: order.forWhom,
        recipient_name: order.recipientName,
        address_line1: order.line1,
        address_line2: order.line2,
        city: order.city,
        region_code: order.regionCode,
        postal_code: order.postalCode,
        recipient_email: order.recipientEmail ?? user.email,
        occasion: order.occasion,
        need_by: order.needBy,
        gift_message: order.giftMessage,
        hide_price: order.hidePrice,
        quiz: order.quiz,
        design_id: designId,
        design_title: designTitle,
        artwork_path: order.artworkPath,
        custom_text: order.customText,
        template_id: order.templateId,
        // Only sent when set, so Auto orders also save before the text_color migration is applied.
        ...(order.textColor ? { text_color: order.textColor } : {}),
      })
      .select('*')
      .single();
    if (error) {
      console.log(`create-tee-order 400: insert_failed (db code: ${error.code ?? '-'})`);
      return json({ error: 'Could not save the order. Please try again.', code: 'insert_failed', field: null }, 400);
    }
    return json({ order: toPublicOrder(data) });
  } catch (err) {
    console.error('create-tee-order 500:', err instanceof Error ? err.name : 'unknown');
    return json({ error: err instanceof Error ? err.message : 'Could not create the order.' }, 500);
  }
});
