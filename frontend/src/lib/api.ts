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

async function invoke<T>(name: string, body: unknown): Promise<T> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.functions.invoke(name, { body: body as Record<string, unknown> });
  if (error) {
    const context = (error as { context?: { json?: () => Promise<{ error?: string }> } }).context;
    let message = error.message;
    try {
      const payload = await context?.json?.();
      if (payload?.error) message = payload.error;
    } catch {
      // The function returned a non-JSON error body.
    }
    throw new Error(message);
  }
  if (data && typeof data === 'object' && 'error' in data && data.error) {
    throw new Error(String(data.error));
  }
  return data as T;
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
