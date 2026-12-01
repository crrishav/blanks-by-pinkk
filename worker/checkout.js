/**
 * `/api/checkout`: payment through Stripe Checkout. The customer enters their address and
 * pays on Stripe's page, so card details never reach this site.
 *
 * - GET: is checkout open?
 * - GET ?session_id=…: has this order been paid?
 * - POST { items: [{ id, size, qty }] }: start a payment and return the page to go to.
 *
 * Needs the `STRIPE_SECRET_KEY` secret. A test key only works on this computer, so the
 * public site can never offer a checkout that takes no real money.
 */
import catalog from '../src/lib/data/catalog.json' with { type: 'json' };
import { deliveryFor } from '../src/lib/pricing.js';

const SESSIONS = 'https://api.stripe.com/v1/checkout/sessions';
const MAX_LINES = 20;
const MAX_QTY = 10;

const reply = (body, status = 200) =>
	Response.json(body, { status, headers: { 'cache-control': 'no-store' } });

function stripeKey(env, url) {
	const key = env.STRIPE_SECRET_KEY;
	if (!key) return null;
	const local = url.hostname === 'localhost' || url.hostname === '127.0.0.1';
	return local || /^(sk|rk)_live_/.test(key) ? key : null;
}

/** The cart as sent by the browser, priced from the catalogue. Null if anything is off. */
function priceCart(items) {
	if (!Array.isArray(items) || !items.length || items.length > MAX_LINES) return null;
	const lines = items.map((item) => {
		const product = catalog.products.find((p) => p.id === item?.id);
		const size = product?.sizes.find((s) => s.size === item.size && !s.soldOut);
		const { qty } = item ?? {};
		if (!size || !Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) return null;
		return {
			id: product.id,
			size: size.size,
			name: `${product.name}, size ${size.size}`,
			pence: product.price * 100,
			qty
		};
	});
	return lines.includes(null) ? null : lines;
}

function sessionParams(lines, origin) {
	const subtotal = lines.reduce((sum, line) => sum + line.pence * line.qty, 0);
	const delivery = deliveryFor(subtotal);
	const params = new URLSearchParams({
		mode: 'payment',
		locale: 'en-GB',
		// Read back by `orders.js` once the order is paid.
		'metadata[shop]': 'blanksbypinkk',
		'metadata[cart]': lines.map((line) => `${line.id}:${line.size}:${line.qty}`).join(','),
		success_url: `${origin}/order-complete?session_id={CHECKOUT_SESSION_ID}`,
		cancel_url: `${origin}/`,
		allow_promotion_codes: 'true',
		'shipping_address_collection[allowed_countries][0]': 'GB',
		'shipping_options[0][shipping_rate_data][type]': 'fixed_amount',
		'shipping_options[0][shipping_rate_data][display_name]': delivery
			? 'Standard delivery'
			: 'Free delivery',
		'shipping_options[0][shipping_rate_data][fixed_amount][amount]': delivery,
		'shipping_options[0][shipping_rate_data][fixed_amount][currency]': 'gbp',
		'custom_text[submit][message]': `By paying you agree to our [terms](${origin}/terms) and [returns policy](${origin}/returns).`
	});
	lines.forEach((line, i) => {
		const at = `line_items[${i}]`;
		params.set(`${at}[quantity]`, line.qty);
		params.set(`${at}[price_data][currency]`, 'gbp');
		params.set(`${at}[price_data][unit_amount]`, line.pence);
		params.set(`${at}[price_data][product_data][name]`, line.name);
	});
	return params;
}

async function stripe(key, address, body) {
	const response = await fetch(address, {
		method: body ? 'POST' : 'GET',
		headers: { authorization: `Bearer ${key}` },
		body
	});
	const data = await response.json();
	if (!response.ok) throw new Error(`Stripe ${response.status}: ${data.error?.message}`);
	return data;
}

export async function checkout(request, env) {
	const url = new URL(request.url);
	const key = stripeKey(env, url);

	try {
		if (request.method === 'GET') {
			const id = url.searchParams.get('session_id');
			if (id === null) return reply({ open: Boolean(key) });
			if (!key || !/^cs_(test|live)_[A-Za-z0-9]+$/.test(id)) return reply({ error: 'Not found' }, 404);
			const session = await stripe(key, `${SESSIONS}/${id}`);
			// Only the outcome: the session also holds the customer's name and address.
			return reply({
				complete: session.status === 'complete',
				paid: session.payment_status === 'paid'
			});
		}

		if (request.method !== 'POST') return reply({ error: 'Method not allowed' }, 405);
		// Only pages on this site may start a payment.
		if (request.headers.get('origin') !== url.origin) return reply({ error: 'Forbidden' }, 403);
		if (!key) return reply({ error: 'Checkout is not open' }, 503);

		const lines = priceCart((await request.json().catch(() => null))?.items);
		if (!lines) return reply({ error: 'Something in your cart is no longer available' }, 400);

		const session = await stripe(key, SESSIONS, sessionParams(lines, url.origin));
		return reply({ url: session.url });
	} catch (error) {
		console.error(error);
		return reply({ error: 'Payment could not be started. Please try again.' }, 502);
	}
}
