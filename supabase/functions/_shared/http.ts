import { createClient, type SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

export const corsHeaders: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-webhook-secret, stripe-signature',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

export function empty(): Response {
  return new Response('ok', { headers: corsHeaders });
}

export function adminClient(): SupabaseClient {
  const url = Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !key) throw new Error('Supabase service role is not configured.');
  return createClient(url, key, { auth: { persistSession: false } });
}

export async function requireUser(req: Request): Promise<{ id: string; email: string | null } | null> {
  const url = Deno.env.get('SUPABASE_URL');
  const anon = Deno.env.get('SUPABASE_ANON_KEY');
  const auth = req.headers.get('Authorization') ?? '';
  if (!url || !anon || !auth.toLowerCase().startsWith('bearer ')) return null;
  const client = createClient(url, anon, {
    global: { headers: { Authorization: auth } },
    auth: { persistSession: false },
  });
  const { data, error } = await client.auth.getUser();
  if (error || !data.user) return null;
  return { id: data.user.id, email: data.user.email ?? null };
}

export function mockCheckoutAllowed(): boolean {
  if (Deno.env.get('ALLOW_MOCK_CHECKOUT') === 'true') return true;
  const key = Deno.env.get('STRIPE_SECRET_KEY') ?? '';
  return key === '' || key.includes('placeholder');
}

export function providerEnv() {
  return {
    PRINT_PROVIDER: Deno.env.get('PRINT_PROVIDER') ?? '',
    GELATO_API_KEY: Deno.env.get('GELATO_API_KEY') ?? '',
    GELATO_ORDER_TYPE: Deno.env.get('GELATO_ORDER_TYPE') ?? '',
    PRINTFUL_API_KEY: Deno.env.get('PRINTFUL_API_KEY') ?? '',
    PRINTFUL_VARIANT_IDS: Deno.env.get('PRINTFUL_VARIANT_IDS') ?? '',
  };
}

export function safeEqual(a: string, b: string): boolean {
  const aa = new TextEncoder().encode(a);
  const bb = new TextEncoder().encode(b);
  if (aa.length !== bb.length) return false;
  let out = 0;
  for (let i = 0; i < aa.length; i += 1) out |= aa[i] ^ bb[i];
  return out === 0;
}
