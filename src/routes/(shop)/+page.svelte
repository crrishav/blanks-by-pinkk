<script>
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { products, getVariants } from '../../lib/catalog.js';
	import { shop, openView, keepScroll } from '../../lib/shop.svelte.js';
	import ProductGrid from '../../lib/components/ProductGrid.svelte';
	import Footer from '../../lib/components/Footer.svelte';
	import Logo from '../../lib/components/Logo.svelte';

	const variants = $derived(page.state.variants ? getVariants(page.state.variants) : null);
	const view = $derived(variants ? variants[0].id : 'all');

	const openProduct = (item) => goto(`/products/${item.slug}`);

	function selectFromGrid(item) {
		if (getVariants(item.id).length > 1) openView({ variants: item.id });
		else openProduct(item);
	}
</script>

<svelte:head>
	<meta
		name="description"
		content="Blanks By Pinkk pullover hoodies in {products.map((p) => p.color.toLowerCase()).join(', ')}."
	/>
</svelte:head>

<div
	class="no-scroll-bar flex min-h-0 w-full flex-1 flex-col overflow-x-hidden overflow-y-auto"
	{@attach keepScroll(view)}
>
	<!--
		The areas above and below the row (this one and the footer) grow equally to
		centre it. The lower one starts a little larger because the photos have empty
		space at the top; on phones it also makes up for the 4rem top bar.

		Wider screens show the logo here, pinned 1rem from the top to match the space
		under the popup's button. Phones show it in the top bar. Padding stays on inner
		elements, as on a flex item it would shift the row.
	-->
	<div class="flex flex-[1_1_0] flex-col items-center">
		<div class="hidden pt-4 md:block">
			<Logo class="h-auto w-28" />
		</div>
	</div>
	{#key view}
		<ProductGrid
			items={variants ?? products}
			zoomed={shop.zoomed}
			onselect={variants ? openProduct : selectFromGrid}
		/>
	{/key}
	<Footer />
</div>
