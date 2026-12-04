/**
 * Calls to Stripe's API. `STRIPE_API` can point a local test run at a stand-in; it is never set
 * on the live site.
 */
export function stripeKey(env, url) {
	const key = env.STRIPE_SECRET_KEY;
	if (!key) return null;
	const local = url.hostname === 'localhost' || url.hostname === '127.0.0.1';
	return local || /^(sk|rk)_live_/.test(key) ? key : null;
}

export async function stripe(env, key, path, body) {
	const response = await fetch(`${env.STRIPE_API || 'https://api.stripe.com'}/v1/${path}`, {
		method: body ? 'POST' : 'GET',
		headers: { authorization: `Bearer ${key}` },
		body
	});
	const data = await response.json();
	if (!response.ok) throw new Error(`Stripe ${response.status}: ${data.error?.message}`);
	return data;
}

/** Writes onto the payment, where the order tracker reads it back. */
export const setPaymentMetadata = (env, key, paymentIntent, fields) =>
	stripe(
		env,
		key,
		`payment_intents/${paymentIntent}`,
		new URLSearchParams(Object.entries(fields).map(([k, v]) => [`metadata[${k}]`, v ?? '']))
	);
