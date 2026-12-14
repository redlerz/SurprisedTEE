#!/usr/bin/env python3
"""Build the static site (home, /gift, /privacy, /terms, /delete-account). Run: python3 build.py

The legal text below (privacy, terms, delete-account bodies) is unchanged; only the page shell and CSS are themed.
"""
import pathlib
ROOT = pathlib.Path(__file__).parent
UPDATED = "5 December 2026"
PRIVACY_UPDATED = "7 December 2026"

# PostHog (SURPRISE tee project, US cloud). Public project key. persistence=memory: no cookies, nothing stored on the device.
POSTHOG = r'''<script>
  !function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],u.toString=function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e},u.people.toString=function(){return u.toString(1)+".people (stub)"},o="init capture register register_once register_for_session unregister unregister_for_session getFeatureFlag getFeatureFlagPayload isFeatureEnabled reloadFeatureFlags updateEarlyAccessFeatureEnrollment getEarlyAccessFeatures on onFeatureFlags onSessionId getSurveys getActiveMatchingSurveys renderSurvey canRenderSurvey identify setPersonProperties group resetGroups setPersonPropertiesForFlags resetPersonPropertiesForFlags setGroupPropertiesForFlags resetGroupPropertiesForFlags reset get_distinct_id getGroups get_session_id get_session_replay_url alias set_config startSessionRecording stopSessionRecording sessionRecordingStarted captureException loadToolbar get_property getSessionProperty createPersonProfile opt_in_capturing opt_out_capturing has_opted_in_capturing has_opted_out_capturing clear_opt_in_out_capturing debug".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);
  posthog.init('phc_khLYt65Tg9JWAewqZxRE6zjuvAXgHB8DqXzcauhof88F', {
    api_host: 'https://us.i.posthog.com',
    person_profiles: 'identified_only',
    persistence: 'memory',
    respect_dnt: true,
    disable_session_recording: true,
    capture_pageview: true,
    capture_pageleave: true
  });
</script>'''

EMAIL = "support@surprisetee.com"
BASE = "https://surprisetee.com"
PLAY = "https://play.google.com/store/apps/details?id=com.surprisetee.app"
OG_IMG = BASE + "/og.png"

_uid = [0]

def tee(fill="#FF4F9A", face=True, label=None, cls=""):
    """The app's drawn tee (TeeArt.tsx path data), as inline SVG. Decorative."""
    _uid[0] += 1
    cid = f"tb{_uid[0]}"
    body = "M92 22 C104 50 136 50 148 22 L192 36 L230 86 L198 108 L184 92 L184 214 Q184 222 176 222 L64 222 Q56 222 56 214 L56 92 L42 108 L10 86 L48 36 Z"
    collar_fill = "#9a2a5e" if fill.lower() == "#ff4f9a" else "#8a8a8a"
    out = f'<svg class="{cls}" viewBox="-8 -8 258 258" aria-hidden="true" focusable="false"><defs><clipPath id="{cid}"><path d="{body}"/></clipPath></defs>'
    out += f'<path d="{body}" fill="#141414" stroke="#141414" stroke-width="6" stroke-linejoin="round" transform="translate(7 8)"/>'
    out += f'<path d="{body}" fill="{fill}"/><g clip-path="url(#{cid})"><path d="M56 92 L56 222 L66 222 L66 100Z" fill="#000" opacity=".06"/><path d="M184 92 L184 222 L174 222 L174 100Z" fill="#000" opacity=".06"/><path d="M56 92 L42 108 L10 86 L48 36 L56 60Z" fill="#000" opacity=".1"/><path d="M184 92 L198 108 L230 86 L192 36 L184 60Z" fill="#000" opacity=".1"/></g>'
    out += f'<path d="M92 22 Q120 12 148 22 C136 50 104 50 92 22Z" fill="{collar_fill}"/><path d="{body}" fill="none" stroke="#141414" stroke-width="6" stroke-linejoin="round"/><path d="M92 22 C104 50 136 50 148 22" fill="none" stroke="#141414" stroke-width="6" stroke-linecap="round"/>'
    if face:
        out += '<g transform="translate(120 118)"><path d="M-31 -27 Q-22 -38 -13 -29 M13 -29 Q22 -38 31 -27" stroke="#141414" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="-20" cy="-8" r="14" fill="#fff" stroke="#141414" stroke-width="5"/><circle cx="20" cy="-8" r="14" fill="#fff" stroke="#141414" stroke-width="5"/><circle cx="-20" cy="-9.5" r="6" fill="#141414"/><circle cx="20" cy="-9.5" r="6" fill="#141414"/><circle cx="-18" cy="-11.5" r="2" fill="#fff"/><circle cx="22" cy="-11.5" r="2" fill="#fff"/><ellipse cx="0" cy="26" rx="11" ry="14" fill="#141414"/><ellipse cx="0" cy="33" rx="7" ry="6" fill="#FF4F9A"/></g>'
    if label:
        out += '<g transform="rotate(-4 120 120)"><rect x="76" y="76" width="88" height="82" rx="12" fill="#FFD93B" stroke="#141414" stroke-width="5"/><text x="120" y="108" text-anchor="middle" font-family="Lilita One,sans-serif" font-size="25" fill="#141414">YOUR</text><text x="120" y="142" text-anchor="middle" font-family="Lilita One,sans-serif" font-size="29" fill="#FF4F9A" stroke="#141414" stroke-width="1.2" paint-order="stroke">WORDS</text></g>'
    return out + "</svg>"

