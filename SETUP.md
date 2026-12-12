# SETUP

Do these in order. Nothing here belongs in git. The anon key is public (it ships in the app). The service role, Stripe secret, Gelato key, and webhook secrets are not.

Project: Supabase `ysufoybtedggytbxpgav`, region `eu-west-3`, URL `https://ysufoybtedggytbxpgav.supabase.co`.  
This is a new project. v1 does not use the old Lovable project `lvdvcnnvmxupdragddhe`, and it does not read or write that project's `profiles`, `subscriptions`, `blog_posts`, or `orders` tables.  
Package: `com.surprisetee.app`. Expo account: `redlerz` (free plan). Play App Signing is on.

## 1. Secrets to create

| Name | Where it goes | Notes |
|---|---|---|
| `EXPO_PUBLIC_SUPABASE_URL` | already in `eas.json` and the app default | `https://ysufoybtedggytbxpgav.supabase.co` |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | already in `eas.json` and the app default | Public anon key. Safe in the client. |
| `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` | EAS env + `frontend/.env` | Web client id, `….apps.googleusercontent.com`. Not a secret. |
| `STRIPE_SECRET_KEY` | `supabase secrets set` | `sk_test_…` until you are ready to charge real cards |
| `STRIPE_WEBHOOK_SECRET` | `supabase secrets set` | `whsec_…` from the webhook endpoint below |
| `GELATO_API_KEY` | `supabase secrets set` | Gelato dashboard → API. Leave unset to keep the mock printer. |
| `GELATO_WEBHOOK_SECRET` | `supabase secrets set` | A long random string you also configure on the Gelato webhook |
| `GELATO_PRODUCT_UIDS` | `supabase secrets set` | Optional JSON, keys like `"black\|M"`, values are real product UIDs |
| `PRINT_PROVIDER` | `supabase secrets set` | `gelato` (default when a key exists), `printful`, or `mock` |
| `PRINTFUL_API_KEY` | `supabase secrets set` | Only if you switch providers |
| `PRINTFUL_VARIANT_IDS` | `supabase secrets set` | JSON keyed `"black\|M"` → Printful variant id |
| `ALLOW_MOCK_CHECKOUT` | `supabase secrets set` | `true` only in test. A real Stripe key turns the sandbox pay button off unless this is `true`. |
| `NEXT_PUBLIC_SUPABASE_URL` | optional website override | Defaults to `https://ysufoybtedggytbxpgav.supabase.co` in the deletion form |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | optional website override | Defaults to the same public anon key |

`SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` are injected into Edge Functions. Do not paste the service role into the app.

EAS (run inside `frontend/`):

```bash
eas secret:create --name EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID --value '…apps.googleusercontent.com' --scope project
```

The Supabase URL and anon key are already in `eas.json` for development, preview, and production. They are also the defaults in `frontend/src/lib/config.ts`.

`eas.json` preview and production env do not include `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`. Set that variable (the `eas secret:create` command above, or an EAS environment variable on those profiles) before the production build. Without it, the native Google sign-in has no web client id.

Supabase:

```bash
supabase login
supabase link --project-ref ysufoybtedggytbxpgav
supabase secrets set \
  STRIPE_SECRET_KEY=sk_test_… \
  STRIPE_WEBHOOK_SECRET=whsec_… \
  GELATO_API_KEY=… \
  GELATO_WEBHOOK_SECRET=… \
  PRINT_PROVIDER=gelato \
  ALLOW_MOCK_CHECKOUT=false
```

Leave `GELATO_API_KEY` unset until the product UIDs are confirmed. The function then uses the mock printer and will not charge Gelato.

## 2. Google OAuth

In Google Cloud Console, one project (for example `SURPRISE tee`):

1. OAuth consent screen: External, app name SURPRISE tee, support email yours. Scopes stay at email, profile, openid. Publish it, or only test users can sign in.
2. **Web** client. Copy the client id into `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`. No redirect URI is required for the native Android flow. For Expo web testing, add the dev origin (for example `http://localhost:8081`).
3. **Android** client, package `com.surprisetee.app`, SHA-1 of the **upload key** you create in step 5.
4. Second **Android** client, same package, SHA-1 of the **Play app signing key** (Play Console → Test and release → App integrity → App signing → App signing key certificate).

On project `ysufoybtedggytbxpgav`, Authentication → Providers: **turn Email on and turn Google on**. A new project has them off until you do this. For Google, paste the web client id and the web client secret. For a first internal test you can turn off “Confirm email”; turn it back on before production.

