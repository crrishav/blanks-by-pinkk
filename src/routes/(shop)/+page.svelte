<script>
	import { products } from '../../lib/catalog.js';
	import ProductGrid from '../../lib/components/ProductGrid.svelte';
	import Hero from '../../lib/components/Hero.svelte';
	import Footer from '../../lib/components/Footer.svelte';
</script>

<svelte:head>
	<meta
		name="description"
		content="Blanks By Pinkk pullover hoodies in {products.map((p) => p.color.toLowerCase()).join(', ')}."
	/>
</svelte:head>

<Hero />

<section class="pt-10" aria-labelledby="collection">
	<h1 id="collection" class="px-4 pb-4 text-[13px] md:px-6">HD-01 Hoodie</h1>
	<ProductGrid items={products} />
</section>

<Footer />
