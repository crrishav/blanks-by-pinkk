/**
 * `/api/embroidery`: a custom embroidery request from `/embroidery`, passed to the Kazi dashboard
 * as a quote (it lands on the Production page under "Website", marked as embroidery because of
 * the service name). The browser makes a `key` once per request and resends it on retry; the
 * dashboard keeps one request per key.
 *
 * POST { key, name, email, phone, colour, qty, placement, notes, artwork?, hp }
 * where `artwork` is { name, type, data (base64) }. The dashboard checks the file's real type.
 */
import catalog from '../src/lib/data/catalog.json' with { type: 'json' };
import { SWATCHES } from '../src/lib/swatches.js';

const DASHBOARD = 'https://kazimfg.com.np';
const MAX_BODY = 4_500_000;
const MAX_FILE_BYTES = 3_000_000;
const PLACEMENTS = ['Left chest', 'Centre chest', 'Back', 'Sleeve', 'Hood', 'Other'];
const ARTWORK_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'application/pdf'];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const EMAIL = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[^\s@<>()",;:]{2,}$/;

const reply = (body, status = 200) =>
	Response.json(body, { status, headers: { 'cache-control': 'no-store' } });

const text = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '');

function validate(body) {
	const name = text(body.name, 120);
	const email = text(body.email, 254).toLowerCase();
	const qty = Number(body.qty);
	const product = catalog.products.find((p) => p.id === body.colour);
	if (!name) return { field: 'name', message: 'Please add your name.' };
	if (!EMAIL.test(email)) return { field: 'email', message: 'Please enter a valid email address.' };
	if (!product) return { field: 'colour', message: 'Please choose a colour.' };
	if (!Number.isInteger(qty) || qty < 1 || qty > 100000) {
		return { field: 'qty', message: 'Please enter how many you need.' };
	}
	if (!PLACEMENTS.includes(body.placement)) return { field: 'placement', message: 'Please choose a placement.' };

	let artwork = null;
	if (body.artwork) {
		const { name: fileName, type, data } = body.artwork;
		const bytes = typeof data === 'string' ? Math.floor((data.length * 3) / 4) : 0;
		if (!ARTWORK_TYPES.includes(type) || !bytes || !/^[A-Za-z0-9+/]+=*$/.test(data)) {
			return { field: 'artwork', message: 'Artwork must be a PNG, JPEG, WebP or PDF file.' };
		}
		if (bytes > MAX_FILE_BYTES) return { field: 'artwork', message: 'Artwork must be under 3 MB.' };
		artwork = { kind: 'artwork', name: text(fileName, 120) || 'artwork', type, data };
	}

	return {
		ok: {
			key: UUID.test(body.key ?? '') ? body.key : crypto.randomUUID(),
			name,
			email,
			phone: text(body.phone, 40),
			product,
			qty,
			placement: body.placement,
			notes: text(body.notes, 3000),
			artwork
		}
	};
}

export function dashboardRequest(v) {
	return {
		v: 1,
		key: v.key,
		kind: 'quote',
		contact: { name: v.name, email: v.email, phone: v.phone, company: 'Blanks By Pinkk' },
		items: [
			{
				garment: 'hoodie',
				label: `${v.product.name}: custom embroidery`,
				colour: SWATCHES[v.product.color] ? { hex: SWATCHES[v.product.color], label: v.product.color } : null,
				qty: v.qty
			}
		],
		service: 'Embroidery (Blanks By Pinkk)',
		message: [
			'Custom embroidery request from blanksbypinkk.com.',
			`Hoodie: ${v.product.name}, ${v.qty} piece${v.qty === 1 ? '' : 's'}.`,
			`Placement: ${v.placement}.`,
			v.notes ? `\n${v.notes}` : ''
		]
			.filter(Boolean)
			.join('\n'),
		...(v.artwork ? { files: [v.artwork] } : {}),
		source: { page: '/blanks-by-pinkk/embroidery' },
		hp: ''
	};
}

export async function embroidery(request, env) {
	const url = new URL(request.url);
	if (request.method !== 'POST') return reply({ error: 'Method not allowed' }, 405);
	if (request.headers.get('origin') !== url.origin) return reply({ error: 'Forbidden' }, 403);
	if (Number(request.headers.get('content-length') ?? 0) > MAX_BODY) {
		return reply({ error: 'That is too large to send. Try a smaller artwork file.' }, 413);
	}

	const body = await request.json().catch(() => null);
	if (!body || typeof body !== 'object') return reply({ error: 'Something went wrong. Please try again.' }, 400);
	// A hidden field people never fill in; bots that do are told it worked.
	if (body.hp) return reply({ ok: true });

	const checked = validate(body);
	if (!checked.ok) return reply({ error: checked.message, field: checked.field }, 400);

	try {
		const response = await fetch(`${env.DASHBOARD_URL || DASHBOARD}/api/website-orders`, {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify(dashboardRequest(checked.ok))
		});
		const result = await response.json().catch(() => ({}));
		if (response.ok && result.ok) return reply({ ok: true, ref: result.ref });
		if (response.status === 429) {
			return reply({ error: 'We have had a lot of requests. Please try again in an hour.' }, 429);
		}
		if (response.status === 400 || response.status === 413) {
			return reply({ error: result.message ?? 'Please check the form and try again.' }, 400);
		}
		throw new Error(`Dashboard ${response.status}: ${result.error}`);
	} catch (error) {
		console.error('Embroidery request did not reach the dashboard', error);
		return reply({ error: 'We could not send that just now. Please try again in a few minutes.' }, 502);
	}
}