PLAY_BTN = f'<a class="play" href="{PLAY}" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 2.5v19l16-9.5z" fill="#fff"/></svg><span><small>Get it on</small>Google Play</span></a>'

def shell(path, title, desc, main, current="", extra_head="", extra_tail="", main_cls=""):
    canon = BASE + path
    def cur(p):
        return ' aria-current="page"' if current == p else ""
    html = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta name="color-scheme" content="light">
<meta name="theme-color" content="#FFD93B">
<link rel="canonical" href="{canon}">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png">
<link rel="icon" type="image/png" sizes="192x192" href="/icon.png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta property="og:type" content="website">
<meta property="og:site_name" content="SURPRISE tee">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{canon}">
<meta property="og:image" content="{OG_IMG}">
<meta property="og:image:width" content="1024">
<meta property="og:image:height" content="500">
<meta property="og:image:alt" content="SURPRISE tee: one tee, a gift or yours. A pink surprised tee and a custom YOUR WORDS tee.">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{title}">
<meta name="twitter:description" content="{desc}">
<meta name="twitter:image" content="{OG_IMG}">
<link rel="preload" href="/fonts/lilita-one.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/space-grotesk.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/style.css">
{extra_head}{POSTHOG}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="site-head"><div class="wrap">
<a class="brand" href="/" aria-label="SURPRISE tee, home"><img src="/icon.png" alt="" width="48" height="48"><span>SURPRISE<b>tee</b></span></a>
<nav class="nav" aria-label="Main">
<a href="/#how">How it works</a><a href="/gift"{cur("gift")}>Gift</a><a href="/#shipping">Shipping</a><a href="/#faq">FAQ</a>
<a class="nav-cta" href="{PLAY}" rel="noopener">Get the app</a>
</nav></div></header>
<main id="main"{(' class="' + main_cls + '"') if main_cls else ""}>
{main}
</main>
<footer class="site-foot"><div class="wrap">
<div class="cols">
<a class="brand" href="/"><img src="/icon.png" alt="" width="48" height="48"><span>SURPRISE<b>tee</b></span></a>
<nav aria-label="Footer"><a href="/gift">Gift card</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/delete-account">Delete account</a><a href="mailto:{EMAIL}">{EMAIL}</a></nav>
</div>
<p class="fine">SURPRISE tee &middot; Android app <code>com.surprisetee.app</code>. This website uses no cookies. It uses PostHog for anonymous page-view analytics that does not store anything on your device. Google Play and the Google Play logo are trademarks of Google LLC.</p>
</div></footer>
{extra_tail}</body>
</html>
"""
    d = ROOT / path.strip("/") if path.strip("/") else ROOT
    d.mkdir(exist_ok=True)
    (d / "index.html").write_text(html, encoding="utf-8")

def page(slug, title, desc, body, extra_head="", extra_tail=""):
    """Legal pages: the body text is passed through untouched."""
    main = f'<div class="card">\n{body}\n</div>'
    shell("/" + slug, title, desc, main, extra_head=extra_head, extra_tail=extra_tail, main_cls="legal")

SELLER = f"""<div class="seller"><strong>Seller / data controller:</strong> REDLER SHAHAR (entreprise individuelle)<br>
SIREN 942664657<br>
60 rue François Ier, 75008 Paris, France<br>
Contact: <a href="mailto:{EMAIL}">{EMAIL}</a></div>"""

# ---------------------------------------------------------------- privacy
privacy = f"""<h1>Privacy policy</h1>
<p class="meta">SURPRISE tee (Android app <code>com.surprisetee.app</code>) · Last updated {PRIVACY_UPDATED}</p>
<p>SURPRISE tee prints one-off T-shirts, either a design we pick for you from a short style quiz (Complete Surprise) or one you upload or write yourself (Custom), for you or as a gift. This page explains what personal data we use to do that, who else sees it, how long we keep it and how to get it deleted.</p>
{SELLER}

<h2>What we collect</h2>
<table>
<tr><th>Data</th><th>When</th></tr>
<tr><td>Email address, name (if you give one at sign-up) and password, or your Google account name and email if you sign in with Google. Passwords are stored hashed by our sign-in provider; we cannot read them.</td><td>When you create an account or sign in</td></tr>
<tr><td>Style profile: your quiz answers (colours, vibe, things to avoid, occasion, boldness, fit) and the title and summary we generate from them</td><td>When you do the style quiz and are signed in</td></tr>
<tr><td>Order details: mode, size, price and currency, status, dates, shipping country</td><td>When you place an order</td></tr>
<tr><td>Delivery details: the recipient's name, address, optional email, an optional gift message and an optional "need it by" date. For a gift, this is the recipient's data that you give us.</td><td>When you place an order</td></tr>
<tr><td>Custom artwork (PNG, JPG or SVG files you upload) and custom text</td><td>When you order a Custom tee</td></tr>
<tr><td>Tracking number and link, and the print and shipping status of your order</td><td>After your order goes to print</td></tr>
<tr><td>Messages you send to {EMAIL}</td><td>When you contact us</td></tr>
<tr><td>Usage analytics: screens viewed, taps on key steps (for example starting the quiz, choosing a mode, starting checkout, completing an order), order amount and currency, whether it is a gift, app version, device model, operating system version, language and approximate country from the IP address. If you are signed in, your account's random user ID, never your email or name. On this website: pages viewed, and the browser and approximate country.</td><td>When you use the app (it has a switch in Profile to turn this off) or this website</td></tr>
</table>
<p>We do not see or store your card number. You pay on Stripe's hosted checkout page. We do not collect your precise location, contacts, photos library (we only receive the file you pick) or advertising ID. The app contains no advertising. It uses PostHog for anonymous usage analytics (see below). This website uses no cookies and stores nothing on your device.</p>
<p>If you use the app without an account, your quiz answers stay on your phone.</p>

