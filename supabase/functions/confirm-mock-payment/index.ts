import { empty, json, mockCheckoutAllowed, requireUser, adminClient } from '../_shared/http.ts';
import { toPublicOrder } from '../_shared/orderModel.ts';
import { submitPaidOrder } from '../_shared/submit.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return empty();
  if (req.method !== 'POST') return json({ error: 'POST only.' }, 405);
  try {
    if (!mockCheckoutAllowed()) return json({ error: 'Sandbox checkout is turned off.' }, 403);
    const user = await requireUser(req);
    if (!user) return json({ error: 'Sign in to pay.' }, 401);
    const { orderId } = await req.json();
    const admin = adminClient();
    const { data: order } = await admin.from('tee_orders').select('id, user_id, status').eq('id', orderId).maybeSingle();
    if (!order || order.user_id !== user.id) return json({ error: 'Order not found.' }, 404);
    const updated = await submitPaidOrder(orderId, admin);
    return json({ order: toPublicOrder(updated), sandbox: true });
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : 'Sandbox payment failed.' }, 500);
  }
});
