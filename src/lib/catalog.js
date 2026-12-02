import data from './data/catalog.json';

// Importing the photos through the build gives each a content-hashed URL, which
// browsers can cache for a year and which changes whenever the photo does.
const files = import.meta.glob('./assets/products/*.webp', {
	eager: true,
	query: '?url',
	import: 'default'
});

function url(name) {
	const found = files[`./assets/products/${name}.webp`];
	if (!found) throw new Error(`Missing product photo "${name}". Run scripts/build-product-photos.sh`);
	return found;
}

/** The catalogue names each photo; this adds the sizes a browser can choose from. */
const photo = (name) => ({
	src: url(name),
	srcset: `${url(`${name}-400`)} 400w, ${url(`${name}-640`)} 640w, ${url(name)} 866w`
});

export const products = data.products.map((p) => ({ ...p, images: p.images.map(photo) }));

const byId = new Map(products.map((p) => [p.id, p]));

export const getProduct = (id) => byId.get(id);

const bySlug = new Map(products.map((p) => [p.slug, p]));

export const getBySlug = (slug) => bySlug.get(slug);

/** Every colourway of a product, in catalogue order, the product itself included. */
export const colourways = (product) => products.filter((p) => p.group === product.group);

/**
 * Original design only: all colourways grouped behind one grid card, with `leadId` first. A
 * product with an empty `colors` list stands alone and opens its page directly.
 */
export function getVariants(leadId) {
	const lead = byId.get(leadId);
	if (!lead) return [];
	const rest = lead.colors
		.map((c) => byId.get(c.id))
		.filter((p) => p && p.id !== lead.id && p.group === lead.group);
	return [lead, ...rest];
}
