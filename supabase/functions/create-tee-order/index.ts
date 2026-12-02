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
    if (!user) return json({ error: 'Sign in to place an order.' }, 401);
    const body = await req.json();
    const parsed = parseCreateOrder(body, user.id);
    if (!parsed.ok) return json({ error: parsed.error }, 400);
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
      })
      .select('*')
      .single();
    if (error) return json({ error: error.message }, 400);
    return json({ order: toPublicOrder(data) });
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : 'Could not create the order.' }, 500);
  }
});
