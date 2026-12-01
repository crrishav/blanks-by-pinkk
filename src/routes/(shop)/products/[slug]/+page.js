import { error } from '@sveltejs/kit';
import { getBySlug, products } from '../../../../lib/catalog.js';

// Product cards are buttons rather than links, so list the pages to build ahead of time.
export const entries = () => products.map(({ slug }) => ({ slug }));

export function load({ params }) {
	const product = getBySlug(params.slug);
	if (!product) error(404, 'Not found');
	return { product };
}
