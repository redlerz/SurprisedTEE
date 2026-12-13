import { isSupabaseConfigured, requestId } from './config';
import {
  demoCreateOrder,
  demoDeleteAccount,
  demoGet,
  demoList,
  demoLoadProfile,
  demoPay,
  demoSaveProfile,
} from './demo';
import { supabase } from './supabase';
import { failureProps, type EventProps } from './checkoutFlow';
import { t } from '../i18n';
import { serverMessage } from '../i18n/errors';
import { PUBLIC_ORDER_COLUMNS, PUBLIC_ORDER_COLUMNS_WITH_TEXT_COLOR, toPublicOrder, type PublicOrder } from '../../../supabase/functions/_shared/orderModel.ts';
import type { StyleProfile } from '../../../supabase/functions/_shared/types.ts';

/** An error from one of our edge functions, with the server's own message and code. */
export class ApiError extends Error {
  status: number | null;
  code: string | null;
  field: string | null;
  fn: string;
  /** Extra non-personal detail for analytics, e.g. what the Stripe browser returned. */
  detail: string | null;
  constructor(message: string, opts: { status?: number | null; code?: string | null; field?: string | null; fn: string; detail?: string | null }) {
    super(message);
    this.name = 'ApiError';
    this.status = opts.status ?? null;
    this.code = opts.code ?? null;
    this.field = opts.field ?? null;
    this.fn = opts.fn;
    this.detail = opts.detail ?? null;
  }
}

type ErrorPayload = { error?: unknown; code?: unknown; field?: unknown };
type ResponseLike = { status?: number; clone?: () => ResponseLike; json?: () => Promise<unknown>; text?: () => Promise<string> };

async function readErrorBody(context: ResponseLike | undefined): Promise<ErrorPayload | null> {
  if (!context) return null;
  let text: string | null = null;
  try {
    const source = typeof context.clone === 'function' ? context.clone() : context;
    if (typeof source.text === 'function') text = await source.text();
    else if (typeof source.json === 'function') return (await source.json()) as ErrorPayload;
  } catch {
    return null;
  }
  if (!text) return null;
  try {
    return JSON.parse(text) as ErrorPayload;
  } catch {
    return { error: text.slice(0, 200) };
  }
}

async function invoke<T>(name: string, body: unknown): Promise<T> {
  if (!supabase) throw new Error(t('err.notConfigured'));
  const { data, error } = await supabase.functions.invoke(name, { body: body as Record<string, unknown> });
  if (error) {
    const context = (error as { context?: ResponseLike }).context;
    const status = typeof context?.status === 'number' ? context.status : null;
    const payload = await readErrorBody(context);
    // Known codes and messages are shown in the app's language; anything else keeps the server's text.
    const message = serverMessage(payload, status);
    throw new ApiError(message, {
      fn: name,
      status,
      code: typeof payload?.code === 'string' ? payload.code : status ? null : 'network_error',
      field: typeof payload?.field === 'string' ? payload.field : null,
    });
  }
  if (data && typeof data === 'object' && 'error' in data && data.error) {
    const payload = data as ErrorPayload;
    throw new ApiError(serverMessage(payload, 200), {
      fn: name,
      status: 200,
      code: typeof payload.code === 'string' ? payload.code : null,
      field: typeof payload.field === 'string' ? payload.field : null,
    });
  }
  return data as T;
}

/** A short, non-personal reason for analytics. Server codes are static strings. */
export function failureReason(err: unknown): EventProps {
  if (err instanceof ApiError) {
    return failureProps({
      status: err.status,
      reason: err.code ?? `${err.fn}_error`,
      step: err.fn,
      detail: err.detail,
      errorName: err.name,
      rawCode: err.code,
      message: err.message,
    });
  }
  const raw = err as { name?: unknown; code?: unknown; message?: unknown } | null;
  return failureProps({
    status: null,
    reason: 'client_error',
    step: 'app',
    errorName: typeof raw?.name === 'string' ? raw.name : null,
    rawCode: typeof raw?.code === 'string' ? raw.code : null,
    message: raw?.message,
  });
}

