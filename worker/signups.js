/**
 * `/api/subscribe`: the "Receive website updates" box. Addresses are kept in the `SIGNUPS` KV
 * namespace, one key per address, and listed in the order tracker. Without the binding the box
 * is not shown.
 *
 * - GET: is the sign-up open?
 * - POST { email, hp }: add an address. `hp` is a hidden field people never fill in.
 */
const reply = (body, status = 200) =>
	Response.json(body, { status, headers: { 'cache-control': 'no-store' } });

const EMAIL = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[^\s@<>()",;:]{2,}$/;

export async function subscribe(request, env) {
	const url = new URL(request.url);
	if (request.method === 'GET') return reply({ open: Boolean(env.SIGNUPS) });
	if (request.method !== 'POST') return reply({ error: 'Method not allowed' }, 405);
	if (request.headers.get('origin') !== url.origin) return reply({ error: 'Forbidden' }, 403);
	if (!env.SIGNUPS) return reply({ error: 'Sign-up is closed' }, 503);

	const { email, hp } = (await request.json().catch(() => null)) ?? {};
	if (hp) return reply({ ok: true });
	const address = typeof email === 'string' ? email.trim().toLowerCase() : '';
	if (address.length > 254 || !EMAIL.test(address)) {
		return reply({ error: 'Please enter a valid email address' }, 400);
	}
	const key = `signup:${address}`;
	if (!(await env.SIGNUPS.get(key))) {
		await env.SIGNUPS.put(key, '1', { metadata: { at: new Date().toISOString() } });
	}
	return reply({ ok: true });
}
