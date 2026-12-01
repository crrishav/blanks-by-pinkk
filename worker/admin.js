/**
 * `/api/admin/*`: the order tracker behind `/admin`. Orders are read straight from Stripe, so
 * there is no copy to keep in step; what the shop adds to an order (the Kazi dashboard number,
 * when and how it was sent) is stored on the Stripe payment's metadata.
 *
 * Needs `ADMIN_PASSWORD` (at least 16 characters) and a Stripe key that can read Checkout
 * Sessions and write PaymentIntents. Sign-ups need the `SIGNUPS` KV binding.
 */
import { business } from '../src/lib/business.js';
import { mailReady, sendMail } from './mail.js';
import { readCart, sendToDashboard } from './orders.js';
import { setPaymentMetadata, stripe, stripeKey } from './stripe.js';

const SESSION_DAYS = 14;
const MAX_PAGES = 10;
const SHOP = 'blanksbypinkk';
const encoder = new TextEncoder();

const reply = (body, status = 200, headers = {}) =>
	Response.json(body, {
		status,
		headers: { 'cache-control': 'no-store', 'x-robots-tag': 'noindex', ...headers }
	});

const passwordSet = (env) => (env.ADMIN_PASSWORD ?? '').length >= 16;

async function hmacKey(env) {
	return crypto.subtle.importKey(
		'raw',
		encoder.encode(`bbp-admin:${env.ADMIN_PASSWORD}`),
		{ name: 'HMAC', hash: 'SHA-256' },
		false,
		['sign', 'verify']
	);
}

const b64url = (bytes) =>
	btoa(String.fromCharCode(...new Uint8Array(bytes)))
		.replaceAll('+', '-')
		.replaceAll('/', '_')
		.replace(/=+$/, '');

const unb64url = (text) =>
	Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));

async function makeToken(env) {
	const expires = Math.floor(Date.now() / 1000) + SESSION_DAYS * 86400;
	const signature = await crypto.subtle.sign('HMAC', await hmacKey(env), encoder.encode(`${expires}`));
	return `${expires}.${b64url(signature)}`;
}

/** Live (https) uses a locked-down `__Host-` cookie; plain http only happens on this computer. */
const cookieName = (url) => (url.protocol === 'https:' ? '__Host-bbp_admin' : 'bbp_admin');

async function signedIn(request, env) {
	if (!passwordSet(env)) return false;
	const COOKIE = cookieName(new URL(request.url));
	const cookie = (request.headers.get('cookie') ?? '')
		.split(';')
		.map((part) => part.trim())
		.find((part) => part.startsWith(`${COOKIE}=`));
	const [expires, signature] = (cookie?.slice(COOKIE.length + 1) ?? '').split('.');
	if (!/^\d+$/.test(expires ?? '') || Number(expires) < Date.now() / 1000 || !signature) return false;
	try {
		return await crypto.subtle.verify('HMAC', await hmacKey(env), unb64url(signature), encoder.encode(expires));
	} catch {
		return false;
	}
}

/** Compares without leaking how much of the guess was right through the time taken. */
async function samePassword(guess, actual) {
	const [a, b] = await Promise.all(
		[guess, actual].map((text) => crypto.subtle.digest('SHA-256', encoder.encode(text)))
	);
	return crypto.subtle.timingSafeEqual
		? crypto.subtle.timingSafeEqual(a, b)
		: b64url(a) === b64url(b);
}

const sessionCookie = (url, value, maxAge) =>
	`${cookieName(url)}=${value}; Path=/;${url.protocol === 'https:' ? ' Secure;' : ''} HttpOnly; SameSite=Strict; Max-Age=${maxAge}`;

/** The parts of a paid order the tracker shows. */
function orderView(session) {
	const intent = typeof session.payment_intent === 'object' ? session.payment_intent : null;
	const charge = typeof intent?.latest_charge === 'object' ? intent.latest_charge : null;
	const balance = typeof charge?.balance_transaction === 'object' ? charge.balance_transaction : null;
	const meta = intent?.metadata ?? {};
	const delivery = session.collected_information?.shipping_details ?? session.shipping_details ?? {};
	const customer = session.customer_details ?? {};
	const refunded = charge?.amount_refunded ?? 0;
	const status =
		session.payment_status !== 'paid'
			? 'pending'
			: refunded >= session.amount_total
				? 'refunded'
				: meta.dispatched_at
					? 'dispatched'
					: 'to send';
	return {
		id: session.id,
		paymentIntent: intent?.id ?? session.payment_intent ?? null,
		created: session.created,
		live: session.livemode,
		status,
		customer: { name: delivery.name || customer.name || '', email: customer.email ?? '', phone: customer.phone ?? '' },
		address: delivery.address ?? customer.address ?? null,
		items: readCart(session.metadata?.cart ?? ''),
		total: session.amount_total,
		delivery: session.total_details?.amount_shipping ?? 0,
		discount: session.total_details?.amount_discount ?? 0,
		fee: balance?.fee ?? null,
		net: balance ? balance.net - refunded : null,
		refunded,
		kaziRef: meta.kazi_ref || null,
		dispatchedAt: meta.dispatched_at || null,
		carrier: meta.carrier || null,
		tracking: meta.tracking || null,
		trackingUrl: meta.tracking_url || null
	};
}

