import { adminClient, empty, json, mockCheckoutAllowed, providerEnv, requireUser } from '../_shared/http.ts';
import { toPublicOrder } from '../_shared/orderModel.ts';
import { gelatoProductUid } from '../_shared/print/products.ts';
import { createPrintProvider } from '../_shared/print/index.ts';
import type { GarmentColor, Size } from '../_shared/types.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return empty();
  if (req.method !== 'POST') return json({ error: 'POST only.' }, 405);
  try {
    const user = await requireUser(req);
    if (!user) return json({ error: 'Sign in to pay.' }, 401);
    const { orderId } = await req.json();
    if (typeof orderId !== 'string') return json({ error: 'Missing order.' }, 400);
    const admin = adminClient();
    const { data: order, error } = await admin.from('tee_orders').select('*').eq('id', orderId).maybeSingle();
    if (error || !order || order.user_id !== user.id) return json({ error: 'Order not found.' }, 404);
    if (order.status !== 'pending_payment') return json({ error: 'This order is no longer waiting for payment.', order: toPublicOrder(order) }, 409);

    const provider = createPrintProvider(providerEnv());
    const quote = await provider.quote({
      country: order.ship_country,
      currency: order.currency,
      productUid: gelatoProductUid(
        (order.garment_color ?? 'white') as GarmentColor,
        order.size as Size,
        Deno.env.get('GELATO_PRODUCT_UIDS'),
      ),
    });
    let current = order;
    if (quote.currency === order.currency && quote.amountCents !== order.shipping_cents) {
      const { data: updated } = await admin
        .from('tee_orders')
        .update({
          shipping_cents: quote.amountCents,
          total_cents: order.subtotal_cents + quote.amountCents,
        })
        .eq('id', order.id)
        .select('*')
        .single();
      if (updated) current = updated;
    }

    const stripeKey = Deno.env.get('STRIPE_SECRET_KEY') ?? '';
    if (mockCheckoutAllowed() && (stripeKey === '' || stripeKey.includes('placeholder'))) {
      return json({ mode: 'mock', order: toPublicOrder(current) });
    }
    if (!stripeKey) return json({ mode: 'mock', order: toPublicOrder(current) });

    const base = Deno.env.get('SUPABASE_URL');
    const success = `${base}/functions/v1/checkout-return?order_id=${current.id}&result=success`;
    const cancel = `${base}/functions/v1/checkout-return?order_id=${current.id}&result=cancel`;
    const name = current.mode === 'surprise' ? 'SURPRISE tee — mystery print' : 'SURPRISE tee — custom print';
    const params = new URLSearchParams();
    params.set('mode', 'payment');
    params.set('success_url', success);
    params.set('cancel_url', cancel);
    params.set('client_reference_id', current.id);
    params.set('metadata[order_id]', current.id);
    if (user.email) params.set('customer_email', user.email);
    params.set('line_items[0][quantity]', '1');
    params.set('line_items[0][price_data][currency]', current.currency);
    params.set('line_items[0][price_data][unit_amount]', String(current.subtotal_cents));
    params.set('line_items[0][price_data][product_data][name]', name);
    params.set('line_items[1][quantity]', '1');
    params.set('line_items[1][price_data][currency]', current.currency);
    params.set('line_items[1][price_data][unit_amount]', String(current.shipping_cents));
    params.set('line_items[1][price_data][product_data][name]', 'Shipping');

    const response = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${stripeKey}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params,
    });
    const payload = (await response.json()) as { id?: string; url?: string; error?: { message?: string } };
    if (!response.ok || !payload.url || !payload.id) {
      return json({ error: payload.error?.message ?? 'Stripe could not start checkout.' }, 502);
    }
    await admin.from('tee_orders').update({ stripe_session_id: payload.id }).eq('id', current.id);
    return json({ mode: 'stripe', url: payload.url, order: toPublicOrder({ ...current, stripe_session_id: payload.id }) });
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : 'Checkout failed.' }, 500);
  }
});
