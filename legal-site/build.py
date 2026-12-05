#!/usr/bin/env python3
"""Build the three static pages. Run: python3 build.py"""
import pathlib
ROOT = pathlib.Path(__file__).parent
UPDATED = "5 December 2026"
EMAIL = "support@surprisetee.com"

def page(slug, title, desc, body, extra_head="", extra_tail=""):
    html = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta name="color-scheme" content="light">
<link rel="icon" type="image/png" href="/icon.png">
<link rel="preload" href="/fonts/lilita-one.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/style.css">
{extra_head}</head>
<body>
<header class="top"><img src="/icon.png" alt="" width="48" height="48"><a class="brand" href="/">SURPRISE tee</a>
<nav><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/delete-account">Delete account</a></nav></header>
<main>
<div class="card">
{body}
</div>
</main>
<footer><a href="/privacy">Privacy policy</a><a href="/terms">Terms of sale</a><a href="/delete-account">Delete account</a><br>
SURPRISE tee · App: com.surprisetee.app · <a href="mailto:{EMAIL}">{EMAIL}</a></footer>
{extra_tail}</body>
</html>
"""
    d = ROOT / slug if slug else ROOT
    d.mkdir(exist_ok=True)
    (d / "index.html").write_text(html, encoding="utf-8")

SELLER = f"""<div class="seller"><strong>Seller / data controller:</strong> REDLER SHAHAR (entreprise individuelle)<br>
SIREN 942664657<br>
60 rue François Ier, 75008 Paris, France<br>
Contact: <a href="mailto:{EMAIL}">{EMAIL}</a></div>"""

# ---------------------------------------------------------------- privacy
privacy = f"""<h1>Privacy policy</h1>
<p class="meta">SURPRISE tee (Android app <code>com.surprisetee.app</code>) · Last updated {UPDATED}</p>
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
</table>
<p>We do not see or store your card number. You pay on Stripe's hosted checkout page. We do not collect your precise location, contacts, photos library (we only receive the file you pick) or advertising ID. The app contains no advertising and no third-party analytics or tracking SDKs. This website uses no cookies and no analytics.</p>
<p>If you use the app without an account, your quiz answers stay on your phone.</p>

<h2>Why we use it and on what legal basis</h2>
<ul>
<li><strong>To make and deliver your order</strong> (account, order, delivery, artwork, tracking, support about an order). Basis: performing the contract with you (GDPR Art. 6(1)(b)).</li>
<li><strong>To suggest a surprise design</strong> from your quiz answers. Basis: contract. The suggestion is a simple match against our own catalogue, not profiling with legal effects.</li>
<li><strong>To keep accounting and tax records</strong> for orders. Basis: legal obligation (Art. 6(1)(c)).</li>
<li><strong>To keep the service secure, prevent abuse and handle disputes or defects.</strong> Basis: our legitimate interests (Art. 6(1)(f)).</li>
</ul>
<p>We do not sell personal data and we do not use it for advertising.</p>

<h2>Who receives it</h2>
<ul>
<li><strong>Supabase</strong> hosts our database, sign-in and private file storage. Our project is in the EU (Paris, France).</li>
<li><strong>Stripe</strong> processes the payment on its hosted checkout page. Stripe collects your card and billing details and your email under its own privacy policy and shares the result of the payment with us.</li>
<li><strong>Gelato</strong> prints and ships your tee. We send it the recipient's name, delivery address, optional email, size, the print file and, for a Custom tee, your artwork. Gelato's production partners and the delivery carriers see what they need to print and deliver the parcel. Gift orders carry no price in the box.</li>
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

# ---------------------------------------------------------------- index
index = f"""<div class="hero">
<img class="wordmark" src="/logo.svg" alt="SURPRISE tee">
<h1>A tee they didn&rsquo;t see coming.</h1>
<p class="meta">One-off printed T-shirts, made when you order. For you, or as a gift sent straight to someone else. Ships to the EU and the United States.</p>
</div>

<div class="modes">
  <div class="mode">
    <h2>Complete Surprise</h2>
    <p>Answer a short style quiz. We pick a design that fits your answers and print it. You won&rsquo;t see the print until it arrives &mdash; that&rsquo;s the point.</p>
  </div>
  <div class="mode">
    <h2>Custom</h2>
    <p>Upload your own artwork, or write a line of text. We print what you send, on a tee for you or for someone else.</p>
  </div>
</div>

<p>Gift orders leave the price out of the box and can include a message. Prices are in euros in the EU and dollars in the US:</p>
<ul class="prices">
  <li>Complete Surprise: €34 or $39, plus shipping</li>
  <li>Custom: €39 or $44, plus shipping</li>
  <li>Shipping: €6.90 or $7.90</li>
</ul>

<p><a class="play" href="https://play.google.com/store/apps/details?id=com.surprisetee.app">Get it on Google Play</a></p>
<p class="meta">Android app <code>com.surprisetee.app</code>.</p>
"""
page("", "SURPRISE tee", "One-off printed tees: a Complete Surprise from a style quiz, or a Custom print. For you or as a gift. Ships to the EU and the US.", index)
