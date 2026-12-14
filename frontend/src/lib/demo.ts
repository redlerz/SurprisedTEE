import AsyncStorage from '@react-native-async-storage/async-storage';
import { parseCreateOrder, toPublicOrder, type OrderRow, type PublicOrder } from '../../../supabase/functions/_shared/orderModel.ts';
import type { StyleProfile } from '../../../supabase/functions/_shared/types.ts';
import { t } from '../i18n';
import { serverMessage } from '../i18n/errors';

const USER_KEY = 'st:demo-user';
const ORDERS_KEY = 'st:demo-orders';
const PROFILE_KEY = 'st:demo-profile';

export type DemoUser = { id: string; email: string; name: string };

type StoredOrder = OrderRow & { client_request_id: string };

async function readOrders(): Promise<StoredOrder[]> {
  const raw = await AsyncStorage.getItem(ORDERS_KEY);
  return raw ? (JSON.parse(raw) as StoredOrder[]) : [];
}

async function writeOrders(orders: StoredOrder[]) {
  await AsyncStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
}

export async function demoUser(): Promise<DemoUser | null> {
  const raw = await AsyncStorage.getItem(USER_KEY);
  return raw ? (JSON.parse(raw) as DemoUser) : null;
}

export async function demoSignUp(email: string, name: string): Promise<DemoUser> {
  const user = { id: `demo-${email.trim().toLowerCase()}`, email: email.trim().toLowerCase(), name };
  await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
  return user;
}

export async function demoSignOut() {
  await AsyncStorage.removeItem(USER_KEY);
}

export async function demoSaveProfile(profile: StyleProfile) {
  await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
}

export async function demoLoadProfile(): Promise<StyleProfile | null> {
  const raw = await AsyncStorage.getItem(PROFILE_KEY);
  return raw ? (JSON.parse(raw) as StyleProfile) : null;
}

export async function demoCreateOrder(body: unknown): Promise<PublicOrder> {
  const user = await demoUser();
  if (!user) throw new Error(t('err.not_signed_in'));
  const parsed = parseCreateOrder(body, user.id);
  if (!parsed.ok) throw new Error(serverMessage({ error: parsed.error, code: parsed.code }, null));
  const orders = await readOrders();
  const existing = orders.find((order) => order.client_request_id === parsed.value.clientRequestId);
  if (existing) return toPublicOrder(existing);
  const now = new Date().toISOString();
  const row: StoredOrder = {
    id: parsed.value.clientRequestId,
    user_id: user.id,
    client_request_id: parsed.value.clientRequestId,
    mode: parsed.value.mode,
    status: 'pending_payment',
    currency: parsed.value.currency,
    ship_region: parsed.value.shipRegion,
    ship_country: parsed.value.country,
    subtotal_cents: parsed.value.subtotalCents,
    shipping_cents: parsed.value.shippingCents,
    total_cents: parsed.value.totalCents,
    garment_color: parsed.value.mode === 'surprise' ? null : parsed.value.garmentColor,
    size: parsed.value.size,
    for_whom: parsed.value.forWhom,
    recipient_name: parsed.value.recipientName,
    address_line1: parsed.value.line1,
    address_line2: parsed.value.line2,
    city: parsed.value.city,
    region_code: parsed.value.regionCode,
    postal_code: parsed.value.postalCode,
    recipient_email: parsed.value.recipientEmail,
    occasion: parsed.value.occasion,
    need_by: parsed.value.needBy,
    gift_message: parsed.value.giftMessage,
    hide_price: parsed.value.hidePrice,
    design_id: parsed.value.mode === 'surprise' ? 'sealed' : null,
    design_title: null,
    artwork_path: parsed.value.artworkPath,
    custom_text: parsed.value.customText,
    template_id: parsed.value.templateId,
    text_color: parsed.value.textColor,
    tracking_number: null,
    tracking_url: null,
    provider: null,
    provider_status: null,
    provider_error: null,
    created_at: now,
    updated_at: now,
    paid_at: null,
    shipped_at: null,
  };
  orders.unshift(row);
  await writeOrders(orders);
  return toPublicOrder(row);
}

export async function demoPay(orderId: string): Promise<PublicOrder> {
  const user = await demoUser();
  const orders = await readOrders();
  const row = orders.find((order) => order.id === orderId && order.user_id === user?.id);
  if (!row) throw new Error(t('err.orderNotFound'));
  row.status = 'in_production';
  row.paid_at = new Date().toISOString();
  row.provider = 'mock';
  row.provider_status = 'sandbox';
  row.tracking_number = `SANDBOX-${row.id.slice(0, 8).toUpperCase()}`;
  row.provider_error = null;
  await writeOrders(orders);
  return toPublicOrder(row);
}

export async function demoList(): Promise<PublicOrder[]> {
  const user = await demoUser();
  const orders = await readOrders();
  return orders.filter((order) => order.user_id === user?.id).map((order) => toPublicOrder(order));
}

export async function demoGet(id: string): Promise<PublicOrder | null> {
  const orders = await demoList();
  return orders.find((order) => order.id === id) ?? null;
}

export async function demoDeleteAccount() {
  const user = await demoUser();
  const orders = await readOrders();
  await writeOrders(
    orders.map((order) =>
      order.user_id === user?.id
        ? {
            ...order,
            user_id: null,
            recipient_name: 'Deleted account',
            address_line1: 'redacted',
            city: 'redacted',
            postal_code: 'redacted',
            gift_message: null,
          }
        : order,
    ),
  );
  await AsyncStorage.multiRemove([USER_KEY, PROFILE_KEY]);
}