<h2>Why we use it and on what legal basis</h2>
<ul>
<li><strong>To make and deliver your order</strong> (account, order, delivery, artwork, tracking, support about an order). Basis: performing the contract with you (GDPR Art. 6(1)(b)).</li>
<li><strong>To suggest a surprise design</strong> from your quiz answers. Basis: contract. The suggestion is a simple match against our own catalogue, not profiling with legal effects.</li>
<li><strong>To keep accounting and tax records</strong> for orders. Basis: legal obligation (Art. 6(1)(c)).</li>
<li><strong>To understand how the app and website are used and to fix problems</strong> (usage analytics). Basis: our legitimate interests (Art. 6(1)(f)) in improving the service. You can turn it off any time in the app under Profile, and the website respects the browser's Do Not Track setting.</li>
<li><strong>To keep the service secure, prevent abuse and handle disputes or defects.</strong> Basis: our legitimate interests (Art. 6(1)(f)).</li>
</ul>
<p>We do not sell personal data and we do not use it for advertising.</p>

<h2>Who receives it</h2>
<ul>
<li><strong>Supabase</strong> hosts our database, sign-in and private file storage. Our project is in the EU (Paris, France).</li>
<li><strong>Stripe</strong> processes the payment on its hosted checkout page. Stripe collects your card and billing details and your email under its own privacy policy and shares the result of the payment with us.</li>
<li><strong>Gelato</strong> prints and ships your tee. We send it the recipient's name, delivery address, optional email, size, the print file and, for a Custom tee, your artwork. Gelato's production partners and the delivery carriers see what they need to print and deliver the parcel. Gift orders carry no price in the box.</li>
<li><strong>PostHog</strong> provides our usage analytics. Our project is hosted in the United States (PostHog US cloud). It receives the usage events described above, not your email, name, address, gift message or artwork.</li>
<li><strong>Google</strong> if you choose "Sign in with Google". Google tells us your name and email address.</li>
<li><strong>Authorities or advisers</strong> where the law requires it, for example tax authorities.</li>
</ul>
<p>Some of these providers are based in, or process data in, countries outside the EU (for example the United States). Where that happens we rely on the safeguards they offer, such as the EU-US Data Privacy Framework or standard contractual clauses.</p>

