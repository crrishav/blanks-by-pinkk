<script>
	import { page } from '$app/state';
	import { openView } from '../../lib/shop.svelte.js';
	import Header from '../../lib/components/Header.svelte';
	import Cart from '../../lib/components/Cart.svelte';
	import Background from '../../lib/components/Background.svelte';

	let { children } = $props();

	const bagOpen = $derived(Boolean(page.state.cart));

	function toggleBag() {
		if (bagOpen) history.back();
		else openView({ ...page.state, cart: true });
	}
</script>

<div class="relative isolate min-h-dvh text-black">
	<Background />
	<Header onbag={toggleBag} />
	<main>{@render children()}</main>
	{#if bagOpen}
		<Cart onclose={() => history.back()} />
	{/if}
</div>
