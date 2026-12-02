/**
 * Runs in front of the pages and the video (see `run_worker_first` in wrangler.jsonc).
 *
 * - Sends http:// visitors to https://.
 * - Takes payments (see `checkout.js`) and passes paid orders on (see `orders.js`).
 * - Marks pages `no-transform`, which stops Cloudflare adding its analytics script to them.
 *   The Privacy and Cookie pages say the site has no analytics.
 * - Passes custom embroidery requests to the Kazi dashboard (see `embroidery.js`).
 */
import { checkout } from './checkout.js';
import { embroidery } from './embroidery.js';
import { stripeWebhook } from './orders.js';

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

		const response = await env.ASSETS.fetch(request);
		if (!response.headers.get('content-type')?.startsWith('text/html')) return response;

		const page = new Response(response.body, response);
		page.headers.set('cache-control', 'public, max-age=0, must-revalidate, no-transform');
		return page;
	}
};
