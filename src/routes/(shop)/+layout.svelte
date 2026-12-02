<script>
	import { page } from '$app/state';
	import { openView } from '../../lib/shop.svelte.js';
	import Header from '../../lib/components/Header.svelte';
	import Cart from '../../lib/components/Cart.svelte';

	let { children } = $props();

	const bagOpen = $derived(Boolean(page.state.cart));

	function toggleBag() {
		if (bagOpen) history.back();
		else openView({ ...page.state, cart: true });
	}
</script>

<div class="min-h-dvh bg-white text-black">
	<Header onbag={toggleBag} />
	<main>{@render children()}</main>
	{#if bagOpen}
		<Cart onclose={() => history.back()} />
	{/if}
</div>
