<script>
	import { page } from '$app/state';
	import { shop, openView, scrollPositions } from '../../lib/shop.svelte.js';
	import { goBack } from '../../lib/history.js';
	import Nav from '../../lib/components/Nav.svelte';
	import Background from '../../lib/components/Background.svelte';
	import Cart from '../../lib/components/Cart.svelte';
	import SubscribePopup from '../../lib/components/SubscribePopup.svelte';

	let { children } = $props();

	const onHome = $derived(page.route.id === '/(shop)');
	const cartOpen = $derived(Boolean(page.state.cart));
	const variants = $derived(Boolean(page.state.variants));
	const back = $derived(!onHome || cartOpen || variants || shop.zoomed);

	function menu() {
		if (cartOpen || variants) history.back();
		else if (!onHome) goBack();
		else shop.zoomed = !shop.zoomed;
	}

	function toggleCart() {
		if (cartOpen) history.back();
		else {
			// A newly opened cart starts at the top; going back to one keeps its place.
			scrollPositions.delete('cart');
			openView({ ...page.state, cart: true });
		}
	}
</script>

<main class="fixed top-0 left-0 flex h-dvh w-screen flex-col overflow-hidden bg-white">
	<Background />
	<Nav {back} onGrid={onHome} {cartOpen} onmenu={menu} oncart={toggleCart} />
	<div class={['h-16 w-full flex-none', onHome && 'md:hidden']}></div>

	{@render children()}

	{#if cartOpen}
		<Cart />
	{:else if onHome && !shop.popupClosed}
		<SubscribePopup />
	{/if}
</main>
