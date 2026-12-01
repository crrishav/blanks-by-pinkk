/**
 * `/api/stripe-webhook`: Stripe calls this when an order is paid, and the order is passed to
 * the Kazi dashboard, where it appears on the Production page under "Website".
 *
 * The dashboard's rules are in docs/dashboard-link.md in the kazi-platform repository.
 * Anything other than success is answered with an error, so Stripe sends the order again
 * later (for up to three days, in live mode). The dashboard keeps one order per `key`, so a
 * repeat never makes a second order.
 *
 * Once stored, the dashboard's order number is written onto the Stripe payment (`kazi_ref`), where
 * the order tracker shows it, and a new order is emailed to `ORDER_ALERT_TO` if email is set up.
 *
 * Secrets: `STRIPE_WEBHOOK_SECRET`, and optionally `DASHBOARD_REPLAY_SECRET` (the dashboard's
 * `WEBSITE_ORDERS_REPLAY_SECRET`) to lift its hourly limits. Test payments are not passed
 * on unless `DASHBOARD_SEND_TEST` is "1".
 */
import catalog from '../src/lib/data/catalog.json' with { type: 'json' };
import { money } from '../src/lib/pricing.js';
import { sendMail } from './mail.js';
import { setPaymentMetadata, stripeKey } from './stripe.js';

const DASHBOARD = 'https://kazimfg.com.np';
const PAID_EVENTS = ['checkout.session.completed', 'checkout.session.async_payment_succeeded'];
/** The dashboard takes at most this many item lines. */
const MAX_ITEMS = 10;
const SWATCHES = { Burgundy: '#7B1E2B', Brown: '#6F4A2F', Black: '#111111', Grey: '#BFBFBA' };

const encoder = new TextEncoder();
const hex = (text) => Uint8Array.from(text.match(/../g) ?? [], (pair) => parseInt(pair, 16));

/** Did Stripe send this, within the last five minutes? */
async function signedByStripe(body, header, secret) {
	const parts = (header ?? '').split(',').map((part) => part.split('='));
	const time = parts.find(([name]) => name === 't')?.[1];
	if (!time || Math.abs(Date.now() / 1000 - Number(time)) > 300) return false;
	const key = await crypto.subtle.importKey(
		'raw',
		encoder.encode(secret),
		{ name: 'HMAC', hash: 'SHA-256' },
		false,
		['verify']
	);
	for (const [name, value] of parts) {
		if (name !== 'v1' || !/^[0-9a-f]{64}$/.test(value)) continue;
		if (await crypto.subtle.verify('HMAC', key, hex(value), encoder.encode(`${time}.${body}`))) {
			return true;
		}
	}
	return false;
}