Authentication → URL configuration: add `surprisetee://` is not a Supabase redirect. Native Google uses `signInWithIdToken` and does not need a redirect. Add the website origin if you test Google on the web export.

## 3. Database and functions

Already done on `ysufoybtedggytbxpgav`:

- Migration `20261202120000_v1_one_off.sql` is applied. It created `style_profiles`, `catalog_designs` (12 seeded prints, `print_file_url` null), `tee_orders`, `print_events`, `deletion_requests`, and the private Storage bucket `artwork`.
- All 8 edge functions are deployed: `create-tee-order`, `create-tee-checkout`, `confirm-mock-payment`, `stripe-tee-webhook`, `gelato-webhook`, `delete-account`, `request-account-deletion`, `checkout-return`.

Do not point the app at `lvdvcnnvmxupdragddhe`. This project has no Lovable tables and no subscription functions to preserve. Re-run `supabase db push` or `supabase functions deploy` only when the SQL or function source changes.

`config.toml` turns JWT checks off for the Stripe webhook, the Gelato webhook, the public deletion request, and the checkout return page.

## 4. Stripe (test mode)

1. Developers → Webhooks → add `https://ysufoybtedggytbxpgav.supabase.co/functions/v1/stripe-tee-webhook`.
2. Event: `checkout.session.completed`.
3. Put the signing secret in `STRIPE_WEBHOOK_SECRET`.
4. Use a test card (`4242…`) once `STRIPE_SECRET_KEY` is a test key. Checkout is a one-off payment for physical goods, opened in the browser and returned to the app via `checkout-return`.

With no Stripe key, the app shows **Pay in sandbox** and `confirm-mock-payment` marks the order paid. Set `ALLOW_MOCK_CHECKOUT=false` before real charges.

## 5. Gelato

Done on 2026-12-03:

1. **Product.** Next Level 3600 unisex crewneck, Gelato quality `classic`, front print only (`gpr_4-0`). The code builds the UID from the app colour and size, for example `apparel_product_gca_t-shirt_gsc_crewneck_gcu_unisex_gqa_classic_gsi_m_gco_black_gpr_4-0_next-level_3600`. Colours map `navy` to `midnight-navy`, `forest` to `forest-green`, `pink` to `light-pink`. All 36 colour and size UIDs exist in the Gelato catalog. **Sizes are S to 3XL: Gelato has no XS in any classic unisex crewneck, so XS was removed from the app.** `GELATO_PRODUCT_UIDS` is optional and only overrides this.
2. **Print files.** The 12 starter designs are in the public bucket `catalog-prints` and every `catalog_designs.print_file_url` is set. Source and generator: `backend/print-designs/`.
3. **Webhook.** Gelato has no API for webhooks. In the Gelato dashboard: Developer, Webhooks, Add webhook. URL `https://ysufoybtedggytbxpgav.supabase.co/functions/v1/gelato-webhook?secret=YOUR_GELATO_WEBHOOK_SECRET`, method POST, event `order_status_updated`, no authorization header. The handler reads Gelato's real payload (`id`, `orderReferenceId`, `fulfillmentStatus`, `items[].fulfillments[].trackingCode/trackingUrl`).
4. **Draft mode.** The secret `GELATO_ORDER_TYPE=draft` makes every order go to Gelato as a draft: nothing is printed and nothing is charged. It is on now, because Stripe is still in test mode and a test card would otherwise create real print orders. **Before go-live, run `supabase secrets unset GELATO_ORDER_TYPE` (together with switching to the live Stripe key).** Gelato also needs a payment method on the account before real orders are accepted.
5. Gift orders put the message in order metadata (`giftMessage`) and `hideRetailPrice=true`. The retail price is never sent to Gelato. Confirm in the Gelato dashboard that the customer slip does not show a price. A packing-slip PDF is not generated in v1.
6. To switch to Printful later, set `PRINT_PROVIDER=printful`, `PRINTFUL_API_KEY`, and `PRINTFUL_VARIANT_IDS`. The app does not change.

Flat shipping is charged: €6.90 in the EU, $7.90 in the US. Gelato's quote for a country-only address has no shipping price, so the flat rate always applies. Tee prices: surprise €34 / $39, custom €39 / $44. Currency follows the ship-to country. The UK is not in v1.

