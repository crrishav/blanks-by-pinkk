<script>
	import { look } from '../../../../lib/look.svelte.js';
	import Footer from '../../../../lib/components/Footer.svelte';
	import OriginalProductDetail from '../../../../lib/original/ProductDetail.svelte';
	import ProductDetail from '../../../../lib/components/ProductDetail.svelte';

	let { data } = $props();
</script>

<svelte:head>
	<title>{data.product.name} | Blanks By Pinkk</title>
	<meta
		name="description"
		content="{data.product.name} pullover hoodie from Blanks By Pinkk, £{data.product.price}."
	/>
</svelte:head>

{#key data.product.id}
	{#if look.original}
		<OriginalProductDetail product={data.product} />
	{:else}
		<ProductDetail product={data.product} />
		<Footer />
	{/if}
{/key}
