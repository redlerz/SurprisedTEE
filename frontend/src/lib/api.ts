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
import { PUBLIC_ORDER_COLUMNS, toPublicOrder, type PublicOrder } from '../../../supabase/functions/_shared/orderModel.ts';
import type { StyleProfile } from '../../../supabase/functions/_shared/types.ts';

/** An error from one of our edge functions, with the server's own message and code. */
export class ApiError extends Error {
  status: number | null;
  code: string | null;
  field: string | null;
  fn: string;
  constructor(message: string, opts: { status?: number | null; code?: string | null; field?: string | null; fn: string }) {
    super(message);
    this.name = 'ApiError';
    this.status = opts.status ?? null;
    this.code = opts.code ?? null;
    this.field = opts.field ?? null;
    this.fn = opts.fn;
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
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.functions.invoke(name, { body: body as Record<string, unknown> });
  if (error) {
    const context = (error as { context?: ResponseLike }).context;
    const status = typeof context?.status === 'number' ? context.status : null;
    const payload = await readErrorBody(context);
    const message =
      typeof payload?.error === 'string' && payload.error
        ? payload.error
        : status
          ? `The server could not take the order (error ${status}). Please try again.`
          : 'Could not reach the server. Check your connection and try again.';
    throw new ApiError(message, {
      fn: name,
      status,
      code: typeof payload?.code === 'string' ? payload.code : status ? null : 'network_error',
      field: typeof payload?.field === 'string' ? payload.field : null,
    });
  }
  if (data && typeof data === 'object' && 'error' in data && data.error) {
    const payload = data as ErrorPayload;
    throw new ApiError(String(payload.error), {
      fn: name,
      status: 200,
      code: typeof payload.code === 'string' ? payload.code : null,
      field: typeof payload.field === 'string' ? payload.field : null,
    });
  }
  return data as T;
}

/** A short, non-personal reason for analytics. Server codes are static strings. */
export function failureReason(err: unknown): { status: number | null; reason: string; step: string } {
  if (err instanceof ApiError) {
    return { status: err.status, reason: err.code ?? `${err.fn}_error`, step: err.fn };
  }
  return { status: null, reason: 'client_error', step: 'app' };
}

export async function saveProfile(profile: StyleProfile): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    await demoSaveProfile(profile);
    return;
  }
  const { data, error: userError } = await supabase.auth.getUser();
  if (userError || !data.user) throw new Error('Sign in to save your style profile.');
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
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error: userError } = await supabase.auth.getUser();
  if (userError || !data.user) throw new Error('Sign in before uploading artwork.');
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
    if (!order) throw new Error('Order not found.');
    return { mode: 'mock', order };
  }
  return invoke('create-tee-checkout', { orderId });
}

export async function confirmMock(orderId: string): Promise<PublicOrder> {
  if (!isSupabaseConfigured) return demoPay(orderId);
  const data = await invoke<{ order: PublicOrder }>('confirm-mock-payment', { orderId });
  return data.order;
}

export async function listOrders(): Promise<PublicOrder[]> {
  if (!isSupabaseConfigured || !supabase) return demoList();
  const { data, error } = await supabase
    .from('tee_orders')
    .select(PUBLIC_ORDER_COLUMNS)
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => toPublicOrder(row as never));
}

export async function getOrder(id: string): Promise<PublicOrder | null> {
  if (!isSupabaseConfigured || !supabase) return demoGet(id);
  const { data, error } = await supabase.from('tee_orders').select(PUBLIC_ORDER_COLUMNS).eq('id', id).maybeSingle();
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
