import { business } from './business.js';

/** The policy pages, in the order they are linked from the footer and each other. */
export const policies = [
	{ href: '/contact', label: 'CUSTOMER CARE' },
	{ href: '/delivery', label: 'DELIVERY' },
	{ href: '/returns', label: 'RETURNS' },
	{ href: '/terms', label: 'TERMS' },
	{ href: '/privacy', label: 'PRIVACY' },
	{ href: '/cookies', label: 'COOKIES' }
];

/**
 * The pages linked from the shop. None are linked while any business detail is still a
 * [placeholder], so unfinished pages are not put in front of visitors.
 */
const unfinished = Object.values(business).some((value) => value?.startsWith('['));
export const shopPolicies = unfinished ? [] : policies;
