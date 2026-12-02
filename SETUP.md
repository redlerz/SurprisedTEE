# SETUP

Do these in order. Nothing here belongs in git. The anon key is public (it ships in the app). The service role, Stripe secret, Gelato key, and webhook secrets are not.

Project: Supabase `lvdvcnnvmxupdragddhe` (the one already used by surprisetee.com).  
Package: `com.surprisetee.app`. Expo account: `redlerz` (free plan). Play App Signing is on.

## 1. Secrets to create

| Name | Where it goes | Notes |
|---|---|---|
| `EXPO_PUBLIC_SUPABASE_URL` | EAS env + `frontend/.env` | `https://lvdvcnnvmxupdragddhe.supabase.co` |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | EAS env + `frontend/.env` | Supabase → Project Settings → API → anon public |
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
| `NEXT_PUBLIC_SUPABASE_URL` | Lovable / website host | Same URL, so the public deletion form can post |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Lovable / website host | Same anon key |

`SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` are injected into Edge Functions. Do not paste the service role into the app.

EAS (run inside `frontend/`):

```bash
eas secret:create --name EXPO_PUBLIC_SUPABASE_ANON_KEY --value '…' --scope project
eas secret:create --name EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID --value '…apps.googleusercontent.com' --scope project
```

The URL is already in `eas.json` because it is not a credential.

Supabase:

```bash
supabase login
supabase link --project-ref lvdvcnnvmxupdragddhe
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

In Supabase → Authentication → Providers → Google, paste the web client id and the web client secret. Enable Email as well. For a first internal test you can turn off “Confirm email”; turn it back on before production.

Authentication → URL configuration: add `surprisetee://` is not a Supabase redirect. Native Google uses `signInWithIdToken` and does not need a redirect. Add the website origin if you test Google on the web export.

## 3. Run the migration

```bash
supabase db push
```

That applies `supabase/migrations/20261202120000_v1_one_off.sql`.

It creates `style_profiles`, `catalog_designs` (12 seeded prints, `print_file_url` null), `tee_orders`, `print_events`, `deletion_requests`, and a private Storage bucket `artwork`. It does **not** alter `profiles`, `subscriptions`, `blog_posts`, or `orders`, and it does not replace the Lovable functions `create-checkout`, `check-subscription`, or `customer-portal`.

If the migration fails on `storage.buckets.allowed_mime_types`, delete that column from the `insert` and re-run. The rest of the bucket setup can stay.

Then deploy functions:

```bash
supabase functions deploy create-tee-order
supabase functions deploy create-tee-checkout
supabase functions deploy confirm-mock-payment
supabase functions deploy stripe-tee-webhook
supabase functions deploy gelato-webhook
supabase functions deploy delete-account
supabase functions deploy request-account-deletion
supabase functions deploy checkout-return
```

`config.toml` turns JWT checks off for the Stripe webhook, the Gelato webhook, the public deletion request, and the checkout return page.

## 4. Stripe (test mode)

1. Developers → Webhooks → add `https://lvdvcnnvmxupdragddhe.supabase.co/functions/v1/stripe-tee-webhook`.
2. Event: `checkout.session.completed`.
3. Put the signing secret in `STRIPE_WEBHOOK_SECRET`.
4. Use a test card (`4242…`) once `STRIPE_SECRET_KEY` is a test key. Checkout is a one-off payment for physical goods, opened in the browser and returned to the app via `checkout-return`.

With no Stripe key, the app shows **Pay in sandbox** and `confirm-mock-payment` marks the order paid. Set `ALLOW_MOCK_CHECKOUT=false` before real charges.

## 5. Gelato

1. Confirm every tee UID in the Gelato catalog. The code’s default (`apparel_product_gca_t-shirt_…_gco_{colour}_gpr_4-4`) follows Gelato’s documented unisex classic tee pattern and **must be checked**. Override with `GELATO_PRODUCT_UIDS`.
2. Upload a print file for each `catalog_designs` row and set `print_file_url` to an https URL Gelato can fetch. Until that column is set, a live Gelato submission stays `paid` and writes `provider_error` instead of sending a blank shirt.
3. Webhook URL: `https://lvdvcnnvmxupdragddhe.supabase.co/functions/v1/gelato-webhook?secret=YOUR_GELATO_WEBHOOK_SECRET`  
   (or send header `x-webhook-secret`). The body uses `orderReferenceId`, `fulfillmentStatus`, and `shipment.packages[0].trackingCode` / `trackingUrl`.
4. Gift orders put the message in order metadata (`giftMessage`) and `hideRetailPrice=true`. The retail price is never sent to Gelato, so it cannot be printed from our payload. Gelato’s own wholesale paperwork is separate — confirm in the Gelato dashboard that the customer slip does not show your retail price. A packing-slip PDF is not generated in v1.
5. To switch to Printful later, set `PRINT_PROVIDER=printful`, `PRINTFUL_API_KEY`, and `PRINTFUL_VARIANT_IDS`. The app does not change. Printful omits `retail_price` on gift orders and puts the message on `packing_slip`.

Flat shipping until a quote succeeds: €6.90 in the EU, $7.90 in the US. Tee prices: surprise €34 / $39, custom €39 / $44. Currency follows the ship-to country. The UK is not in v1.

## 6. Upload key and the Android App Bundle

Emergent’s keystore is not required. Play App Signing is already on, so Google can replace the upload key.

1. Play Console → Test and release → App integrity → App signing → **Request upload key reset**.
2. On the `redlerz` Expo account, from `frontend/`:

```bash
npm install -g eas-cli
eas login
eas init
```

`eas init` writes `extra.eas.projectId` into `app.json`. Commit that id (it is not a secret). Do not commit a keystore.

3. New upload key, stored by EAS, not in this repo:

```bash
eas credentials
```

Choose Android → production → set up a new keystore. Let EAS generate it. Download the certificate Expo shows and finish the Play upload-key reset with that certificate. Copy the SHA-1 into the Android OAuth client from step 2. After Play accepts the reset, copy the **app signing** SHA-1 into the second Android OAuth client.

4. Bump `android.versionCode` in `app.json` so it is **higher than the version already on Play**. `1` will be rejected if anything has shipped.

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

Without the two `EXPO_PUBLIC_SUPABASE_*` values the app runs in demo mode: the quiz, both order flows, and a sandbox payment stay on the device and are labeled as such. With Supabase set and Stripe/Gelato empty, orders are real rows and payment uses `confirm-mock-payment`.

## 8. Account deletion URL for Play

Point Play Console → App content → Data deletion at:

`https://surprisetee.com/delete-account`

The page in this repo is `website/src/app/delete-account/page.tsx`. The live site is the Lovable app, so that page has to be published there (or this `website/` has to be what surprisetee.com serves) before the Play form will show it. See MIGRATION.md.
