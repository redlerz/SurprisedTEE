import { FLAT_SHIPPING, teePrice } from './pricing.ts';
import { isQuizAnswers } from './quiz.ts';
import { shopForCountry } from './regions.ts';
import { GARMENT_COLORS, SIZES } from './types.ts';
import type { Currency, ForWhom, GarmentColor, OrderMode, OrderStatus, QuizAnswers, ShipRegion, Size } from './types.ts';

export type RecipientInput = {
  forWhom: ForWhom;
  name: string;
  line1: string;
  line2?: string;
  city: string;
  regionCode?: string;
  postalCode: string;
  country: string;
  email?: string;
  size: Size;
  occasion?: string;
  needBy?: string | null;
  giftMessage?: string;
};

export type NormalizedOrder = {
  mode: OrderMode;
  currency: Currency;
  shipRegion: ShipRegion;
  country: string;
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  garmentColor: GarmentColor | null;
  size: Size;
  forWhom: ForWhom;
  recipientName: string;
  line1: string;
  line2: string | null;
  city: string;
  regionCode: string | null;
  postalCode: string;
  recipientEmail: string | null;
  occasion: string | null;
  needBy: string | null;
  giftMessage: string | null;
  hidePrice: boolean;
  quiz: QuizAnswers | null;
  artworkPath: string | null;
  customText: string | null;
  templateId: string | null;
  clientRequestId: string;
};

const TEMPLATES = new Set(['big-word', 'two-line', 'chest']);

export function parseCreateOrder(body: unknown, userId: string): { ok: true; value: NormalizedOrder } | { ok: false; error: string } {
  if (!body || typeof body !== 'object') return { ok: false, error: 'Missing order.' };
  const raw = body as Record<string, unknown>;
  const mode = raw.mode === 'surprise' || raw.mode === 'custom' ? raw.mode : null;
  if (!mode) return { ok: false, error: 'Choose surprise or custom.' };

  const recipient = parseRecipient(raw.recipient);
  if (!recipient.ok) return recipient;
  const shop = shopForCountry(recipient.value.country);
  if (!shop) return { ok: false, error: 'Shipping in v1 is the EU and the United States.' };

  // Shipping is the flat rate here. The checkout function may replace it with a
  // Gelato quote before payment; the device cannot set the price.
  const trustedShipping = FLAT_SHIPPING[shop.currency];

  let quiz: QuizAnswers | null = null;
  let garmentColor: GarmentColor | null = null;
  let artworkPath: string | null = null;
  let customText: string | null = null;
  let templateId: string | null = null;

  if (mode === 'surprise') {
    if (!isQuizAnswers(raw.quiz)) return { ok: false, error: 'Take the style quiz before a surprise tee.' };
    quiz = raw.quiz;
  } else {
    const color = typeof raw.garmentColor === 'string' ? raw.garmentColor : '';
    if (!(GARMENT_COLORS as readonly string[]).includes(color)) return { ok: false, error: 'Pick a tee colour.' };
    garmentColor = color as GarmentColor;
    const path = typeof raw.artworkPath === 'string' ? raw.artworkPath : '';
    const prefix = `${userId}/`;
    if (!path.startsWith(prefix) || path.includes('..')) {
      return { ok: false, error: 'Upload the artwork before checkout.' };
    }
    artworkPath = path;
    customText = typeof raw.customText === 'string' ? raw.customText.slice(0, 80) : null;
    templateId = typeof raw.templateId === 'string' && TEMPLATES.has(raw.templateId) ? raw.templateId : null;
  }

  const clientRequestId = typeof raw.clientRequestId === 'string' && raw.clientRequestId.length >= 8
    ? raw.clientRequestId.slice(0, 80)
    : crypto.randomUUID();

  const subtotalCents = teePrice(mode, shop.currency);
  return {
    ok: true,
    value: {
      mode,
      currency: shop.currency,
      shipRegion: shop.region,
      country: recipient.value.country,
      subtotalCents,
      shippingCents: trustedShipping,
      totalCents: subtotalCents + trustedShipping,
      garmentColor,
      size: recipient.value.size,
      forWhom: recipient.value.forWhom,
      recipientName: recipient.value.name,
      line1: recipient.value.line1,
      line2: recipient.value.line2?.trim() ? recipient.value.line2.trim() : null,
      city: recipient.value.city,
      regionCode: recipient.value.regionCode?.trim() ? recipient.value.regionCode.trim().toUpperCase() : null,
      postalCode: recipient.value.postalCode,
      recipientEmail: recipient.value.email?.trim() ? recipient.value.email.trim() : null,
      occasion: recipient.value.occasion ?? quiz?.occasion ?? null,
      needBy: recipient.value.needBy ?? null,
      giftMessage: recipient.value.forWhom === 'gift' ? (recipient.value.giftMessage?.trim() || null) : null,
      hidePrice: recipient.value.forWhom === 'gift',
      quiz,
      artworkPath,
      customText,
      templateId,
      clientRequestId,
    },
  };
}