<h2>How long we keep it</h2>
<table>
<tr><th>Data</th><th>Kept</th></tr>
<tr><td>Account (email, Google sign-in), style profile, uploaded artwork</td><td>Until you delete your account (see <a href="/delete-account">delete your account</a>)</td></tr>
<tr><td>Name, address, email, gift message, custom text and quiz answers on orders</td><td>Until you delete your account. They are then erased from the order record.</td></tr>
<tr><td>Order record without personal details (price, currency, country, size, status, dates, tracking number, payment and print reference IDs)</td><td>As long as tax and accounting law requires, which can be up to 10 years depending on the country</td></tr>
<tr><td>Usage analytics events</td><td>Up to 12 months in PostHog, or until you ask us to delete them (email {EMAIL} with your account's email and we will find your user ID)</td></tr>
<tr><td>Support emails</td><td>As long as needed to answer you and handle any claim or dispute</td></tr>
<tr><td>Records held by Stripe and Gelato</td><td>Under their own retention rules and legal duties</td></tr>
</table>

<h2>Your rights</h2>
<p>If the GDPR or UK or similar laws apply to you, you can ask us for access to your data, correction, deletion, restriction, a portable copy, or object to our use based on legitimate interests. California and other US state residents have similar rights to know and to delete, and we do not sell or share personal data. Write to <a href="mailto:{EMAIL}">{EMAIL}</a> and we will answer within one month. You can also complain to your local data protection authority.</p>
<p>The fastest way to delete your data is in the app (Profile → Delete account) or on the <a href="/delete-account">delete account page</a>. If you received a gift and want the delivery details we hold about you removed, email us with the order details.</p>

<h2>Security</h2>
<p>Data is encrypted in transit. Uploaded artwork is stored in a private bucket that only your own account can read. Access to the database is limited to the server functions that run the shop. No system is perfectly secure, so we also keep the data we hold to what the shop needs.</p>

<h2>Children</h2>
<p>The app is for adults. It is not directed at children under 16 and we do not knowingly collect their data.</p>

<h2>Changes</h2>
<p>If we change this policy in a way that matters, we update the date at the top and, for big changes, tell you in the app or by email.</p>

<h2>Contact</h2>
<p><a href="mailto:{EMAIL}">{EMAIL}</a></p>
"""
page("privacy", "Privacy policy · SURPRISE tee", "How SURPRISE tee uses, shares and deletes personal data.", privacy)

# ---------------------------------------------------------------- terms
terms = f"""<h1>Terms of sale</h1>
<p class="meta">SURPRISE tee (Android app <code>com.surprisetee.app</code>) · Last updated {UPDATED}</p>
<p>These terms apply when you buy a T-shirt through the SURPRISE tee app. By paying you accept them.</p>
{SELLER}

<h2>1. What we sell</h2>
<p>One-off printed T-shirts, made to order, in two modes:</p>
<ul>
<li><strong>Complete Surprise:</strong> you answer a short style quiz and choose a size. We pick a design from our catalogue that fits your answers and print it. You will not see the print before it is made, and you cannot change the design afterwards.</li>
<li><strong>Custom:</strong> you upload your own artwork, or use text, and choose the garment and size in the app before paying. We print what you submit.</li>
</ul>
<p>Either mode can be for yourself or a gift sent straight to someone else. For gifts, the price stays out of the box and your optional message goes in.</p>

<h2>2. Ordering and contract</h2>
<p>You place an order in the app and pay through Stripe's hosted checkout. The contract is formed when your payment succeeds and we confirm the order in the app. You must be old enough to enter a contract where you live. You are responsible for entering a correct delivery address, size and, for Custom, artwork and text you are allowed to use.</p>

<h2>3. Prices and payment</h2>
<p>The price depends on the shipping country: euros for EU countries, US dollars for the United States. The final total, including shipping, is shown on the checkout page before you pay. At the time of writing:</p>
<table>
<tr><th></th><th>EU (EUR)</th><th>US (USD)</th></tr>
<tr><td>Complete Surprise tee</td><td>€34.00</td><td>$39.00</td></tr>
<tr><td>Custom tee</td><td>€39.00</td><td>$44.00</td></tr>
<tr><td>Shipping (flat, per order)</td><td>€6.90</td><td>$7.90</td></tr>
</table>
<p>Prices can change for future orders; the price you saw at checkout is the price you pay. Card payments are handled by Stripe, and we never see your card number.</p>

<h2>4. Delivery</h2>
<p>We ship to EU member states and the United States. Each tee is printed and shipped by our print partner Gelato, from a production site Gelato chooses. Printing normally takes a few business days and delivery then takes a few more, so plan for roughly one to two weeks from order to arrival. This is an estimate, not a promise. A "need it by" date you enter is only a note for planning and cannot be guaranteed, so order early for gifts. You get a tracking link in the app when the parcel ships. If a parcel is lost in transit, write to us and we will reprint or refund.</p>

<h2>5. Cancelling, and the right of withdrawal in the EU</h2>
<p>Every tee is made to order, to the specifications you gave (your artwork, text, size, or your quiz answers). Under EU consumer law (Directive 2011/83/EU, Art. 16(c)) the 14-day right to withdraw from a distance contract does not apply to goods made to the consumer's specifications or clearly personalised. For that reason we cannot take back a tee because you changed your mind, do not like the design, or ordered the wrong size.</p>
<p>You can still cancel for a full refund until the order has gone to print. This usually happens shortly after payment, so email <a href="mailto:{EMAIL}">{EMAIL}</a> with your order details straight away. We cannot cancel once printing has started.</p>

<h2>6. Defective, misprinted, damaged or lost tees</h2>
<p>If your tee arrives damaged, defective, misprinted (the print does not match the approved artwork or is clearly faulty), is the wrong size compared with the size you ordered, or never arrives, we will send you a free reprint or refund you, your choice, once we have checked the problem. Email <a href="mailto:{EMAIL}">{EMAIL}</a> within 30 days of delivery with your order number and a photo of the problem. You do not need to send the tee back unless we ask. For a Complete Surprise tee, not liking the design we picked is not a defect.</p>
<p>These terms do not limit your statutory rights. If you are a consumer in the EU you have a legal guarantee of conformity for goods (at least two years in the EU), and other consumer rights where you live apply regardless of what we write here.</p>

<h2>7. Your artwork and text (Custom)</h2>
<p>You keep the rights to your artwork. You promise that you own it or have permission to use it, and that it does not infringe anyone's rights or contain illegal, hateful, sexually explicit or otherwise offensive content. You give us and our print partner the right to reproduce it on your tee, and to store it while handling your order. We may refuse or cancel an order for artwork that breaks these rules and will refund you in full if we do so before printing. Designs in Complete Surprise belong to SURPRISE tee. You may wear and gift the tee, but not use the design commercially.</p>

<h2>8. Liability</h2>
<p>We are responsible for the goods and services as the law says. Nothing in these terms excludes liability for intent, gross negligence, injury, or anything else that cannot be excluded by law. Subject to that, our liability for other losses is limited to the amount you paid for the order.</p>

<h2>9. Accounts and privacy</h2>
<p>You can delete your account at any time (see <a href="/delete-account">delete your account</a>). How we handle personal data is in our <a href="/privacy">privacy policy</a>.</p>

<h2>10. Changes and law</h2>
<p>We may update these terms for future orders. The terms in force when you pay apply to your order. The mandatory consumer protection rules of the country where you live continue to apply to you.</p>

<h2>11. Contact</h2>
<p>Questions, cancellations and claims: <a href="mailto:{EMAIL}">{EMAIL}</a></p>
"""
page("terms", "Terms of sale · SURPRISE tee", "Terms of sale for SURPRISE tee: ordering, prices, delivery, returns and withdrawal.", terms)

# ---------------------------------------------------------------- delete account
SUPABASE_URL = "https://ysufoybtedggytbxpgav.supabase.co"
ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlzdWZveWJ0ZWRnZ3l0YnhwZ2F2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxOTcxMTYsImV4cCI6MjExMTc3MzExNn0.xVd5Wjn4zZS7-wjDJb7HOLrRiL0-lIMtPVf9fckqt8c"
delete = f"""<h1>Delete your SURPRISE tee account</h1>
<p class="meta">App: SURPRISE tee · Package: <code>com.surprisetee.app</code> · Last updated {UPDATED}</p>
<p>You can delete your account and the personal data tied to it at any time. Do it in the app for an instant result, or from this page if you cannot open the app.</p>

<h2>Option 1: in the app (immediate)</h2>
<ol>
<li>Open SURPRISE tee and sign in with the same email or Google account.</li>
<li>Go to the <strong>Profile</strong> tab.</li>
<li>Scroll to <strong>Delete account</strong>, tap it, type <strong>DELETE</strong> and confirm.</li>
</ol>
<p>Your account is deleted straight away and you are signed out.</p>

<h2>Option 2: from this page</h2>
<p>Enter the email address of your account. We check that you own it by replying to that address, then delete the account <strong>within 30 days</strong> (usually much sooner). You do not need to install the app. We do not say here whether an email has an account.</p>
<form id="del" novalidate>
<label for="email">Email address on your account</label>
<input id="email" name="email" type="email" autocomplete="email" required placeholder="you@example.com">
<button class="btn" type="submit" id="go">Request deletion</button>
<p id="status" role="status" aria-live="polite"></p>
</form>
<p>No form? Email <a href="mailto:{EMAIL}?subject=Delete%20my%20SURPRISE%20tee%20account">{EMAIL}</a> from the address on your account with the subject "Delete my SURPRISE tee account".</p>

<h2>What is deleted</h2>
<ul>
<li>Your sign-in: email, name, password and Google sign-in link.</li>
<li>Your style profile (quiz answers and the title and summary we made from them).</li>
<li>Artwork you uploaded.</li>
<li>On your past orders: recipient name, delivery address, recipient email, gift message, custom text and quiz answers. The order is no longer linked to you.</li>
</ul>
<p>Deletion cannot be undone.</p>

<h2>What is kept, and for how long</h2>
<ul>
<li><strong>Order records without personal details</strong> (price, currency, country, size, status, dates, tracking number and payment and print reference IDs): kept as long as tax and accounting law requires, which can be up to 10 years depending on the country. They are not linked to your name or address.</li>
<li><strong>Stripe</strong> keeps payment records, and <strong>Gelato</strong> keeps print and shipping records, under their own privacy policies and legal duties. We cannot delete those for you, but you can ask them directly.</li>
<li><strong>Our email correspondence</strong> with you, if any, as long as needed to handle any claim or dispute. Ask us if you want it removed.</li>
<li><strong>A record that you asked for deletion</strong> (your email address, the date and the result): kept for up to 3 years, only to show that we complied.</li>
</ul>
<div class="note"><strong>Tee still in production?</strong> If you delete while an order is being printed or shipped, the delivery details are erased from our records. Contact us first if you want that parcel to arrive, or if you want it cancelled before printing.</div>

<h2>Questions</h2>
<p><a href="mailto:{EMAIL}">{EMAIL}</a> · <a href="/privacy">Privacy policy</a> · <a href="/terms">Terms of sale</a></p>
"""
script = f"""<script>
(function(){{
  var SUPABASE_URL = "{SUPABASE_URL}";
  var ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlzdWZveWJ0ZWRnZ3l0YnhwZ2F2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxOTcxMTYsImV4cCI6MjExMTc3MzExNn0.xVd5Wjn4zZS7-wjDJb7HOLrRiL0-lIMtPVf9fckqt8c";
  var form = document.getElementById('del'), btn = document.getElementById('go'),
      out = document.getElementById('status'), email = document.getElementById('email');
  form.addEventListener('submit', function(e){{
    e.preventDefault();
    var v = (email.value || '').trim();
    if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(v)) {{ out.textContent = 'Enter the email address on your account.'; email.focus(); return; }}
    btn.disabled = true; out.textContent = 'Sending…';
    fetch(SUPABASE_URL + '/functions/v1/request-account-deletion', {{
      method: 'POST',
      headers: {{ 'Content-Type': 'application/json', 'apikey': ANON, 'Authorization': 'Bearer ' + ANON }},
      body: JSON.stringify({{ email: v }})
    }}).then(function(r){{ return r.json().then(function(j){{ return {{ ok: r.ok, j: j }}; }}); }})
    .then(function(x){{
      out.textContent = x.ok ? 'Request received. If an account uses this email, we will confirm by email and delete it within 30 days. Deleting in the app is immediate.' : (x.j.error || 'Could not send the request. Please email {EMAIL}.');
    }}).catch(function(){{ out.textContent = 'Could not send the request. Please email {EMAIL}.'; }})
    .then(function(){{ btn.disabled = false; }});
  }});
}})();
</script>
"""
page("delete-account", "Delete your account · SURPRISE tee", "How to delete your SURPRISE tee account and data, in the app or from the web, and what is kept.", delete, extra_tail=script)


# ---------------------------------------------------------------- home
EU = ["Austria","Belgium","Bulgaria","Croatia","Cyprus","Czechia","Denmark","Estonia","Finland","France","Germany","Greece","Hungary","Ireland","Italy","Latvia","Lithuania","Luxembourg","Malta","Netherlands","Poland","Portugal","Romania","Slovakia","Slovenia","Spain","Sweden"]
assert len(EU) == 27
chips = "".join(f"<li>{c}</li>" for c in EU) + '<li class="us">United States</li>'

SHOTS = [
    ("home", "App home screen: One tee. A gift, or yours. Complete Surprise from 34 euros and Custom from 39 euros."),
    ("quiz", "Style quiz, step 1 of 6: pick the colours you actually wear."),
    ("sealed", "Order review for a sealed Complete Surprise gift: the print is locked in and the price stays out of the box."),
    ("custom", "Custom designer: type your words on a tee mockup and choose a tee colour."),
    ("gift", "Gift order review: your message goes in the box, the price does not."),
    ("ships", "Ship-to screen: the United States and the 27 EU countries, with sizes S to 3XL."),
]
gallery = "".join(f'<li><img src="/img/app-{n}.webp" width="460" height="818" loading="lazy" decoding="async" alt="{a}"></li>' for n, a in SHOTS)

def faq(q, a):
    return f"<details><summary>{q}</summary><div>{a}</div></details>"

FAQS = "".join([
    faq("Is it a subscription?", "<p>No. You order one tee at a time, and each one is printed when you order it.</p>"),
    faq("Will I see the print with Complete Surprise?", "<p>No, that is the point. You answer six quick questions, we match a design from our own catalogue, and the print stays sealed until the parcel arrives. You can&rsquo;t change the design afterwards, and not liking it isn&rsquo;t counted as a defect. If you want to pick the print, choose Custom.</p>"),
    faq("How long does it take?", "<p>Plan on roughly one to two weeks from order to arrival. That is an estimate, not a promise. Each tee is printed and shipped by Gelato, and you get a tracking link in the app when the parcel ships. A &ldquo;need it by&rdquo; date is only a note for planning, so order gifts early.</p>"),
    faq("Can I return or cancel a tee?", "<p>Every tee is made to order, so under EU consumer law the 14-day right to withdraw doesn&rsquo;t apply to personalised goods. You can still cancel for a full refund until your order goes to print, so email us straight away. If a tee arrives damaged, misprinted, in the wrong size or never arrives, we reprint or refund it. The details are in the <a href=\"/terms\">Terms of sale</a>.</p>"),
    faq("How do I pay?", "<p>You pay on Stripe&rsquo;s hosted checkout page, so we never see your card number. Prices are in euros when you ship to the EU and in US dollars when you ship to the US. The final total, shipping included, is shown before you pay.</p>"),
    faq("Where do you ship?", "<p>To the 27 EU countries and the United States. Other countries, including the UK, aren&rsquo;t available.</p>"),
    faq("Is there an iPhone app?", f"<p>Not at the moment. SURPRISE tee is an Android app on <a href=\"{PLAY}\" rel=\"noopener\">Google Play</a>. You can sign in with Google or with email.</p>"),
    faq("How do I delete my account?", "<p>In the app, go to Profile and tap Delete account. Or use the <a href=\"/delete-account\">delete account page</a>. What is deleted and what is kept is explained there and in the <a href=\"/privacy\">Privacy policy</a>.</p>"),
])

index = f"""<section class="hero"><div class="wrap">
<div>
<p class="kicker">One-off printed tees</p>
<h1>A tee they <span class="hl">didn&rsquo;t</span> see coming.</h1>
<p class="lede">SURPRISE tee prints one T-shirt at a time, made when you order. Keep it, or send it straight to someone as a gift. You choose: a style-quiz surprise, or your own design.</p>
<div class="cta-row">{PLAY_BTN}<a class="btn-alt" href="/gift">Give a SURPRISE tee</a></div>
<ul class="badges"><li>Not a subscription</li><li>Ships to the EU + US</li><li>Made to order</li></ul>
</div>
<div class="hero-art" role="img" aria-label="A pink surprised T-shirt and a white T-shirt printed with YOUR WORDS, on a burst.">
<div class="burst"><i></i></div>
{tee("#FF4F9A", True, cls="tee-a")}
{tee("#F7F4EF", False, label=True, cls="tee-b")}
<span class="sticker s1">Not a<br>subscription</span><span class="sticker s2">EU + US<br>shipping</span>
</div>
</div></section>

