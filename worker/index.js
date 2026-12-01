/**
 * Runs in front of the pages and the video (see `run_worker_first` in wrangler.jsonc).
 *
 * - Sends http:// visitors to https://.
 * - Takes payments (see `checkout.js`) and passes paid orders on (see `orders.js`).
 * - Serves the order tracker's data (see `admin.js`) and the email sign-up (see `signups.js`).
 * - Marks pages `no-transform`, which stops Cloudflare adding its analytics script to them.
 *   The Privacy and Cookie pages say the site has no analytics.
 * - Passes custom embroidery requests to the Kazi dashboard (see `embroidery.js`).
 * - Serves the original design's background video a piece at a time. Safari, including every
 *   iPhone browser, asks for it that way and may not play it otherwise, but Cloudflare's static
 *   file serving sends the whole file.
 */
import { admin } from './admin.js';
import { checkout } from './checkout.js';
import { embroidery } from './embroidery.js';
import { stripeWebhook } from './orders.js';
import { subscribe } from './signups.js';

export default {
	async fetch(request, env) {
		const url = new URL(request.url);
		if (url.protocol === 'http:' && url.hostname.endsWith('blanksbypinkk.com')) {
			url.protocol = 'https:';
			return Response.redirect(url.href, 301);
		}

		if (url.pathname === '/api/checkout') return checkout(request, env);
		if (url.pathname === '/api/stripe-webhook') return stripeWebhook(request, env);
		if (url.pathname === '/api/embroidery') return embroidery(request, env);
		if (url.pathname === '/api/subscribe') return subscribe(request, env);
		if (url.pathname.startsWith('/api/admin/')) return admin(request, env);
		if (url.pathname.endsWith('.mp4')) return video(request, env);

		const response = await env.ASSETS.fetch(request);
		if (!response.headers.get('content-type')?.startsWith('text/html')) return response;

		const page = new Response(response.body, response);
		page.headers.set('cache-control', 'public, max-age=0, must-revalidate, no-transform');
		if (url.pathname.startsWith('/admin')) page.headers.set('x-robots-tag', 'noindex');
		return page;
	}
};

async function video(request, env) {
	const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('range') ?? '');
	if (request.method !== 'GET' || !range || (!range[1] && !range[2])) {
		return env.ASSETS.fetch(request);
	}

	const file = await env.ASSETS.fetch(new Request(request.url));
	if (file.status !== 200) return file;

	const body = await file.arrayBuffer();
	const size = body.byteLength;
	const [, from, to] = range;
	// "bytes=-500" means the last 500 bytes.
	const start = from ? Number(from) : Math.max(size - Number(to), 0);
	const end = from && to ? Math.min(Number(to), size - 1) : size - 1;

	const headers = new Headers(file.headers);
	headers.set('accept-ranges', 'bytes');
	if (start > end) {
		headers.set('content-range', `bytes */${size}`);
		headers.delete('content-length');
		return new Response(null, { status: 416, headers });
	}
	headers.set('content-range', `bytes ${start}-${end}/${size}`);
	headers.set('content-length', String(end - start + 1));
	return new Response(body.slice(start, end + 1), { status: 206, headers });
}
