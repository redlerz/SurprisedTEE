import { json, safeEqual } from '../_shared/http.ts';
import { submitPaidOrder } from '../_shared/submit.ts';

async function signed(payload: string, header: string, secret: string): Promise<boolean> {
  const parts = header.split(',').map((part) => part.split('='));
  const timestamp = parts.find((part) => part[0] === 't')?.[1];
  const signatures = parts.filter((part) => part[0] === 'v1').map((part) => part[1]);
  if (!timestamp || signatures.length === 0) return false;
  const age = Math.abs(Date.now() / 1000 - Number(timestamp));
  if (!Number.isFinite(age) || age > 300) return false;
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const mac = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${timestamp}.${payload}`));
  const hex = [...new Uint8Array(mac)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
  return signatures.some((signature) => signature && safeEqual(hex, signature));
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'POST only.' }, 405);
  const secret = Deno.env.get('STRIPE_WEBHOOK_SECRET') ?? '';
  const payload = await req.text();
  const header = req.headers.get('stripe-signature') ?? '';
  if (!secret || !(await signed(payload, header, secret))) return json({ error: 'Invalid signature.' }, 400);
  const event = JSON.parse(payload) as {
    type?: string;
    data?: { object?: { metadata?: { order_id?: string }; payment_status?: string } };
  };
  if (event.type === 'checkout.session.completed' && event.data?.object?.payment_status === 'paid') {
    const orderId = event.data.object.metadata?.order_id;
    if (orderId) await submitPaidOrder(orderId);
  }
  return json({ received: true });
});