<section id="how" class="band-white"><div class="wrap">
<div class="sec-head"><p class="kicker">How it works</p><h2>Two ways to get a tee</h2><p>Pick the mode, pay on Stripe, and Gelato prints and ships it. For you, or as a gift.</p></div>
<div class="grid2">
<article class="tile mint mode"><span class="tag">Complete Surprise</span><div class="art">{tee("#FF4F9A", True)}</div>
<h3>We pick the print</h3>
<p>Six quick taps: the colours you wear, your vibe, anything to avoid, the occasion, how bold and your fit. We match a design from our own catalogue to your style profile.</p>
<p><strong>The print stays sealed until the parcel arrives.</strong></p>
<span class="price">From &euro;34 <small>/ $39 in the US</small></span></article>
<article class="tile lilac mode"><span class="tag">Custom</span><div class="art">{tee("#F7F4EF", False, label=True)}</div>
<h3>Your artwork or a few words</h3>
<p>Upload a PNG, JPEG or SVG, or type your words on a template: Big word, Two lines or Chest. Choose from six tee colours and see the mockup before you pay.</p>
<p><strong>You approve what gets printed.</strong></p>
<span class="price">From &euro;39 <small>/ $44 in the US</small></span></article>
</div>
<ol class="grid3 steps">
<li class="tile cream"><span class="num" aria-hidden="true">1</span><h3>Choose and size it</h3><p>Take the quiz or design your own, then pick a size from S to 3XL.</p></li>
<li class="tile cream"><span class="num" aria-hidden="true">2</span><h3>Pay securely</h3><p>You check out on Stripe&rsquo;s hosted page. We never see your card number.</p></li>
<li class="tile cream"><span class="num" aria-hidden="true">3</span><h3>We print and ship</h3><p>Gelato prints it and sends it. You follow it in the app with a tracking link.</p></li>
</ol>
</div></section>

