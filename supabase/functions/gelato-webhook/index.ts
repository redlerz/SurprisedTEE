import { applyFulfillmentUpdate } from '../_shared/submit.ts';
import { gelatoFulfillmentToStatus } from '../_shared/print/payloads.ts';
import { json, safeEqual } from '../_shared/http.ts';

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'POST only.' }, 405);
  const expected = Deno.env.get('GELATO_WEBHOOK_SECRET') ?? '';
  const url = new URL(req.url);
  const provided = req.headers.get('x-webhook-secret') ?? url.searchParams.get('secret') ?? '';
  if (!expected || !safeEqual(provided, expected)) return json({ error: 'Invalid webhook secret.' }, 401);
  const payload = await req.json();
  const orderReferenceId = String(payload.orderReferenceId ?? '');
  const fulfillmentStatus = String(payload.fulfillmentStatus ?? '');
  if (!orderReferenceId) return json({ error: 'Missing orderReferenceId.' }, 400);
  const pack = payload.shipment?.packages?.[0];
  const eventId = String(payload.eventId ?? `${payload.id ?? orderReferenceId}:${fulfillmentStatus}:${pack?.trackingCode ?? ''}`);
  await applyFulfillmentUpdate({
    provider: 'gelato',
    eventId,
    orderReferenceId,
    nextStatus: gelatoFulfillmentToStatus(fulfillmentStatus),
    trackingNumber: pack?.trackingCode ?? null,
    trackingUrl: pack?.trackingUrl ?? null,
    providerStatus: fulfillmentStatus,
    payload,
  });
  return json({ received: true });
});
