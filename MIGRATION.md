# Moving SURPRISE tee off Emergent

The branch this was built from, `conflict_251225_1342`, is an Emergent export (2 December 2026): an Expo app, a FastAPI + Mongo API, and a small Next site for a **monthly** US tee club. v1 is not that product.

v1 sells **one tee at a time**, either:

- a sealed surprise matched to a six-step style quiz (guest quiz, account required to save the profile and pay), or
- a custom tee (PNG/SVG upload or a text template, live mockup, no AI images).

Shipping is the EU (euros) and the US (dollars). Payments are Stripe one-off Checkout, which is allowed for physical goods. Printing goes through a provider interface; Gelato is the implementation, Printful is the swap.

The Birthday Calendar move (`redlerz/Birthday-buddy`, branch `off-emergent`) kept a small API on Railway because that app needed a long-running Python process. This one does not. The API is Supabase Edge Functions on a new project, `ysufoybtedggytbxpgav` (eu-west-3, `https://ysufoybtedggytbxpgav.supabase.co`). The old Lovable project `lvdvcnnvmxupdragddhe` is not used.

## What was removed

- `.emergent/`
- `backend/server.py` and `requirements.txt` (FastAPI, Motor/Mongo, Emergent-style JWT stack, in-memory subscription plans)
- The app’s `EXPO_PUBLIC_BACKEND_URL` client, subscription and gift-plan screens, and the Tawk webview
- `@stripe/stripe-react-native` (hosted Checkout does not need it) and `react-native-webview`
- The onboarding line “Join thousands getting monthly surprises”
- The website line “Join thousands of happy subscribers…”

No Emergent-hosted URL, Emergent JWT, or webview Google login remains. Google Sign-In on Android uses `@react-native-google-signin/google-signin` and `supabase.auth.signInWithIdToken`. Email uses Supabase email/password. The web export uses the normal Google OAuth redirect, not an in-app webview.

## What was kept

- Expo SDK 54, package `com.surprisetee.app`, scheme `surprisetee`, dark/pink UI
- EAS profiles that produce an Android App Bundle for production

The database is only the v1 schema on `ysufoybtedggytbxpgav`: `style_profiles`, `catalog_designs`, `tee_orders`, `print_events`, `deletion_requests`, and Storage bucket `artwork`. There is no dependency on Lovable tables (`profiles`, `subscriptions`, `blog_posts`, `orders`) or on `create-checkout`, `check-subscription`, and `customer-portal`. Migration `20261202120000_v1_one_off.sql` is applied and all 8 functions are deployed. Surprise buyers can select an order but cannot select `design_id` or `design_title`. The catalog is not imported by the app, so the print name is not in the JS bundle.

## Secrets in the export

Searched the 2 December export for live keys, connection strings, and private keys.

- No `.env` files were committed.
- The only key-like string was `sk_test_placeholder` in the removed `backend/server.py`. It is not a Stripe key.
- Nothing from this repo needs rotating **because it was committed**.

If a live Stripe, Mongo, or Emergent key was typed into the Emergent hosting panel and never committed, rotate it there anyway. This git history does not contain it.

## Env vars

See [SETUP.md](SETUP.md) for the full table and the commands. Short version:

App (public): `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`, `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`.

Functions (secret): `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `GELATO_API_KEY`, `GELATO_WEBHOOK_SECRET`, optional `GELATO_PRODUCT_UIDS`, `PRINT_PROVIDER`, optional Printful vars, `ALLOW_MOCK_CHECKOUT`.

Google Cloud needs a web client plus two Android clients (upload-key SHA-1 and Play app-signing SHA-1), package `com.surprisetee.app`.

## What is mocked when keys are missing

| Missing | Behaviour |
|---|---|
| Both Supabase public env vars | The app runs **demo mode** on the device. Quiz, both flows, and sandbox pay work. A banner says so. Accounts are not on the server. |
| Supabase set, Stripe key empty or still the placeholder | `create-tee-checkout` returns `mode: "mock"`. The app calls `confirm-mock-payment`. |
| `GELATO_API_KEY` empty, or `PRINT_PROVIDER=mock` | Orders are marked in production with tracking `SANDBOX-…`. Nothing is printed. |
| Catalog `print_file_url` null while Gelato **is** configured | The order stays `paid` and `provider_error` explains that the print file is missing. |

Domain rules (quiz match, prices, artwork DPI, gift payload, sealed order DTO) are covered by `npm run test:domain`.

## What you still have to do

The checklist in SETUP.md. Migration and the 8 functions are already on `ysufoybtedggytbxpgav`. Still open: enable Email and Google auth on that project, Stripe and Gelato secrets, Google OAuth clients, upload-key reset, `eas init`, versionCode above whatever Play already has, AAB to internal testing, print files on the 12 catalog rows, real Gelato product UIDs.

## What the website still needs

`website/` in this repo is not the live Lovable site. This change only:

- softens the false “thousands of subscribers” line,
- adds `/delete-account` (in-app steps, what is deleted, what is kept, a request form),
- links it from the footer and the privacy page,
- adds a note on the terms page that the monthly plans are the old club.

The live Lovable site still sells the monthly club and still calls `create-checkout` / `check-subscription` / `customer-portal`. Before v1 is the public product, that site needs to:

1. Publish `https://surprisetee.com/delete-account` (copy `website/src/app/delete-account/`) and put that URL in Play Console → Data deletion. The form already posts to `https://ysufoybtedggytbxpgav.supabase.co/functions/v1/request-account-deletion` with the public anon key.
2. Stop describing a monthly subscription, the old prices, and any subscriber or star-rating claims. The 2 December export did **not** contain the strings “10K” or “4.9”. The closest claim was “thousands of subscribers”, which is removed here.
3. v1 does not read the old Lovable `subscriptions` rows. Those stay on the inaccessible project.
4. Rewrite privacy and terms so they match one-off tees, Gelato as the printer, and the deletion behaviour above. This repo only adds a short correction on top of the old pages.

## Play upload key

Because App Signing is on, reset the upload key in Play Console and let `eas credentials` create a new keystore on the `redlerz` account. Do not reuse an Emergent keystore. Both SHA-1s (upload key and Play app signing key) need Android OAuth clients or Google Sign-In fails for sideloaded builds, store builds, or both. Steps are in SETUP.md.
