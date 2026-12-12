import { FLAT_SHIPPING, teePrice } from './pricing.ts';
import { isQuizAnswers } from './quiz.ts';
import { shopForCountry } from './regions.ts';
import { parseTextColor, storedTextColor, type TextColor } from './textColor.ts';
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
  /** Custom words only. null = Auto (black or white). */
  textColor: TextColor | null;
  clientRequestId: string;
};

const TEMPLATES = new Set(['big-word', 'two-line', 'chest']);

/** Machine-readable reasons create-tee-order refuses an order. No personal data. */
export type OrderErrorCode =
  | 'missing_order'
  | 'invalid_mode'
  | 'missing_recipient'
  | 'invalid_for_whom'
  | 'name_required'
  | 'line1_required'
  | 'city_required'
  | 'postal_code_required'
  | 'size_required'
  | 'us_state_required'
  | 'gift_message_too_long'
  | 'gift_message_required'
  | 'need_by_format'
  | 'need_by_past'
  | 'need_by_too_far'
  | 'unsupported_country'
  | 'quiz_required'
  | 'garment_color_required'
  | 'artwork_required';

export type RecipientField =
  | 'recipient'
  | 'forWhom'
  | 'name'
  | 'line1'
  | 'city'
  | 'postalCode'
  | 'size'
  | 'regionCode'
  | 'country'
  | 'giftMessage'
  | 'needBy';

export type OrderIssue = { code: OrderErrorCode; field: RecipientField | 'mode' | 'quiz' | 'garmentColor' | 'artworkPath' | null; error: string };
export type RecipientIssue = OrderIssue & { field: RecipientField };

export type ParseFailure = { ok: false } & OrderIssue;

export const GIFT_MESSAGE_MAX = 180;
export const MIN_LENGTH = { name: 2, line1: 3, city: 2, postalCode: 3 } as const;

/**
 * Every shipping problem with a recipient, in the order the server checks them.
 * The app runs this same function before Pay, so the device and create-tee-order
 * always agree on what is required.
 */
export function recipientIssues(value: unknown, now: Date = new Date()): RecipientIssue[] {
  if (!value || typeof value !== 'object') {
    return [{ code: 'missing_recipient', field: 'recipient', error: 'Add a shipping address.' }];
  }
  const raw = value as Partial<RecipientInput>;
  const issues: RecipientIssue[] = [];
  const text = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
  if (raw.forWhom !== 'self' && raw.forWhom !== 'gift') {
    issues.push({ code: 'invalid_for_whom', field: 'forWhom', error: 'Say who the tee is for.' });
  }
  if (text(raw.name).length < MIN_LENGTH.name) {
    issues.push({ code: 'name_required', field: 'name', error: raw.forWhom === 'gift' ? 'Add the recipient name.' : 'Add your name.' });
  }
  if (text(raw.line1).length < MIN_LENGTH.line1) issues.push({ code: 'line1_required', field: 'line1', error: 'Add a street address.' });
  if (text(raw.city).length < MIN_LENGTH.city) issues.push({ code: 'city_required', field: 'city', error: 'Add a city.' });
  if (text(raw.postalCode).length < MIN_LENGTH.postalCode) {
    issues.push({ code: 'postal_code_required', field: 'postalCode', error: 'Add a postal code (at least 3 characters).' });
  }
  if (!(SIZES as readonly string[]).includes(raw.size as string)) issues.push({ code: 'size_required', field: 'size', error: 'Pick a size.' });
  const country = text(raw.country).toUpperCase();
  if (country === 'US' && !text(raw.regionCode)) issues.push({ code: 'us_state_required', field: 'regionCode', error: 'Add a US state, like NY or CA.' });
  const giftMessage = text(raw.giftMessage);
  if (giftMessage.length > GIFT_MESSAGE_MAX) {
    issues.push({ code: 'gift_message_too_long', field: 'giftMessage', error: `Keep the gift message under ${GIFT_MESSAGE_MAX} characters.` });
  }
  if (raw.forWhom === 'gift' && giftMessage.length === 0) {
    issues.push({ code: 'gift_message_required', field: 'giftMessage', error: 'Add a gift message. It goes in the box, the price does not.' });
  }
  if (raw.needBy) {
    const needBy = String(raw.needBy);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(needBy)) {
      issues.push({ code: 'need_by_format', field: 'needBy', error: 'Use a need-by date like 2026-12-20.' });
    } else {
      const day = new Date(`${needBy}T00:00:00Z`);
      const start = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
      if (Number.isNaN(day.getTime())) {
        issues.push({ code: 'need_by_format', field: 'needBy', error: 'Use a need-by date like 2026-12-20.' });
      } else if (day.getTime() < start) {
        issues.push({ code: 'need_by_past', field: 'needBy', error: 'The need-by date is in the past.' });
      } else if (day.getTime() > start + 365 * 24 * 60 * 60 * 1000) {
        issues.push({ code: 'need_by_too_far', field: 'needBy', error: 'Pick a need-by date within a year.' });
      }
    }
  }
  if (!shopForCountry(country)) {
    issues.push({ code: 'unsupported_country', field: 'country', error: 'We ship to the EU and the United States only.' });
  }
  return issues;
}

