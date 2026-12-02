# SURPRISE tee

One-off tees for Android (`com.surprisetee.app`). A guest can take a six-step style quiz, then either buy a sealed surprise tee or a custom print. Accounts, orders, and files live in the existing Supabase project `lvdvcnnvmxupdragddhe`. Stripe takes the payment. Gelato (or, later, Printful) prints the shirt.

This tree no longer depends on Emergent.

- App: `frontend/`
- Database and edge functions: `supabase/`
- Marketing site (not the live Lovable site): `website/`
- How to configure and ship: [SETUP.md](SETUP.md)
- What changed in the move off Emergent: [MIGRATION.md](MIGRATION.md)
