import { adminClient, empty, json, requireUser } from '../_shared/http.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return empty();
  if (req.method !== 'POST') return json({ error: 'POST only.' }, 405);
  try {
    const user = await requireUser(req);
    if (!user) return json({ error: 'Sign in to delete your account.' }, 401);
    const admin = adminClient();
    const { data: files } = await admin.storage.from('artwork').list(user.id);
    if (files?.length) {
      await admin.storage.from('artwork').remove(files.map((file) => `${user.id}/${file.name}`));
    }
    await admin
      .from('tee_orders')
      .update({
        recipient_name: 'Deleted account',
        address_line1: 'redacted',
        address_line2: null,
        city: 'redacted',
        region_code: null,
        postal_code: 'redacted',
        recipient_email: null,
        gift_message: null,
        custom_text: null,
        quiz: null,
        artwork_path: null,
        user_id: null,
      })
      .eq('user_id', user.id);
    await admin.from('style_profiles').delete().eq('user_id', user.id);
    if (user.email) {
      await admin.from('deletion_requests').insert({
        email: user.email,
        source: 'app',
        status: 'completed',
        completed_at: new Date().toISOString(),
        note: 'Deleted in the app.',
      });
    }
    const { error } = await admin.auth.admin.deleteUser(user.id);
    if (error) return json({ error: error.message }, 500);
    return json({ deleted: true });
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : 'Could not delete the account.' }, 500);
  }
});
