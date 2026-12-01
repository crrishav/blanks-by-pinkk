<script>
	import { onDestroy, onMount } from 'svelte';
	import { snapshot } from '$app/navigation';
	import { addToCart } from '../shop.svelte.js';
	import { whenSettled } from '../idle.js';

	let { product } = $props();

	// How wide the large photo is drawn, so the browser picks a suitable file.
	const sizes = '(max-width: 767px) 100vw, 45vh';

	// Fetch the other views ahead of time so the arrows respond at once.
	onMount(() =>
		whenSettled(() => {
			for (const image of product.images.slice(1)) {
				const next = new Image();
				next.sizes = sizes;
				next.srcset = image.srcset;
			}
		})
	);

	// Hovering a numbered clothing size shows its letter. Only 2 → M was seen on the
	// original; 1 → S and 3 → L are assumed.
	const letters = { 1: 'S', 2: 'M', 3: 'L' };

	let index = $state(0);
	/** @type {'idle' | 'picking' | 'adding'} */
	let stage = $state('idle');
	let showInfo = $state(false);
	let touchX = 0;
	let timer;

	// Going back (or forward) to this page, or reloading it, shows the same photo again.
	snapshot({
		capture: () => index,
		restore: (saved) => (index = saved)
	});

	const soldOut = $derived(product.sizes.every((s) => s.soldOut));
	const many = $derived(product.images.length > 1);

	function step(delta) {
		index = (index + delta + product.images.length) % product.images.length;
	}

	function pick(size) {
		addToCart(product.id, size);
		stage = 'adding';
		timer = setTimeout(close, 900);
	}

	function close() {
		clearTimeout(timer);
		stage = 'idle';
		showInfo = false;
	}

	onDestroy(() => clearTimeout(timer));
</script>

<svelte:window
	onkeydown={(e) => {
		if (e.key === 'ArrowRight') step(1);
		if (e.key === 'ArrowLeft') step(-1);
		if (e.key === 'Escape') close();
	}}
/>

<div class="no-scroll-bar flex min-h-0 w-full flex-1 flex-col items-center overflow-y-auto pb-6">
	<!--
		The top margin centres the photo, name, price and "+" on the screen: half of what
		is left after the photo (48dvh) and three 3rem rows, less the 4rem top bar. It is
		fixed, so nothing jumps when the size picker adds a row below.
	-->
	<div
		class="relative mt-[max(0px,calc(26dvh_-_8.5rem))] h-[48dvh] w-full max-w-[800px] flex-none touch-pan-y pb-3"
		role="group"
		aria-label="Product images"
		ontouchstart={(e) => (touchX = e.touches[0].clientX)}
		ontouchend={(e) => {
			const dx = e.changedTouches[0].clientX - touchX;
			if (many && Math.abs(dx) > 40) step(dx < 0 ? 1 : -1);
		}}
	>
		<img
			class="h-full w-full object-contain select-none"
			{sizes}
			srcset={product.images[index].srcset}
			src={product.images[index].src}
			width="866"
			height="947"
			fetchpriority="high"
			alt="{product.name} {product.color}, view {index + 1}"
			draggable="false"
		/>
		{#if many}
			{#each [[-1, 'Previous image', 'M15 5l-7 7 7 7', 'left-0'], [1, 'Next image', 'M9 5l7 7-7 7', 'right-0']] as [delta, label, path, side] (delta)}
				<button
					class="absolute top-[calc(50%-6px)] flex size-10 -translate-y-1/2 items-center justify-center {side}"
					aria-label={label}
					onclick={() => step(delta)}
				>
					<svg class="size-5.5" viewBox="0 0 24 24" fill="none" aria-hidden="true">
						<path d={path} stroke="currentColor" stroke-width="3" />
					</svg>
				</button>
			{/each}
		{/if}
	</div>

	<div class="relative flex w-full max-w-[746px] flex-none flex-col uppercase">
		{#if many}
			<div class="absolute top-0 left-1/2 flex -translate-x-1/2 gap-2">
				<!-- Keyed by position: some products list the same photo twice. -->
				{#each product.images as _, i (i)}
					<button
						class="size-1 rounded-full bg-black"
						class:opacity-20={i !== index}
						aria-label="Image {i + 1}"
						onclick={() => (index = i)}
					></button>
				{/each}
			</div>
		{/if}

		<div class="grid h-12 grid-cols-3 items-center justify-items-center font-medium">
			{#if stage === 'idle'}
				<h1 class="col-span-3">{product.name}</h1>
			{:else}
				<button class="size-10 text-xl" aria-label="Information" onclick={() => (showInfo = !showInfo)}>
					?
				</button>
				<span class="whitespace-nowrap" aria-live="polite">
					{stage === 'adding' ? 'Adding' : 'Select size'}
				</span>
				<button class="flex size-10 items-center justify-center" aria-label="Close" onclick={close}>
					<svg class="size-4" viewBox="0 0 16 16" aria-hidden="true">
						<path d="M3 3l10 10M13 3L3 13" stroke="currentColor" stroke-width="2" />
					</svg>
				</button>
			{/if}
		</div>

		<p class="flex h-12 items-center justify-center">£{product.price}</p>

		{#if soldOut}
			<p class="flex h-12 items-center justify-center opacity-40">Sold out</p>
		{:else if stage === 'idle'}
			<button
				class="flex size-12 items-center justify-center self-center"
				aria-label="Select size"
				onclick={() => (stage = 'picking')}
			>
				<svg class="size-4" viewBox="0 0 16 16" aria-hidden="true">
					<path d="M8 0v16M0 8h16" stroke="currentColor" stroke-width="2" />
				</svg>
			</button>
		{:else}
			<div class="grid grid-cols-3 font-medium">
				{#each product.sizes as s (s.sku)}
					<button
						class="group h-12 disabled:cursor-default disabled:line-through disabled:opacity-20"
						disabled={s.soldOut || stage === 'adding'}
						aria-label="Size {s.size}"
						onclick={() => pick(s.size)}
					>
						{#if letters[s.size]}
							<span class="group-enabled:group-hover:hidden">{s.size}</span>
							<span class="hidden group-enabled:group-hover:inline">{letters[s.size]}</span>
						{:else}
							{s.size}
						{/if}
					</button>
				{/each}
			</div>
			<button class="h-12 font-medium uppercase" onclick={() => (showInfo = !showInfo)}>
				Information
			</button>
		{/if}

		{#if showInfo && product.description}
			<p class="px-4 text-center text-xs whitespace-pre-line">{product.description}</p>
		{/if}
	</div>
</div>