/** The dashboard wants a uuid; the same payment must always give the same one. */
async function orderKey(sessionId) {
	const digest = await crypto.subtle.digest('SHA-256', encoder.encode(sessionId));
	const bytes = new Uint8Array(digest).slice(0, 16);
	bytes[6] = (bytes[6] & 0x0f) | 0x40;
	bytes[8] = (bytes[8] & 0x3f) | 0x80;
	const h = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
	return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

/** The cart as written into the payment by `checkout.js`: "id:size:qty,…". */
export function readCart(text) {
	return text.split(',').map((entry) => {
		const [id, size, qty] = entry.split(':');
		const product = catalog.products.find((p) => p.id === id);
		// A product removed since the order was paid is still passed on, by its id.
		return { name: product?.name ?? id, colour: product?.color, size, qty: Number(qty) };
	});
}

/** One dashboard line per product, with the sizes in its label. */
function itemsFor(lines) {
	const products = Map.groupBy(lines, (line) => line.name);
	const items = [...products].map(([name, sizes]) => {
		const { colour } = sizes[0];
		return {
			garment: 'hoodie',
			label: `${name}: ${sizes.map((s) => `size ${s.size} x${s.qty}`).join(', ')}`,
			colour: SWATCHES[colour] ? { hex: SWATCHES[colour], label: colour } : null,
			qty: sizes.reduce((sum, s) => sum + s.qty, 0)
		};
	});
	if (items.length <= MAX_ITEMS) return items;
	const rest = items.splice(MAX_ITEMS - 1);
	const qty = rest.reduce((sum, item) => sum + item.qty, 0);
	return [...items, { garment: 'hoodie', label: 'More items: see the note', qty }];
}

export async function dashboardOrder(session, test) {
	const lines = readCart(session.metadata.cart);
	const delivery =
		session.collected_information?.shipping_details ?? session.shipping_details ?? {};
	const customer = session.customer_details ?? {};
	const address = delivery.address ?? customer.address ?? {};
	const name = delivery.name || customer.name || 'Shop customer';
	const message = [
		`${test ? 'TEST PAYMENT, DO NOT MAKE. ' : ''}PAID order from blanksbypinkk.com.`,
		`Paid: ${money(session.amount_total)} (delivery ${money(session.total_details?.amount_shipping ?? 0)}).`,
		'',
		...lines.map((l) => `${l.name}, size ${l.size} x ${l.qty}`),
		'',
		'Deliver to:',
		name,
		...['line1', 'line2', 'city', 'state', 'postal_code', 'country'].map((part) => address[part]),
		'',
		`Stripe reference: ${session.payment_intent ?? session.id}`
	]
		.filter((line) => line !== null && line !== undefined)
		.join('\n');

	return {
		v: 1,
		key: await orderKey(session.id),
		kind: 'quote',
		contact: {
			name,
			email: customer.email,
			phone: customer.phone ?? '',
			// The dashboard lists an order under the company, which marks it as from this shop.
			company: `${test ? 'TEST ' : ''}Blanks By Pinkk`
		},
		items: itemsFor(lines),
		service: 'Blanks By Pinkk shop order, already paid',
		message,
		source: { page: '/blanks-by-pinkk' },
		hp: ''
	};
}

export async function stripeWebhook(request, env) {
	if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 });
	if (!env.STRIPE_WEBHOOK_SECRET) return new Response('Not set up', { status: 503 });

	const body = await request.text();
	const signature = request.headers.get('stripe-signature');
	if (!(await signedByStripe(body, signature, env.STRIPE_WEBHOOK_SECRET))) {
		return new Response('Bad signature', { status: 400 });
	}

	const event = JSON.parse(body);
	const session = event.data?.object;
	// Other events, unpaid orders and other shops on the same Stripe account are not ours.
	if (
		!PAID_EVENTS.includes(event.type) ||
		session?.payment_status !== 'paid' ||
		session.metadata?.shop !== 'blanksbypinkk'
	) {
		return new Response('Ignored');
	}
	const test = !event.livemode;
	if (test && env.DASHBOARD_SEND_TEST !== '1') return new Response('Test payment not sent on');

	try {
		const stored = await sendToDashboard(env, session, test);
		await recordOrder(request, env, session, stored);
		return new Response(`Stored as ${stored.ref}`);
	} catch (error) {
		console.error(`Order ${session.id} did not reach the dashboard.`, error);
		return new Response('The dashboard did not take the order', { status: 502 });
	}
}

/** Sends a paid order to the dashboard. The same payment always gives the same dashboard order. */
export async function sendToDashboard(env, session, test) {
	const headers = { 'content-type': 'application/json' };
	if (env.DASHBOARD_REPLAY_SECRET) headers['x-replay-secret'] = env.DASHBOARD_REPLAY_SECRET;
	const response = await fetch(`${env.DASHBOARD_URL || DASHBOARD}/api/website-orders`, {
		method: 'POST',
		headers,
		body: JSON.stringify(await dashboardOrder(session, test))
	});
	const result = await response.json();
	if (!response.ok || result.ok !== true) {
		throw new Error(`Dashboard ${response.status}: ${result.field ?? ''} ${result.error}`);
	}
	return { ref: result.ref, duplicate: result.duplicate === true };
}

/**
 * Tells the shop owner, then notes the dashboard number on the payment. A failed note is answered
 * with an error, so Stripe sends the order again; the dashboard keeps it as one order, and the
 * owner is told only the first time.
 */
async function recordOrder(request, env, session, stored) {
	if (!stored.duplicate && env.ORDER_ALERT_TO) await alertOwner(request, env, session, stored);
	const key = stripeKey(env, new URL(request.url));
	if (key && session.payment_intent) {
		await setPaymentMetadata(env, key, session.payment_intent, { kazi_ref: stored.ref });
	}
}

async function alertOwner(request, env, session, stored) {
	const lines = readCart(session.metadata.cart);
	const customer = session.customer_details ?? {};
	try {
		await sendMail(env, {
			to: env.ORDER_ALERT_TO,
			subject: `New order ${stored.ref}: ${money(session.amount_total)}`,
			text: [
				`${customer.name ?? 'A customer'} (${customer.email ?? 'no email'}) paid ${money(session.amount_total)}.`,
				'',
				...lines.map((l) => `${l.name}, size ${l.size} x ${l.qty}`),
				'',
				`Kazi dashboard: ${stored.ref}`,
				`Orders: https://${new URL(request.url).host}/admin`
			].join('\n'),
			replyTo: customer.email
		});
	} catch (error) {
		// The order itself is safe; a missed alert should not make Stripe resend it.
		console.error('Order alert not sent', error);
	}
}
