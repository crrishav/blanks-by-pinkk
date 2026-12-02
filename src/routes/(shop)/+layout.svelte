<script>
	import { page } from '$app/state';
	import { openView } from '../../lib/shop.svelte.js';
	import { look } from '../../lib/look.svelte.js';
	import Header from '../../lib/components/Header.svelte';
	import Cart from '../../lib/components/Cart.svelte';
	import PromoPopup from '../../lib/components/PromoPopup.svelte';
	import OriginalLayout from '../../lib/original/Layout.svelte';

	let { children } = $props();

	const bagOpen = $derived(Boolean(page.state.cart));
	// The original design covers the shop and product pages; other pages keep the current one.
	const original = $derived(
		look.original && (page.route.id === '/(shop)' || page.route.id === '/(shop)/products/[slug]')
	);

	function toggleBag() {
		if (bagOpen) history.back();
		else openView({ ...page.state, cart: true });
	}
</script>

{#if original}
	<OriginalLayout>{@render children()}</OriginalLayout>
{:else}
	<div class="min-h-dvh bg-white text-black">
		<Header onbag={toggleBag} />
		<main>{@render children()}</main>
		{#if bagOpen}
			<Cart onclose={() => history.back()} />
		{/if}
		<PromoPopup />
	</div>
{/if}
