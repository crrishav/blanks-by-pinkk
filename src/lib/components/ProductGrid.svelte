<script>
	import { onMount } from 'svelte';
	import { whenSettled } from '../idle.js';

	let { items, zoomed = false, onselect } = $props();

	// Back views are only seen on hover, so phones skip them and other devices fetch
	// them after everything on screen has arrived.
	let backs = $state(false);

	onMount(() => {
		if (!matchMedia('(hover: hover)').matches) return;
		return whenSettled(() => (backs = true));
	});

	// A short catalogue uses fewer, larger columns so the rows stay full.
	const wide = $derived(Math.min(6, Math.max(3, items.length)));
	const narrow = $derived(items.length <= 4 ? 2 : 3);
</script>

<div
	class="grid-products"
	class:zoomed
	style:--wide={wide}
	style:--wide-zoomed={Math.ceil(wide / 2)}
	style:--narrow={narrow}
>
	{#each items as product, i (product.id)}
		<button class="item" aria-label="View {product.name}" onclick={() => onselect(product)}>
			<span class="relative block aspect-square w-full">
				<!-- The second photo is the back view, shown on hover or keyboard focus. -->
				{#each product.images.slice(0, backs ? 2 : 1) as image, side (side)}
					<img
						class="absolute inset-0 h-full w-full object-contain p-[7%] select-none"
						class:front={side === 0 && backs && product.images.length > 1}
						class:back={side === 1}
						sizes="(max-width: 767px) {zoomed ? 80 : 40}vw, {zoomed ? 40 : 20}vw"
						srcset={image.srcset}
						src={image.src}
						width="866"
						height="947"
						alt={side === 0 ? `${product.name} ${product.color}` : ''}
						loading={i < 6 ? 'eager' : 'lazy'}
						fetchpriority={side === 1 ? 'low' : i < 4 ? 'high' : 'auto'}
						decoding="async"
						draggable="false"
					/>
				{/each}
			</span>
			<span class="block w-full text-center whitespace-nowrap uppercase">{product.name}</span>
		</button>
	{/each}
</div>

<style>
	.grid-products {
		--cols: var(--narrow);
		display: grid;
		flex: none;
		grid-template-columns: repeat(var(--cols), minmax(0, 1fr));
		gap: 16px;
		padding: 0 16px;
		animation: appear 0.3s ease-out;
	}

	.grid-products.zoomed {
		--cols: 1;
		animation-name: appear-zoomed;
	}

	@media (min-width: 768px) {
		.grid-products {
			--cols: var(--wide);
		}

		.grid-products.zoomed {
			--cols: var(--wide-zoomed);
		}
	}

	.item {
		min-width: 0;
		transition: transform 0.3s;
	}

	.front,
	.back {
		transition: opacity 0.25s;
	}

	.back {
		opacity: 0;
	}

	.item:focus-visible .front {
		opacity: 0;
	}

	.item:focus-visible .back {
		opacity: 1;
	}

	@media (hover: hover) {
		.item:hover {
			transform: scale(1.02);
		}

		.item:hover .front {
			opacity: 0;
		}

		.item:hover .back {
			opacity: 1;
		}
	}

	@keyframes appear {
		from {
			opacity: 0;
			transform: scale(1.04);
		}
	}

	@keyframes appear-zoomed {
		from {
			opacity: 0;
			transform: scale(0.96);
		}
	}
</style>