<section id="gifting" class="band-pink"><div class="wrap">
<div class="grid2" style="align-items:center">
<div>
<p class="kicker on-dark">Gifting</p>
<h2>Send it as a gift. Price hidden.</h2>
<p class="lede" style="margin-top:14px">Order for someone else and the tee ships straight to them. Your message goes in the box. The price doesn&rsquo;t.</p>
<ul class="chips"><li>Ships to the recipient</li><li>Message in the box</li><li>Price kept out of the box</li><li>Sealed surprise</li></ul>
<div class="cta-row"><a class="btn-alt" href="/gift">Gift ideas and a free card maker</a></div>
</div>
<div><img class="gift-sample" src="/img/gift-card-sample.png" width="1600" height="900" loading="lazy" decoding="async" alt="Sample SURPRISE tee gift card: Happy birthday, for Alex, from Sam, in the sticker style with the SURPRISE tee icon."></div>
</div>
</div></section>

<section id="app" class="band-white"><div class="wrap">
<div class="sec-head"><p class="kicker">In the app</p><h2>See it in the app</h2><p>Real screens from the Android app.</p></div>
<ul class="gallery" role="region" aria-label="App screenshots, scroll sideways" tabindex="0">{gallery}</ul>
<p class="gallery-hint">Swipe or scroll sideways for more.</p>
</div></section>

