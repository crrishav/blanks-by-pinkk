# Blanks By Pinkk

A storefront built with SvelteKit and Tailwind: white pages, a text menu, a product grid on
light tiles, product pages with the photos beside a fixed panel, and the bag in a side panel. Online checkout stays closed until a live Stripe key is set.

```sh
npm install
npm run dev
```

## Products

The catalogue is `src/lib/data/catalog.json`. Prices and sizes there are placeholders.

- `images`: photo names without the extension, the front first and then the back shown
  on hover.
- `colors`: leave empty for a standalone card.

To add or change photos, put square-framed WebP files with a transparent background in
`media/products-original/` (front and back framed the same way, so the hover swap
lines up) and run `scripts/build-product-photos.sh`. It brightens them and writes
three sizes into `src/lib/assets/products/`. The brightness values are at the top of
the script.

## Two designs

The shop has two designs and a switch between them in the footer ("Original design" / "New
design"). The original (video behind the hoodies, the "+" zoom, the full-screen cart) lives in
`src/lib/original/` exactly as it was first built; the current one is in `src/lib/components/`.
Each visitor's choice is kept in their browser (`src/lib/look.svelte.js`), and `app.html` hides
the page until the chosen design is in place so the other never flashes. New visitors get the
current design. The original covers the shop and product pages; other pages use the current one.

## Welcome discount

The new design shows a popup a few seconds into a visitor's first visit, on virli's lace frame
in black and white, offering 10% off the first order with the code in `src/lib/promo.js` (PINKK10). It
shows once per browser. When email sign-ups are switched on it asks for an email first. Before
checkout opens, create the code in Stripe: a 10% coupon with a promotion code `PINKK10`, limited to
first-time orders and one use per customer.

## Custom embroidery

`/embroidery` (linked from every product page and the footer) takes a request: colour, quantity,
placement, notes and optional artwork (PNG, JPEG, WebP or PDF, up to 3 MB). `worker/embroidery.js`
checks it and passes it to the Kazi dashboard as a quote with the service "Embroidery (Blanks By
Pinkk)", where it shows on the Production page under "Website" with the artwork attached. The
dashboard limits requests to 10 an hour from one address; every request from this site reaches
it from Cloudflare, so in practice that is 10 an hour for the whole shop.

## Loading

Pages are built ahead of time. The product photos load first; the video and the back
views start only after the page has finished loading. Visitors who ask for reduced
motion or data saving get the still image instead of the video.

## Going back

The bag is a history entry of its own, so the browser's Back button closes it. Switching
between policies from their bottom menu replaces the entry, so one step back leaves the policy
pages. Picking another colour on a product page replaces the entry too.

## Policy pages

The pages in `src/routes/(legal)/` are written for UK consumers. Fill in your business
details in `src/lib/business.js`; anything left in square brackets shows highlighted on
the pages, and the shop does not link to them until none are left. Update the pages (and `lastUpdated`) before adding checkout, email sign-up,
analytics or any other new use of personal data.

## Hosting

The site is static files served by Cloudflare at blanksbypinkk.com. Settings are in
`wrangler.jsonc`, and caching headers in `static/_headers`. `worker/index.js` redirects to HTTPS,
keeps Cloudflare's analytics script off the pages and lets the video play on iPhones.

Pushing to `main` publishes the site: Cloudflare builds it from GitHub (settings under the
Worker's Builds section). To publish from this computer instead:

```sh
npx wrangler login   # once
npm run deploy
```

## Checkout

The cart sends the customer to Stripe Checkout; `worker/checkout.js` creates the payment,
taking prices from the catalogue. Delivery charges are in `src/lib/pricing.js`.

To try it on this computer, put a test key in `.dev.vars` (never commit it) as
`STRIPE_SECRET_KEY=sk_test_...`, run `npm run preview:cf` and open
http://localhost:8787. `npm run dev` has no checkout service. To open it on the live
site, set a live key with `npx wrangler secret put STRIPE_SECRET_KEY`.

Before setting a live key:

- Make a test payment from start to finish.
- Add the seller's name and a geographic address (a business address service is fine) to
  `src/lib/business.js`; UK distance-selling rules need both shown before taking orders.
- Replace the placeholder prices and sizes in the catalogue. Stock is not tracked.
- Update the Terms, Privacy and Delivery pages, which still say no orders are taken.
- The back link on Stripe's page goes to the home page with the cart closed
  (`cancel_url` in `worker/checkout.js`).

## Order tracker

`/admin` lists every paid order straight from Stripe: customer, address, items, what was paid,
Stripe's fee and the net, refunds, and the Kazi dashboard number with a link to the dashboard.
It also totals what still has to be sent by product and size, marks an order sent with the
carrier and tracking number (Royal Mail gets a tracking link automatically) and can email the
customer, resends an order the dashboard missed, and exports a CSV for the accounts. Whatever the
shop adds to an order is kept in the Stripe payment's metadata, so there is no database.

It needs `npx wrangler secret put ADMIN_PASSWORD` (at least 16 characters). The Stripe key then
needs these permissions if it is a restricted key: Checkout Sessions write, PaymentIntents
write, Charges read and Balance transactions read.

## Email

- `hello@blanksbypinkk.com`: Cloudflare Email Routing forwards it to a personal inbox
  (Email > Email Routing in the Cloudflare dashboard, which also adds the MX and SPF records).
- Receipts: Stripe emails the customer a receipt for every payment. Turn this on under Settings >
  Customer emails > Successful payments; the Terms rely on it.
- Shop emails (dispatch notices, new-order alerts to the owner) go through Resend. Verify
  `blanksbypinkk.com` in Resend, then set `RESEND_API_KEY` (secret), and `MAIL_FROM` such as
  `Blanks By Pinkk <orders@blanksbypinkk.com>` and `ORDER_ALERT_TO` (the owner's inbox) as
  variables. Without them nothing is sent and the tracker says so.

## Email sign-ups

The newsletter sign-up in the footer keeps addresses in a KV namespace and shows them in the
tracker. It is hidden until the namespace exists:

```sh
npx wrangler kv namespace create SIGNUPS
```

then add the printed binding to `wrangler.jsonc` under `kv_namespaces`.

## Test

`npm run test:e2e` builds the site and runs a customer through it under `wrangler dev`: sign-up,
buying a hoodie, the paid order reaching the dashboard and the owner, then the tracker marking it
sent and emailing the customer. Stripe, the dashboard and Resend are replaced by
`tests/e2e/stand-in.mjs`, so nothing real is charged or sent. The first run needs
`npx playwright install chromium`.

## Orders in the dashboard

`worker/orders.js` takes Stripe's notice of a paid order and sends it to the Kazi dashboard
(Production page, "Website"). In Stripe, add a webhook for
`https://blanksbypinkk.com/api/stripe-webhook` with the events
`checkout.session.completed` and `checkout.session.async_payment_succeeded`, then set its
signing secret with `npx wrangler secret put STRIPE_WEBHOOK_SECRET`. Once the dashboard has an order, its
number (WEB-...) is written onto the Stripe payment, where the order tracker shows it.

## Font

The whole site uses Questrial (SIL Open Font License), bundled through
`@fontsource/questrial`. It comes in regular weight only.
