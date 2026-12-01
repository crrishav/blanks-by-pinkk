/**
 * Stand-ins for Stripe, the Kazi dashboard and Resend, for the end-to-end test. Only the calls
 * the shop makes are answered. Stripe's hosted payment page is `/pay/:id`: opening it pays the
 * order and sends the signed webhook to the shop, as Stripe would.
 */
import { createHmac } from 'node:crypto';
import { createServer } from 'node:http';

export function startStandIn({ port, shop, webhookSecret }) {
	const sessions = new Map();
	const dashboard = new Map();
	const mail = [];
	let count = 0;

	const json = (res, status, body) => {
		res.writeHead(status, { 'content-type': 'application/json' });
		res.end(JSON.stringify(body));
	};
	const read = (req) =>
		new Promise((resolve) => {
			let body = '';
			req.on('data', (chunk) => (body += chunk));
			req.on('end', () => resolve(body));
		});
	const form = (text) => {
		const out = {};
		for (const [key, value] of new URLSearchParams(text)) out[key] = value;
		return out;
	};
	const metadata = (fields, prefix) =>
		Object.fromEntries(
			Object.entries(fields)
				.filter(([k]) => k.startsWith(`${prefix}[`))
				.map(([k, v]) => [k.slice(prefix.length + 1, -1), v])
		);

	function expanded(session) {
		const intent = session.intent;
		return {
			...session.public,
			payment_intent: {
				id: intent.id,
				metadata: intent.metadata,
				latest_charge: {
					id: `ch_${intent.id}`,
					amount_refunded: 0,
					balance_transaction: {
						fee: Math.round(session.public.amount_total * 0.015) + 20,
						net: session.public.amount_total - (Math.round(session.public.amount_total * 0.015) + 20)
					}
				}
			}
		};
	}

	const server = createServer(async (req, res) => {
		const url = new URL(req.url, `http://127.0.0.1:${port}`);
		const body = await read(req);

		if (url.pathname === '/v1/checkout/sessions' && req.method === 'POST') {
			const f = form(body);
			const id = `cs_test_${String(++count).padStart(4, '0')}abc`;
			let subtotal = 0;
			for (let i = 0; f[`line_items[${i}][quantity]`]; i++) {
				subtotal += Number(f[`line_items[${i}][quantity]`]) * Number(f[`line_items[${i}][price_data][unit_amount]`]);
			}
			const shipping = Number(f['shipping_options[0][shipping_rate_data][fixed_amount][amount]']);
			sessions.set(id, {
				successUrl: f.success_url,
				intent: { id: `pi_${id}`, metadata: metadata(f, 'payment_intent_data[metadata]') },
				public: {
					id,
					object: 'checkout.session',
					livemode: false,
					created: Math.floor(Date.now() / 1000),
					status: 'open',
					payment_status: 'unpaid',
					metadata: metadata(f, 'metadata'),
					amount_total: subtotal + shipping,
					total_details: { amount_shipping: shipping, amount_discount: 0 },
					payment_intent: null
				}
			});
			return json(res, 200, { id, url: `http://127.0.0.1:${port}/pay/${id}` });
		}

		const one = /^\/v1\/checkout\/sessions\/(cs_\w+)$/.exec(url.pathname);
		if (one && req.method === 'GET') {
			const session = sessions.get(one[1]);
			if (!session) return json(res, 404, { error: { message: 'No such session' } });
			return json(res, 200, url.searchParams.getAll('expand[]').length ? expanded(session) : session.public);
		}

		if (url.pathname === '/v1/checkout/sessions' && req.method === 'GET') {
			const data = [...sessions.values()]
				.filter((s) => s.public.status === 'complete')
				.reverse()
				.map(expanded);
			return json(res, 200, { object: 'list', data, has_more: false });
		}

		const pi = /^\/v1\/payment_intents\/(pi_\w+)$/.exec(url.pathname);
		if (pi && req.method === 'POST') {
			const session = [...sessions.values()].find((s) => s.intent.id === pi[1]);
			if (!session) return json(res, 404, { error: { message: 'No such payment' } });
			Object.assign(session.intent.metadata, metadata(form(body), 'metadata'));
			return json(res, 200, { id: pi[1], metadata: session.intent.metadata });
		}

		const pay = /^\/pay\/(cs_\w+)$/.exec(url.pathname);
		if (pay) {
			const session = sessions.get(pay[1]);
			Object.assign(session.public, {
				status: 'complete',
				payment_status: 'paid',
				payment_intent: session.intent.id,
				customer_details: { name: 'Ama Rai', email: 'ama@example.com', phone: null, address: null },
				collected_information: {
					shipping_details: {
						name: 'Ama Rai',
						address: { line1: '1 Test Street', line2: null, city: 'London', state: null, postal_code: 'E1 6AN', country: 'GB' }
					}
				}
			});
			const event = JSON.stringify({ type: 'checkout.session.completed', livemode: false, data: { object: session.public } });
			const t = Math.floor(Date.now() / 1000);
			const v1 = createHmac('sha256', webhookSecret).update(`${t}.${event}`).digest('hex');
			const hook = await fetch(`${shop}/api/stripe-webhook`, {
				method: 'POST',
				headers: { 'stripe-signature': `t=${t},v1=${v1}`, 'content-type': 'application/json' },
				body: event
			});
			session.webhook = { status: hook.status, text: await hook.text() };
			res.writeHead(303, { location: session.successUrl.replace('{CHECKOUT_SESSION_ID}', pay[1]) });
			return res.end();
		}

		if (url.pathname === '/api/website-orders' && req.method === 'POST') {
			const order = JSON.parse(body);
			const known = dashboard.get(order.key);
			if (known) return json(res, 200, { ok: true, ref: known.ref, duplicate: true });
			const ref = `WEB-${String(dashboard.size + 1).padStart(3, '0')}`;
			dashboard.set(order.key, { ref, order });
			return json(res, 200, { ok: true, ref, id: order.key, duplicate: false });
		}

		if (url.pathname === '/emails' && req.method === 'POST') {
			mail.push(JSON.parse(body));
			return json(res, 200, { id: `email_${mail.length}` });
		}

		json(res, 404, { error: { message: `Stand-in has no ${req.method} ${url.pathname}` } });
	});

	return new Promise((resolve) =>
		server.listen(port, '127.0.0.1', () => resolve({ server, sessions, dashboard, mail }))
	);
}
