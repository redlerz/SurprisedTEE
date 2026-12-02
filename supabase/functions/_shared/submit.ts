import { CODE_CATALOG } from './catalog.ts';
import { adminClient, providerEnv } from './http.ts';
import type { OrderRow } from './orderModel.ts';
import { gelatoProductUid } from './print/products.ts';
import { createPrintProvider } from './print/index.ts';
import type { PrintJob } from './print/types.ts';
import type { CatalogDesign, GarmentColor, Size } from './types.ts';
import type { SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

export async function loadCatalog(admin: SupabaseClient): Promise<CatalogDesign[]> {
  const { data, error } = await admin.from('catalog_designs').select('*').eq('active', true);
  if (error || !data?.length) return CODE_CATALOG;
  return data.map((row) => ({
    id: row.id as string,
    title: row.title as string,
    vibes: row.vibes,
    colours: row.colours,
    boldness: row.boldness,
    occasions: row.occasions,
    avoidTags: row.avoid_tags ?? [],
    garmentColor: row.garment_color,
    printFileUrl: row.print_file_url ?? null,
  }));
}

export async function submitPaidOrder(orderId: string, admin: SupabaseClient = adminClient()): Promise<OrderRow> {
  const { data: existing, error } = await admin.from('tee_orders').select('*').eq('id', orderId).maybeSingle();
  if (error || !existing) throw new Error('Order not found.');
  const order = existing as OrderRow & { user_id: string | null };
  if (order.status !== 'pending_payment' && order.status !== 'paid') return order;

  if (order.status === 'pending_payment') {
    const { error: payError } = await admin
      .from('tee_orders')
      .update({ status: 'paid', paid_at: new Date().toISOString(), provider_error: null })
      .eq('id', orderId)
      .eq('status', 'pending_payment');
    if (payError) throw new Error(payError.message);
  }

  const provider = createPrintProvider(providerEnv());
  try {
    const printFileUrl = await resolvePrintFile(admin, order, provider.name);
    if (!printFileUrl) {
      await admin
        .from('tee_orders')
        .update({
          status: 'paid',
          provider: provider.name,
          provider_error:
            order.mode === 'surprise'
              ? 'Catalog design has no print file yet. Add print_file_url before this can go to the printer.'
              : 'Artwork URL could not be signed.',
        })
        .eq('id', orderId);
      return (await reload(admin, orderId)) as OrderRow;
    }
    const color = (order.garment_color ?? 'white') as GarmentColor;
    const size = order.size as Size;
    const job: PrintJob = {
      orderId: order.id,
      userId: order.user_id ?? 'deleted',
      currency: order.currency === 'eur' ? 'EUR' : 'USD',
      productUid: gelatoProductUid(color, size, Deno.env.get('GELATO_PRODUCT_UIDS')),
      variantKey: `${color}|${size}`,
      printFileUrl,
      address: {
        name: order.recipient_name,
        line1: order.address_line1,
        line2: order.address_line2,
        city: order.city,
        regionCode: order.region_code,
        postalCode: order.postal_code,
        country: order.ship_country,
        email: order.recipient_email,
      },
      giftMessage: order.gift_message,
      hidePrice: order.hide_price,
      needBy: order.need_by,
      retailCents: order.total_cents,
    };
    const submission = await provider.createOrder(job);
    const sandboxTracking = submission.provider === 'mock' ? `SANDBOX-${order.id.slice(0, 8).toUpperCase()}` : null;
    await admin
      .from('tee_orders')
      .update({
        status: submission.provider === 'mock' ? 'in_production' : 'submitted_to_print',
        provider: submission.provider,
        provider_order_id: submission.providerOrderId,
        provider_status: submission.provider === 'mock' ? 'sandbox' : 'created',
        provider_error: null,
        tracking_number: sandboxTracking,
      })
      .eq('id', orderId);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Print submission failed.';
    await admin.from('tee_orders').update({ status: 'paid', provider_error: message }).eq('id', orderId);
  }
  return (await reload(admin, orderId)) as OrderRow;
}

async function resolvePrintFile(admin: SupabaseClient, order: OrderRow, providerName: string): Promise<string | null> {
  if (order.mode === 'custom' && order.artwork_path) {
    const { data, error } = await admin.storage.from('artwork').createSignedUrl(order.artwork_path, 60 * 60 * 24 * 14);
    if (error || !data?.signedUrl) return providerName === 'mock' ? 'https://surprisetee.com/sandbox-print.svg' : null;
    return data.signedUrl;
  }
  if (order.mode === 'surprise' && order.design_id) {
    const { data } = await admin.from('catalog_designs').select('print_file_url').eq('id', order.design_id).maybeSingle();
    const url = (data?.print_file_url as string | null) ?? null;
    if (url) return url;
    return providerName === 'mock' ? 'https://surprisetee.com/sandbox-print.svg' : null;
  }
  return providerName === 'mock' ? 'https://surprisetee.com/sandbox-print.svg' : null;
}

async function reload(admin: SupabaseClient, orderId: string) {
  const { data } = await admin.from('tee_orders').select('*').eq('id', orderId).single();
  return data;
}

export async function applyFulfillmentUpdate(input: {
  admin?: SupabaseClient;
  provider: string;
  eventId: string;
  orderReferenceId: string;
  nextStatus: string;
  trackingNumber?: string | null;
  trackingUrl?: string | null;
  providerStatus?: string | null;
  payload: unknown;
}): Promise<void> {
  const admin = input.admin ?? adminClient();
  const { error: eventError } = await admin.from('print_events').insert({
    provider: input.provider,
    provider_event_id: input.eventId,
    payload: input.payload,
  });
  if (eventError) {
    if (eventError.code === '23505') return;
    throw new Error(eventError.message);
  }
  const patch: Record<string, unknown> = {
    provider_status: input.providerStatus ?? input.nextStatus,
  };
  if (
    ['submitted_to_print', 'in_production', 'shipped', 'delivered', 'cancelled', 'failed'].includes(input.nextStatus)
  ) {
    patch.status = input.nextStatus;
  }
  if (input.trackingNumber) patch.tracking_number = input.trackingNumber;
  if (input.trackingUrl) patch.tracking_url = input.trackingUrl;
  if (input.nextStatus === 'shipped') patch.shipped_at = new Date().toISOString();
  await admin.from('tee_orders').update(patch).eq('id', input.orderReferenceId);
}