## 6. Upload key and the Android App Bundle

Emergent’s keystore is not required. Play App Signing is already on, so Google can replace the upload key.

1. Play Console → Test and release → App integrity → App signing → **Request upload key reset**.
2. On the `redlerz` Expo account, from `frontend/`:

```bash
npm install -g eas-cli
eas login
eas init
```

`extra.eas.projectId` is already `6831e490-4a7d-439e-bdab-e0a91cefa387` (`@redlerz/surprisetee`). Do not commit a keystore.

3. New upload key, stored by EAS, not in this repo:

```bash
eas credentials
```

Choose Android → production → set up a new keystore. Let EAS generate it. Download the certificate Expo shows and finish the Play upload-key reset with that certificate. Copy the SHA-1 into the Android OAuth client from step 2. After Play accepts the reset, copy the **app signing** SHA-1 into the second Android OAuth client.

4. `android.versionCode` in `app.json` is `100`, matching the remote EAS `appVersionSource` value. Raise it only when Play already has `100` or higher.

5. Build and submit to internal testing:

```bash
eas build -p android --profile production
eas submit -p android --profile production
```

`eas.json` asks for an AAB and the internal track as a draft. The first `eas submit` needs a Play Console API service account JSON (Play Console → API access). Keep that file out of git (`play-service-account.json` is ignored). You can also download the AAB from the Expo build page and upload it by hand.

A free Expo plan can build this app. Google Sign-In and image pick do not work in Expo Go; use the EAS build.

## 7. Checks on a laptop

```bash
cd frontend
npm install
npm run test:domain
npm run typecheck
npx expo start --web
```

The app defaults to `https://ysufoybtedggytbxpgav.supabase.co` and the public anon key, so a normal start writes real rows. With Stripe and Gelato unset, payment uses `confirm-mock-payment` and the printer stays on the sandbox. Demo mode only runs if both public Supabase values are set to empty strings.

## 8. Account deletion URL for Play

Point Play Console → App content → Data deletion at:

`https://surprisetee.com/delete-account`

The page in this repo is `website/src/app/delete-account/page.tsx`. It posts to `https://ysufoybtedggytbxpgav.supabase.co/functions/v1/request-account-deletion` with the public anon key. Publish that page at `https://surprisetee.com/delete-account` (this `website/`, or the same page on the marketing site) before the Play form will show it. See MIGRATION.md and section 9. `legal-site/` is the current public site (the old `website/` pages still describe the retired monthly club and should not be published).

## 9. Legal pages and account deletion

Static pages for Play Console live in `legal-site/` (plain HTML and CSS, no build; `python3 legal-site/build.py` regenerates the pages). Self-hosted Lilita One and Space Grotesk, no cookies, anonymous PostHog page-view analytics that stores nothing on the device.

| Page | Path |
|---|---|
| Privacy policy | `/privacy` |
| Terms of sale | `/terms` |
| Delete account | `/delete-account` (Play "delete account URL") |

Host: Vercel project `surprisetee-legal` (team `redlerz-2768's projects`, Vercel Authentication off). Intended production URLs are `https://surprisetee.com`, `/privacy`, `/terms` and `/delete-account`, once the domain's A/CNAME records in Netlify DNS point at Vercel. Until then the same site is at `https://surprisetee-legal.vercel.app`. Do not change MX, SPF, or Outlook autodiscover records. The app already links to `https://surprisetee.com/privacy` and `/delete-account` from Profile.

The seller / data controller on the legal pages is REDLER SHAHAR (entreprise individuelle), SIREN 942664657, 60 rue François Ier, 75008 Paris, France, contact support@surprisetee.com. Edit `SELLER` in `legal-site/build.py` if that changes, then rebuild.

Deletion requests:
- In the app, Profile → Delete account (type DELETE) calls the `delete-account` Edge Function: removes artwork, redacts personal fields on the user's `tee_orders`, deletes the style profile and the auth user, and logs a `completed` row in `deletion_requests`.
- On the web, the form on `/delete-account` calls the public `request-account-deletion` function, which inserts a `pending` row (max 3 per email per 24 h) and returns the same message whether or not the email has an account.
- Someone must work the queue within 30 days: `select * from deletion_requests where status = 'pending'`. Email the address to confirm it is theirs, delete the user (Supabase dashboard, Authentication → Users, after redacting their `tee_orders` rows as the function does), then set `status = 'completed'`, `completed_at = now()`.