async function listOrders(env, key) {
	const orders = [];
	let after = null;
	for (let page = 0; page < MAX_PAGES; page++) {
		const query = new URLSearchParams({ limit: '100', status: 'complete' });
		query.append('expand[]', 'data.payment_intent.latest_charge.balance_transaction');
		if (after) query.set('starting_after', after);
		const result = await stripe(env, key, `checkout/sessions?${query}`);
		for (const session of result.data) {
			if (session.metadata?.shop === SHOP) orders.push(orderView(session));
		}
		if (!result.has_more || !result.data.length) break;
		after = result.data.at(-1).id;
	}
	return orders;
}

async function getSession(env, key, id) {
	if (!/^cs_(test|live)_[A-Za-z0-9]+$/.test(id ?? '')) return null;
	const query = new URLSearchParams();
	query.append('expand[]', 'payment_intent.latest_charge.balance_transaction');
	const session = await stripe(env, key, `checkout/sessions/${id}?${query}`);
	return session.metadata?.shop === SHOP ? session : null;
}

const ROYAL_MAIL = (number) =>
	`https://www.royalmail.com/track-your-item#/tracking-results/${encodeURIComponent(number)}`;

function trackingLink(carrier, number, given) {
	if (given) return /^https:\/\/[^\s]+$/.test(given) ? given : null;
	return /royal\s*mail/i.test(carrier) && number ? ROYAL_MAIL(number) : null;
}

async function dispatch(env, key, input) {
	const session = await getSession(env, key, input?.id);
	if (!session) return reply({ error: 'No such order' }, 404);
	const order = orderView(session);
	const carrier = String(input.carrier ?? '').trim().slice(0, 60);
	const tracking = String(input.tracking ?? '').trim().slice(0, 80);
	const url = trackingLink(carrier, tracking, String(input.trackingUrl ?? '').trim());
	if (input.trackingUrl && !url) return reply({ error: 'The tracking link must start with https://' }, 400);

	await setPaymentMetadata(env, key, order.paymentIntent, {
		dispatched_at: new Date().toISOString(),
		carrier,
		tracking,
		tracking_url: url
	});

	let emailed = false;
	if (input.notify && order.customer.email && mailReady(env)) {
		const first = order.customer.name.split(' ')[0] || 'there';
		emailed = await sendMail(env, {
			to: order.customer.email,
			replyTo: business.email,
			subject: 'Your Blanks By Pinkk order is on its way',
			text: [
				`Hi ${first},`,
				'',
				'Your order has been sent.',
				'',
				...order.items.map((l) => `${l.name}, size ${l.size} x ${l.qty}`),
				'',
				carrier ? `Carrier: ${carrier}` : null,
				tracking ? `Tracking number: ${tracking}` : null,
				url ? `Track it: ${url}` : null,
				'',
				`Questions? Reply to this email or write to ${business.email}.`,
				'',
				'Blanks By Pinkk'
			]
				.filter((line) => line !== null)
				.join('\n')
		});
	}
	return reply({ ok: true, emailed });
}

async function resendToKazi(env, key, input) {
	const session = await getSession(env, key, input?.id);
	if (!session || session.payment_status !== 'paid') return reply({ error: 'No such paid order' }, 404);
	const stored = await sendToDashboard(env, session, !session.livemode);
	const intent = session.payment_intent?.id ?? session.payment_intent;
	await setPaymentMetadata(env, key, intent, { kazi_ref: stored.ref });
	return reply({ ok: true, ref: stored.ref });
}