export async function saveProfile(profile: StyleProfile): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    await demoSaveProfile(profile);
    return;
  }
  const { data, error: userError } = await supabase.auth.getUser();
  if (userError || !data.user) throw new Error(t('err.signInToSaveProfile'));
  const { error } = await supabase.from('style_profiles').upsert({
    user_id: data.user.id,
    colours: profile.colours,
    vibe: profile.vibe,
    avoid: profile.avoid,
    occasion: profile.occasion,
    boldness: profile.boldness,
    fit: profile.fit,
    title: profile.title,
    summary: profile.summary,
  });
  if (error) throw new Error(error.message);
}

export async function loadProfile(): Promise<StyleProfile | null> {
  if (!isSupabaseConfigured || !supabase) return demoLoadProfile();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return null;
  const { data, error } = await supabase.from('style_profiles').select('*').eq('user_id', userData.user.id).maybeSingle();
  if (error || !data) return null;
  return {
    colours: data.colours,
    vibe: data.vibe,
    avoid: data.avoid,
    occasion: data.occasion,
    boldness: data.boldness,
    fit: data.fit,
    title: data.title,
    summary: data.summary,
  };
}

export async function uploadArtwork(bytes: Uint8Array, contentType: string, extension: string): Promise<string> {
  if (!supabase) throw new Error(t('err.notConfigured'));
  const { data, error: userError } = await supabase.auth.getUser();
  if (userError || !data.user) throw new Error(t('err.signInToUpload'));
  const path = `${data.user.id}/${requestId()}.${extension}`;
  const { error } = await supabase.storage.from('artwork').upload(path, bytes, { contentType, upsert: false });
  if (error) throw new Error(error.message);
  return path;
}

export async function createOrder(body: unknown): Promise<PublicOrder> {
  if (!isSupabaseConfigured) return demoCreateOrder(body);
  const data = await invoke<{ order: PublicOrder }>('create-tee-order', body);
  return data.order;
}

export async function startCheckout(orderId: string): Promise<{ mode: 'mock' | 'stripe'; url?: string; order: PublicOrder }> {
  if (!isSupabaseConfigured) {
    const order = (await demoList()).find((item) => item.id === orderId);
    if (!order) throw new Error(t('err.orderNotFound'));
    return { mode: 'mock', order };
  }
  return invoke('create-tee-checkout', { orderId });
}

export async function confirmMock(orderId: string): Promise<PublicOrder> {
  if (!isSupabaseConfigured) return demoPay(orderId);
  const data = await invoke<{ order: PublicOrder }>('confirm-mock-payment', { orderId });
  return data.order;
}

type QueryResult = { data: unknown; error: { message: string; code?: string } | null };

/**
 * Reads orders with text_color, and without it if the database does not have that column yet
 * (migration 20261212200000 not applied: 42703 undefined column, 42501 no column grant).
 */
async function withTextColorFallback<T extends QueryResult>(run: (columns: string) => PromiseLike<T>): Promise<T> {
  const first = await run(PUBLIC_ORDER_COLUMNS_WITH_TEXT_COLOR);
  if (!first.error) return first;
  const code = first.error.code ?? '';
  const missingColumn = code === '42703' || code === '42501' || /text_color/.test(first.error.message);
  return missingColumn ? run(PUBLIC_ORDER_COLUMNS) : first;
}

export async function listOrders(): Promise<PublicOrder[]> {
  if (!isSupabaseConfigured || !supabase) return demoList();
  const client = supabase;
  const { data, error } = await withTextColorFallback((columns) =>
    client.from('tee_orders').select(columns).order('created_at', { ascending: false }),
  );
  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => toPublicOrder(row as never));
}

export async function getOrder(id: string): Promise<PublicOrder | null> {
  if (!isSupabaseConfigured || !supabase) return demoGet(id);
  const client = supabase;
  const { data, error } = await withTextColorFallback((columns) => client.from('tee_orders').select(columns).eq('id', id).maybeSingle());
  if (error) throw new Error(error.message);
  return data ? toPublicOrder(data as never) : null;
}

export async function deleteAccount(): Promise<void> {
  if (!isSupabaseConfigured) {
    await demoDeleteAccount();
    return;
  }
  await invoke('delete-account', {});
}