<section id="shipping" class="band-mint"><div class="wrap">
<div class="sec-head"><p class="kicker">Shipping and prices</p><h2>Printed and shipped to the EU and US</h2><p>The price follows the country you ship to: euros in the EU, dollars in the US. Shipping is a flat fee per order.</p></div>
<div class="grid2">
<div>
<table class="facts"><thead><tr><th scope="col"></th><th scope="col">EU (EUR)</th><th scope="col">US (USD)</th></tr></thead><tbody>
<tr><th scope="row">Complete Surprise tee</th><td>&euro;34.00</td><td>$39.00</td></tr>
<tr><th scope="row">Custom tee</th><td>&euro;39.00</td><td>$44.00</td></tr>
<tr><th scope="row">Shipping, per order</th><td>&euro;6.90</td><td>$7.90</td></tr>
</tbody></table>
<p class="hint" style="font-size:15px;font-weight:600">Prices can change for future orders. The total you see at checkout is what you pay. Sizes S to 3XL.</p>
</div>
<div class="tile"><h3>Delivery</h3>
<p>Printed and shipped by Gelato from a production site it chooses. Plan on roughly one to two weeks from order to arrival, which is an estimate, not a promise. You get a tracking link in the app.</p>
<h3 style="margin-top:18px">Where we ship</h3>
<ul class="chips">{chips}</ul></div>
</div>
</div></section>

<section id="faq"><div class="wrap">
<div class="sec-head"><p class="kicker">Questions</p><h2>Good to know</h2></div>
<div class="faq">{FAQS}</div>
</div></section>

<section class="band-cobalt cta-band"><div class="wrap">
<h2>Ready for a surprise?</h2>
<p class="lede" style="margin:0 auto;color:#fff">Get the app, take the quiz or design your own, and send it to you or someone you like.</p>
<div class="cta-row">{PLAY_BTN}<a class="btn-alt" href="/gift">Give a SURPRISE tee</a></div>
</div></section>
"""
shell("/", "SURPRISE tee: one-off printed tees, for you or as a gift",
      "One-off printed tees: a Complete Surprise from a style quiz (from €34) or a Custom print (from €39). For you or as a gift. Printed by Gelato, shipped to the EU and the US.",
      index, current="home")

# ---------------------------------------------------------------- gift
gift = f"""<section class="gift-hero"><div class="wrap">
<div>
<p class="kicker">Gifting</p>
<h1>Give a <span class="pop">SURPRISE</span> tee</h1>
<p class="lede">Order a tee for someone else and it ships straight to them. Then make a free card to tell them it&rsquo;s on its way.</p>
<div class="cta-row">{PLAY_BTN}<a class="btn-alt" href="#card-maker">Make the card</a></div>
</div>
<div><img class="gift-sample" src="/img/gift-card-sample.png" width="1600" height="900" decoding="async" alt="Sample SURPRISE tee gift card: Happy birthday, for Alex, from Sam."></div>
</div></section>

