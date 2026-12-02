<script>
	import { page } from '$app/state';
	import { business } from '../business.js';
	import { colourways } from '../catalog.js';
	import { addToCart, openView } from '../shop.svelte.js';
	import { SWATCHES } from '../swatches.js';

	let { product } = $props();

	let size = $state(null);
	let current = $state(0);
	let strip;

	const soldOut = $derived(product.sizes.every((s) => s.soldOut));
	const others = $derived(colourways(product));

	function add() {
		if (!size) return;
		addToCart(product.id, size);
		openView({ ...page.state, cart: true });
	}

	// The phone's swipe strip reports which photo is in view, for the "1 / 2" counter.
	function onscroll() {
		current = Math.round(strip.scrollLeft / strip.clientWidth);
	}
</script>

<div class="md:grid md:grid-cols-[minmax(0,1.5fr)_minmax(320px,1fr)]">
	<div
		bind:this={strip}
		{onscroll}
		class="no-scroll-bar flex snap-x snap-mandatory overflow-x-auto md:flex-col md:gap-px md:overflow-visible"
		role="group"
		aria-label="Product images"
	>
		{#each product.images as image, i (i)}
			<div class="relative aspect-[4/5] w-full flex-none snap-start bg-[#f3f3f1]">
				<img
					class="absolute inset-0 h-full w-full object-contain p-[10%] select-none"
					sizes="(max-width: 767px) 100vw, 60vw"
					srcset={image.srcset}
					src={image.src}
					width="866"
					height="947"
					alt="{product.name}, view {i + 1}"
					fetchpriority={i === 0 ? 'high' : 'low'}
					loading={i === 0 ? 'eager' : 'lazy'}
					draggable="false"
				/>
			</div>
		{/each}
	</div>
	{#if product.images.length > 1}
		<p class="px-4 pt-2 text-[12px] text-black/55 md:hidden" aria-hidden="true">
			{current + 1} / {product.images.length}
		</p>
	{/if}

	<section class="flex flex-col gap-8 px-4 pt-6 pb-10 text-[13px] md:sticky md:top-12 md:self-start md:px-10 md:pt-10">
		<div class="flex flex-col gap-1">
			<h1>{product.name}</h1>
			<p class="text-black/55">£{product.price}</p>
		</div>

		{#if others.length > 1}
			<div class="flex flex-col gap-2">
				<p class="text-[12px] text-black/55">Colour · {product.color}</p>
				<ul class="flex gap-2">
					{#each others as other (other.id)}
						<li>
							<a
								href="/products/{other.slug}"
								data-sveltekit-replacestate
								aria-label={other.color}
								aria-current={other.id === product.id ? 'true' : undefined}
								class={[
									'block size-6 border',
									other.id === product.id ? 'border-black p-[3px]' : 'border-transparent p-[3px] hover:border-black/30'
								]}
							>
								<span class="block h-full w-full" style:background={SWATCHES[other.color] ?? '#ddd'}></span>
							</a>
						</li>
					{/each}
				</ul>
			</div>
		{/if}

		{#if soldOut}
			<p class="text-black/55">Sold out</p>
		{:else}
			<div class="flex flex-col gap-2">
				<p class="text-[12px] text-black/55">Size</p>
				<div class="grid grid-cols-3 gap-px bg-black/10 border border-black/10">
					{#each product.sizes as s (s.sku)}
						<button
							class={[
								'h-11 transition-colors disabled:cursor-default disabled:text-black/25 disabled:line-through',
								size === s.size ? 'bg-black text-white' : 'bg-white hover:bg-black/5'
							]}
							disabled={s.soldOut}
							aria-label="Size {s.size}"
							aria-pressed={size === s.size}
							onclick={() => (size = s.size)}
						>
							{s.size}
						</button>
					{/each}
				</div>
			</div>
			<button class="h-12 bg-black text-white transition-opacity hover:opacity-85 disabled:opacity-35" disabled={!size} onclick={add}>
				{size ? 'Add to bag' : 'Select a size'}
			</button>
		{/if}
		<a class="-mt-4 self-start text-[12px] underline underline-offset-4 hover:opacity-60" href="/embroidery?colour={product.id}">Custom embroidery</a>

		<div class="flex flex-col border-t border-black/10">
			{#if product.description}
				<details class="border-b border-black/10 py-3" open>
					<summary class="cursor-pointer list-none">Details</summary>
					<p class="pt-3 whitespace-pre-line text-black/70">{product.description}</p>
				</details>
			{/if}
			<details class="border-b border-black/10 py-3">
				<summary class="cursor-pointer list-none">Delivery and returns</summary>
				<div class="flex flex-col gap-2 pt-3 text-black/70">
					<p>{business.deliveryAreas} · {business.deliveryCost}</p>
					<p>{business.deliveryTime}</p>
					<p>
						14 days to return. <a class="underline" href="/delivery">Delivery</a> ·
						<a class="underline" href="/returns">Returns</a>
					</p>
				</div>
			</details>
		</div>
	</section>
</div>
