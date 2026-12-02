<script>
	import { products } from '../../lib/catalog.js';
	import { look } from '../../lib/look.svelte.js';
	import ProductGrid from '../../lib/components/ProductGrid.svelte';
	import Footer from '../../lib/components/Footer.svelte';
	import OriginalHome from '../../lib/original/Home.svelte';
</script>

<svelte:head>
	<meta
		name="description"
		content="Blanks By Pinkk pullover hoodies in {products.map((p) => p.color.toLowerCase()).join(', ')}."
	/>
</svelte:head>

{#if look.original}
	<OriginalHome />
{:else}
	<section class="pt-8 md:pt-12" aria-labelledby="collection">
		<h1 id="collection" class="px-4 pb-4 text-[13px] md:px-6">HD-01 Hoodie</h1>
		<ProductGrid items={products} />
	</section>

	<Footer />
{/if}