<section class="band-white"><div class="wrap">
<div class="sec-head"><p class="kicker">How gift orders work</p><h2>A sealed surprise, delivered to them</h2></div>
<ol class="grid2 steps" style="margin-top:0">
<li class="tile mint"><span class="num" aria-hidden="true">1</span><h3>Pick the surprise</h3><p>Choose <strong>Complete Surprise</strong> and the print stays sealed, even from you, until the parcel is opened. Prefer to choose? <strong>Custom</strong> lets you add your own artwork or words.</p></li>
<li class="tile lilac"><span class="num" aria-hidden="true">2</span><h3>Tell us who it&rsquo;s for</h3><p>Choose <strong>A gift</strong>, then add their name, their address and a size. Add a message of up to 180 characters if you like.</p></li>
<li class="tile sun"><span class="num" aria-hidden="true">3</span><h3>Message in, price out</h3><p>Your message goes in the box. The price doesn&rsquo;t, so it arrives as a real gift.</p></li>
<li class="tile pink"><span class="num" aria-hidden="true">4</span><h3>We ship it to them</h3><p>Gelato prints the tee and ships it straight to the recipient. You follow it in the app with a tracking link.</p></li>
</ol>
<p class="note" style="max-width:820px"><strong>Order early.</strong> Delivery usually takes roughly one to two weeks, which is an estimate. A &ldquo;need it by&rdquo; date is only a note for planning and can&rsquo;t be guaranteed. Complete Surprise starts at &euro;34 / $39 and Custom at &euro;39 / $44, plus flat shipping of &euro;6.90 / $7.90.</p>
</div></section>

<section id="card-maker" class="band-lilac"><div class="wrap">
<div class="sec-head"><p class="kicker">Free gift card maker</p><h2>Make a card to give while the tee is on its way</h2>
<p>Fill in the details, watch the card update, then download it as a PNG to send or print. It&rsquo;s made right here in your browser: nothing you type is uploaded or stored.</p></div>
<div class="maker">
<form class="panel" id="maker-form" onsubmit="return false" autocomplete="off">
<div class="field"><label for="headline">Occasion</label>
<select id="headline"><option>Happy birthday!</option><option>Congratulations!</option><option>Thank you!</option><option>Happy anniversary!</option><option>Happy holidays!</option><option>Just because!</option><option>A surprise for you!</option></select></div>
<div class="field"><label for="to">Recipient name</label><input id="to" type="text" maxlength="30" value="Alex" autocomplete="off"></div>
<div class="field"><label for="from">From</label><input id="from" type="text" maxlength="30" value="Sam" autocomplete="off"></div>
<div class="field"><label for="msg">Message</label><textarea id="msg" maxlength="140" aria-describedby="msg-count">A one-of-a-kind tee, made just for you. Your surprise is on its way!</textarea><p class="hint" id="msg-count">140 characters left</p></div>
<fieldset><legend>Colour theme</legend>
<div class="themes">
<label class="theme"><input type="radio" name="theme" value="sunny" checked><span><i style="background:#FFD93B"></i>Sunny</span></label>
<label class="theme"><input type="radio" name="theme" value="mint"><span><i style="background:#35E0B0"></i>Mint</span></label>
<label class="theme"><input type="radio" name="theme" value="lilac"><span><i style="background:#C9B8FF"></i>Lilac</span></label>
<label class="theme"><input type="radio" name="theme" value="pink"><span><i style="background:#FF4F9A"></i>Pink</span></label>
<label class="theme"><input type="radio" name="theme" value="cobalt"><span><i style="background:#3B4BFF"></i>Blue</span></label>
</div></fieldset>
<p class="hint">Not a voucher: this card holds no money and has no code. It&rsquo;s an announcement to give or send while the tee is on its way.</p>
</form>
<div class="preview">
<canvas id="card" width="1600" height="900" role="img" aria-label="Gift card preview"></canvas>
<noscript><p class="note">The card maker needs JavaScript. Everything runs in your browser.</p></noscript>
<div class="cta-row"><button class="btn" type="button" id="download">Download PNG</button></div>
<p id="status" role="status" aria-live="polite"></p>
</div>
</div>
</div></section>

<section class="band-cobalt cta-band"><div class="wrap">
<h2>Ready to order the gift?</h2>
<p class="lede" style="margin:0 auto;color:#fff">Order it in the SURPRISE tee app, then send the card to tell them it&rsquo;s coming.</p>
<div class="cta-row">{PLAY_BTN}<a class="btn-alt" href="/">How SURPRISE tee works</a></div>
</div></section>
"""
shell("/gift", "Give a SURPRISE tee: gift orders and a free gift card maker",
      "Send a SURPRISE tee as a gift: sealed surprise, your message in the box, price kept out, shipped to the recipient in the EU or US. Plus a free gift card maker.",
      gift, current="gift", extra_tail='<script src="/gift.js" defer></script>\n')

(ROOT / "robots.txt").write_text("User-agent: *\nAllow: /\n\nSitemap: " + BASE + "/sitemap.xml\n", encoding="utf-8")
(ROOT / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "".join(f"<url><loc>{BASE}{p}</loc></url>\n" for p in ["/", "/gift", "/privacy", "/terms", "/delete-account"]) + "</urlset>\n", encoding="utf-8")
