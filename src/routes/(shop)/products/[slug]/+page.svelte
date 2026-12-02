<script>
	import Footer from '../../../../lib/components/Footer.svelte';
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
	<ProductDetail product={data.product} />
{/key}

<Footer />