function fail(code: OrderErrorCode, field: OrderIssue['field'], error: string): ParseFailure {
  return { ok: false, code, field, error };
}

export function parseCreateOrder(body: unknown, userId: string): { ok: true; value: NormalizedOrder } | ParseFailure {
  if (!body || typeof body !== 'object') return fail('missing_order', null, 'Missing order.');
  const raw = body as Record<string, unknown>;
  const mode = raw.mode === 'surprise' || raw.mode === 'custom' ? raw.mode : null;
  if (!mode) return fail('invalid_mode', 'mode', 'Choose surprise or custom.');

  const recipient = parseRecipient(raw.recipient);
  if (!recipient.ok) return recipient;
  const shop = shopForCountry(recipient.value.country);
  if (!shop) return fail('unsupported_country', 'country', 'We ship to the EU and the United States only.');

  // Shipping is the flat rate here. The checkout function may replace it with a
  // Gelato quote before payment; the device cannot set the price.
  const trustedShipping = FLAT_SHIPPING[shop.currency];

  let quiz: QuizAnswers | null = null;
  let garmentColor: GarmentColor | null = null;
  let artworkPath: string | null = null;
  let customText: string | null = null;
  let templateId: string | null = null;
  let textColor: TextColor | null = null;

  if (mode === 'surprise') {
    if (!isQuizAnswers(raw.quiz)) return fail('quiz_required', 'quiz', 'Take the style quiz before a surprise tee.');
    quiz = raw.quiz;
  } else {
    const color = typeof raw.garmentColor === 'string' ? raw.garmentColor : '';
    if (!(GARMENT_COLORS as readonly string[]).includes(color)) return fail('garment_color_required', 'garmentColor', 'Pick a tee colour.');
    garmentColor = color as GarmentColor;
    const path = typeof raw.artworkPath === 'string' ? raw.artworkPath : '';
    const prefix = `${userId}/`;
    if (!path.startsWith(prefix) || path.includes('..')) {
      return fail('artwork_required', 'artworkPath', 'Upload the artwork before checkout.');
    }
    artworkPath = path;
    customText = typeof raw.customText === 'string' ? raw.customText.slice(0, 80) : null;
    templateId = typeof raw.templateId === 'string' && TEMPLATES.has(raw.templateId) ? raw.templateId : null;
    // Older apps send no textColor: that is Auto. An unreadable colour is stored as Auto too,
    // which is what the app prints in that case.
    textColor = templateId ? storedTextColor(garmentColor, parseTextColor(raw.textColor)) : null;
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
      textColor,
      clientRequestId,
    },
  };
}

function parseRecipient(value: unknown): { ok: true; value: RecipientInput } | ParseFailure {
  const issues = recipientIssues(value);
  // Country support is reported by parseCreateOrder after the recipient checks.
  const first = issues.find((issue) => issue.code !== 'unsupported_country');
  if (first) return { ok: false, ...first };
  const raw = value as RecipientInput;
  const name = (raw.name ?? '').trim();
  const line1 = (raw.line1 ?? '').trim();
  const city = (raw.city ?? '').trim();
  const postalCode = (raw.postalCode ?? '').trim();
  const country = (raw.country ?? '').trim().toUpperCase();
  const giftMessage = (raw.giftMessage ?? '').trim();
  const needBy = raw.needBy ? raw.needBy : null;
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
  /** Added in migration 20261212200000; missing on rows read with the older column list. */
  text_color?: string | null;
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
  textColor: string | null;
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

/** The public columns plus text_color. Needs migration 20261212200000; the app falls back to PUBLIC_ORDER_COLUMNS without it. */
export const PUBLIC_ORDER_COLUMNS_WITH_TEXT_COLOR = PUBLIC_ORDER_COLUMNS + ', text_color';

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
    textColor: sealed ? null : (row.text_color ?? null),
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
