import { adminClient, empty, json } from '../_shared/http.ts';

const MESSAGE =
  'If an account uses this email, we delete it within 30 days. Opening the app and choosing Profile → Delete account removes it immediately.';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return empty();
  if (req.method !== 'POST') return json({ error: 'POST only.' }, 405);
  try {
    const body = await req.json();
    const email = String(body.email ?? '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: 'Enter the email on the account.' }, 400);
    const admin = adminClient();
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { count } = await admin
      .from('deletion_requests')
      .select('id', { count: 'exact', head: true })
      .eq('email', email)
      .gte('created_at', since);
    if ((count ?? 0) < 3) {
      await admin.from('deletion_requests').insert({ email, source: 'web', status: 'pending' });
    }
    return json({ ok: true, message: MESSAGE });
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : 'Could not record the request.' }, 500);
  }
});