const csvCell = (value) => {
	const text = String(value ?? '');
	// A leading = + - @ would run as a formula in a spreadsheet.
	const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
	return /[",\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
};

const pounds = (pence) => (pence === null ? '' : (pence / 100).toFixed(2));

function ordersCsv(orders) {
	const head = [
		'Date', 'Stripe payment', 'Kazi ref', 'Status', 'Customer', 'Email', 'Items', 'Goods',
		'Delivery', 'Discount', 'Gross', 'Stripe fee', 'Refunded', 'Net', 'Dispatched', 'Carrier', 'Tracking', 'Live'
	];
	const rows = orders.map((o) => [
		new Date(o.created * 1000).toISOString().slice(0, 10),
		o.paymentIntent,
		o.kaziRef,
		o.status,
		o.customer.name,
		o.customer.email,
		o.items.map((l) => `${l.name} ${l.size} x${l.qty}`).join('; '),
		pounds(o.total - o.delivery + o.discount),
		pounds(o.delivery),
		pounds(o.discount),
		pounds(o.total),
		pounds(o.fee),
		pounds(o.refunded),
		pounds(o.net),
		o.dispatchedAt?.slice(0, 10),
		o.carrier,
		o.tracking,
		o.live ? 'yes' : 'test'
	]);
	return [head, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n');
}

async function listSignups(env) {
	const signups = [];
	let cursor;
	do {
		const page = await env.SIGNUPS.list({ prefix: 'signup:', cursor });
		for (const entry of page.keys) {
			signups.push({ email: entry.name.slice('signup:'.length), at: entry.metadata?.at ?? null });
		}
		cursor = page.list_complete ? null : page.cursor;
	} while (cursor);
	return signups.sort((a, b) => (b.at ?? '').localeCompare(a.at ?? ''));
}

export async function admin(request, env) {
	const url = new URL(request.url);
	const path = url.pathname.slice('/api/admin'.length);

	if (!passwordSet(env)) return reply({ error: 'The order tracker is not set up' }, 503);
	if (request.method === 'POST' && request.headers.get('origin') !== url.origin) {
		return reply({ error: 'Forbidden' }, 403);
	}

	if (path === '/login' && request.method === 'POST') {
		const { password } = (await request.json().catch(() => null)) ?? {};
		if (typeof password !== 'string' || !(await samePassword(password, env.ADMIN_PASSWORD))) {
			await new Promise((resolve) => setTimeout(resolve, 1000));
			return reply({ error: 'Wrong password' }, 401);
		}
		return reply({ ok: true }, 200, { 'set-cookie': sessionCookie(url, await makeToken(env), SESSION_DAYS * 86400) });
	}
	if (path === '/logout' && request.method === 'POST') {
		return reply({ ok: true }, 200, { 'set-cookie': sessionCookie(url, '', 0) });
	}

	if (!(await signedIn(request, env))) return reply({ error: 'Signed out' }, 401);

	const key = stripeKey(env, url);
	try {
		if (path === '/status' && request.method === 'GET') {
			return reply({
				stripe: Boolean(key),
				email: mailReady(env),
				alerts: Boolean(env.ORDER_ALERT_TO && mailReady(env)),
				webhook: Boolean(env.STRIPE_WEBHOOK_SECRET),
				signups: Boolean(env.SIGNUPS),
				dashboard: env.DASHBOARD_URL || 'https://kazimfg.com.np'
			});
		}
		if (path === '/signups' && request.method === 'GET') {
			if (!env.SIGNUPS) return reply({ signups: [] });
			return reply({ signups: await listSignups(env) });
		}
		if (path === '/signups/delete' && request.method === 'POST') {
			const { email } = (await request.json().catch(() => null)) ?? {};
			if (!env.SIGNUPS || typeof email !== 'string') return reply({ error: 'No such sign-up' }, 404);
			await env.SIGNUPS.delete(`signup:${email.toLowerCase()}`);
			return reply({ ok: true });
		}

		if (!key) return reply({ error: 'Stripe is not connected' }, 503);
		if (path === '/orders' && request.method === 'GET') return reply({ orders: await listOrders(env, key) });
		if (path === '/orders.csv' && request.method === 'GET') {
			return new Response(ordersCsv(await listOrders(env, key)), {
				headers: {
					'content-type': 'text/csv; charset=utf-8',
					'content-disposition': `attachment; filename="blanks-by-pinkk-orders-${new Date().toISOString().slice(0, 10)}.csv"`,
					'cache-control': 'no-store'
				}
			});
		}
		const input = request.method === 'POST' ? await request.json().catch(() => null) : null;
		if (path === '/dispatch' && request.method === 'POST') return dispatch(env, key, input);
		if (path === '/send-to-kazi' && request.method === 'POST') return resendToKazi(env, key, input);
		return reply({ error: 'Not found' }, 404);
	} catch (error) {
		console.error(error);
		return reply({ error: 'Something went wrong talking to Stripe or the dashboard. Try again.' }, 502);
	}
}
