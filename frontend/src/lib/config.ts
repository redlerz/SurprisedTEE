/** Public project defaults. The anon key is the Supabase public client key, not a secret. */
const DEFAULT_SUPABASE_URL = 'https://ysufoybtedggytbxpgav.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlzdWZveWJ0ZWRnZ3l0YnhwZ2F2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxOTcxMTYsImV4cCI6MjExMTc3MzExNn0.xVd5Wjn4zZS7-wjDJb7HOLrRiL0-lIMtPVf9fckqt8c';

export const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || DEFAULT_SUPABASE_URL;
export const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_ANON_KEY;
export const googleWebClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ?? '';

/** PostHog project key. Public by design (phc_...), safe in client code. Empty key turns analytics off. */
export const posthogKey = process.env.EXPO_PUBLIC_POSTHOG_KEY ?? '';
export const posthogHost = process.env.EXPO_PUBLIC_POSTHOG_HOST || 'https://us.i.posthog.com';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export function requestId(): string {
  const cryptoRef = globalThis.crypto;
  if (cryptoRef?.randomUUID) return cryptoRef.randomUUID();
  return `req-${Date.now().toString(16)}-${Math.random().toString(16).slice(2, 10)}`;
}
