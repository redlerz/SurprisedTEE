import type { PrintJob } from './types.ts';

function splitName(name: string): { firstName: string; lastName: string } {
  const parts = name.trim().split(/\s+/);
  return {
    firstName: parts[0] ?? 'Friend',
    lastName: parts.slice(1).join(' ') || 'Surprise',
  };
}

/**
 * Gelato v4 create-order body.
 * Retail price is never sent. Gift copy goes in metadata. Gelato does not
 * print a price unless the merchant supplies a packing-slip PDF, and we don't.
 */
export function toGelatoOrderBody(job: PrintJob): Record<string, unknown> {
  const { firstName, lastName } = splitName(job.address.name);
  const metadata: Array<{ key: string; value: string }> = [
    { key: 'hideRetailPrice', value: job.hidePrice ? 'true' : 'false' },
    { key: 'source', value: 'surprisetee' },
  ];
  if (job.giftMessage) metadata.push({ key: 'giftMessage', value: job.giftMessage });
  if (job.needBy) metadata.push({ key: 'needBy', value: job.needBy });
  return {
    orderType: 'order',
    orderReferenceId: job.orderId,
    customerReferenceId: job.userId,
    currency: job.currency,
    items: [
      {
        itemReferenceId: `${job.orderId}-tee`,
        productUid: job.productUid,
        files: [{ type: 'default', url: job.printFileUrl }],
        quantity: 1,
      },
    ],
    shipmentMethodUid: 'standard',
    shippingAddress: {
      firstName,
      lastName,
      addressLine1: job.address.line1,
      addressLine2: job.address.line2 ?? '',
      city: job.address.city,
      state: job.address.regionCode ?? '',
      postCode: job.address.postalCode,
      country: job.address.country,
      email: job.address.email ?? '',
    },
    metadata,
  };
}

/**
 * Printful orders API body. Variant ids are supplied by the caller.
 * When hidePrice is set, retail_price is omitted so a packing slip cannot show it.
 */
export function toPrintfulOrderBody(job: PrintJob, variantId: number): Record<string, unknown> {
  const item: Record<string, unknown> = {
    variant_id: variantId,
    quantity: 1,
    files: [{ url: job.printFileUrl }],
    name: 'SURPRISE tee',
  };
  if (!job.hidePrice) item.retail_price = (job.retailCents / 100).toFixed(2);
  return {
    external_id: job.orderId,
    recipient: {
      name: job.address.name,
      address1: job.address.line1,
      address2: job.address.line2 ?? '',
      city: job.address.city,
      state_code: job.address.regionCode ?? '',
      country_code: job.address.country,
      zip: job.address.postalCode,
      email: job.address.email ?? '',
    },
    items: [item],
    packing_slip: {
      store_name: 'SURPRISE tee',
      message: job.giftMessage ?? '',
    },
  };
}

export function gelatoFulfillmentToStatus(fulfillmentStatus: string): string {
  const map: Record<string, string> = {
    draft: 'submitted_to_print',
    pending_approval: 'submitted_to_print',
    not_connected: 'submitted_to_print',
    on_hold: 'submitted_to_print',
    created: 'submitted_to_print',
    uploading: 'submitted_to_print',
    passed: 'in_production',
    pending: 'in_production',
    in_production: 'in_production',
    printing: 'in_production',
    printed: 'in_production',
    shipped: 'shipped',
    delivered: 'delivered',
    canceled: 'cancelled',
    cancelled: 'cancelled',
    failed: 'failed',
  };
  return map[fulfillmentStatus] ?? 'in_production';
}
