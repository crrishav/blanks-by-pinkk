import { goto } from '$app/navigation';
import { page } from '$app/state';
import { getProduct } from './catalog.js';

const CART_KEY = 'cart';

export const shop = $state({
	/** @type {{ id: string, size: string, qty: number }[]} */
	cart: []
});

/** Show the bag over the current page, as a history entry of its own so Back closes it. */
export function openView(state) {
	goto(page.url.pathname, { state, shallow: true, persistState: true });
}

export function loadCart() {
	try {
		const saved = JSON.parse(localStorage.getItem(CART_KEY) ?? '[]');
		shop.cart = saved.filter((line) => getProduct(line.id) && line.qty > 0);
	} catch {
		shop.cart = [];
	}
}

function saveCart() {
	try {
		localStorage.setItem(CART_KEY, JSON.stringify(shop.cart));
	} catch {
		// Storage can be unavailable; the cart then lasts for this visit only.
	}
}

export function addToCart(id, size) {
	const line = shop.cart.find((l) => l.id === id && l.size === size);
	if (line) line.qty += 1;
	else shop.cart.push({ id, size, qty: 1 });
	saveCart();
}

export function clearCart() {
	shop.cart = [];
	saveCart();
}

export function changeQty(line, delta) {
	line.qty += delta;
	if (line.qty <= 0) shop.cart.splice(shop.cart.indexOf(line), 1);
	saveCart();
}