function parseRecipient(value: unknown): { ok: true; value: RecipientInput } | { ok: false; error: string } {
  if (!value || typeof value !== 'object') return { ok: false, error: 'Add a shipping address.' };
  const raw = value as RecipientInput;
  if (raw.forWhom !== 'self' && raw.forWhom !== 'gift') return { ok: false, error: 'Say who the tee is for.' };
  const name = (raw.name ?? '').trim();
  const line1 = (raw.line1 ?? '').trim();
  const city = (raw.city ?? '').trim();
  const postalCode = (raw.postalCode ?? '').trim();
  const country = (raw.country ?? '').trim().toUpperCase();
  if (name.length < 2) return { ok: false, error: 'Add the recipient name.' };
  if (line1.length < 3) return { ok: false, error: 'Add a street address.' };
  if (city.length < 2) return { ok: false, error: 'Add a city.' };
  if (postalCode.length < 3) return { ok: false, error: 'Add a postal code.' };
  if (!(SIZES as readonly string[]).includes(raw.size)) return { ok: false, error: 'Pick a size.' };
  if (country === 'US' && !(raw.regionCode ?? '').trim()) return { ok: false, error: 'Add a US state.' };
  const giftMessage = (raw.giftMessage ?? '').trim();
  if (giftMessage.length > 180) return { ok: false, error: 'Keep the gift message under 180 characters.' };
  if (raw.forWhom === 'gift' && giftMessage.length === 0) {
    return { ok: false, error: 'Add a gift message. It goes in the box, the price does not.' };
  }
  let needBy: string | null = null;
  if (raw.needBy) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(raw.needBy)) return { ok: false, error: 'Use a need-by date like 2026-12-20.' };
    const day = new Date(`${raw.needBy}T00:00:00Z`);
    const today = new Date();
    const start = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
    if (day.getTime() < start) return { ok: false, error: 'The need-by date is in the past.' };
    if (day.getTime() > start + 365 * 24 * 60 * 60 * 1000) return { ok: false, error: 'Pick a need-by date within a year.' };
    needBy = raw.needBy;
  }
  return {
    ok: true,
    value: { ...raw, name, line1, city, postalCode, country, giftMessage, needBy },
  };
}

export type OrderRow = {
  id: string;
  user_id: string | null;
  mode: OrderMode;
  status: OrderStatus;
  currency: Currency;
  ship_region: ShipRegion;
  ship_country: string;
  subtotal_cents: number;
  shipping_cents: number;
  total_cents: number;
  garment_color: string | null;
  size: string;
  for_whom: ForWhom;
  recipient_name: string;
  address_line1: string;
  address_line2: string | null;
  city: string;
  region_code: string | null;
  postal_code: string;
  recipient_email: string | null;
  occasion: string | null;
  need_by: string | null;
  gift_message: string | null;
  hide_price: boolean;
  design_id: string | null;
  design_title: string | null;
  artwork_path: string | null;
  custom_text: string | null;
  template_id: string | null;
  tracking_number: string | null;
  tracking_url: string | null;
  provider: string | null;
  provider_status: string | null;
  provider_error: string | null;
  created_at: string;
  updated_at: string;
  paid_at: string | null;
  shipped_at: string | null;
};

export type PublicOrder = {
  id: string;
  mode: OrderMode;
  status: OrderStatus;
  currency: Currency;
  shipRegion: ShipRegion;
  shipCountry: string;
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  garmentColor: string | null;
  size: string;
  forWhom: ForWhom;
  recipientName: string;
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  regionCode: string | null;
  postalCode: string;
  occasion: string | null;
  needBy: string | null;
  giftMessage: string | null;
  hidePrice: boolean;
  customText: string | null;
  templateId: string | null;
  trackingNumber: string | null;
  trackingUrl: string | null;
  provider: string | null;
  providerStatus: string | null;
  providerError: string | null;
  createdAt: string;
  paidAt: string | null;
  shippedAt: string | null;
  sealed: boolean;
};

/** Columns a signed-in shopper may read. Design title and id are not included. */
export const PUBLIC_ORDER_COLUMNS = [
  'id',
  'mode',
  'status',
  'currency',
  'ship_region',
  'ship_country',
  'subtotal_cents',
  'shipping_cents',
  'total_cents',
  'garment_color',
  'size',
  'for_whom',
  'recipient_name',
  'address_line1',
  'address_line2',
  'city',
  'region_code',
  'postal_code',
  'occasion',
  'need_by',
  'gift_message',
  'hide_price',
  'custom_text',
  'template_id',
  'tracking_number',
  'tracking_url',
  'provider',
  'provider_status',
  'provider_error',
  'created_at',
  'paid_at',
  'shipped_at',
].join(', ');

export function toPublicOrder(row: OrderRow): PublicOrder {
  const sealed = row.mode === 'surprise';
  return {
    id: row.id,
    mode: row.mode,
    status: row.status,
    currency: row.currency,
    shipRegion: row.ship_region,
    shipCountry: row.ship_country,
    subtotalCents: row.subtotal_cents,
    shippingCents: row.shipping_cents,
    totalCents: row.total_cents,
    garmentColor: row.garment_color,
    size: row.size,
    forWhom: row.for_whom,
    recipientName: row.recipient_name,
    addressLine1: row.address_line1,
    addressLine2: row.address_line2,
    city: row.city,
    regionCode: row.region_code,
    postalCode: row.postal_code,
    occasion: row.occasion,
    needBy: row.need_by,
    giftMessage: row.gift_message,
    hidePrice: row.hide_price,
    customText: sealed ? null : row.custom_text,
    templateId: sealed ? null : row.template_id,
    trackingNumber: row.tracking_number,
    trackingUrl: row.tracking_url,
    provider: row.provider,
    providerStatus: row.provider_status,
    providerError: row.provider_error,
    createdAt: row.created_at,
    paidAt: row.paid_at,
    shippedAt: row.shipped_at,
    sealed,
  };
}
