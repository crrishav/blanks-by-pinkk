<script>
	import { onMount } from 'svelte';
	import { whenSettled } from '../idle.js';

	let { items } = $props();

	// Back views are only seen on hover, so phones skip them and other devices fetch
	// them after everything on screen has arrived.
	let backs = $state(false);

	onMount(() => {
		if (!matchMedia('(hover: hover)').matches) return;
		return whenSettled(() => (backs = true));
	});
</script>

<ul class="grid grid-cols-2 gap-x-px gap-y-6 md:grid-cols-4">
	{#each items as product, i (product.id)}
		<li>
			<a class="group block" href="/products/{product.slug}">
				<span class="relative block aspect-[4/5] w-full bg-[#f3f3f1]">
					<!-- The second photo is the back view, shown on hover or keyboard focus. -->
					{#each product.images.slice(0, backs ? 2 : 1) as image, side (side)}
						<img
							class={[
								'absolute inset-0 h-full w-full object-contain p-[12%] transition-opacity duration-300 select-none',
								side === 0 && backs && product.images.length > 1 && 'group-hover:opacity-0 group-focus-visible:opacity-0',
								side === 1 && 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'
							]}
							sizes="(max-width: 767px) 50vw, 25vw"
							srcset={image.srcset}
							src={image.src}
							width="866"
							height="947"
							alt={side === 0 ? `${product.name}` : ''}
							loading={i < 4 ? 'eager' : 'lazy'}
							fetchpriority={side === 1 ? 'low' : i < 4 ? 'high' : 'auto'}
							decoding="async"
							draggable="false"
						/>
					{/each}
				</span>
				<span class="flex flex-col gap-0.5 px-3 pt-2.5 text-[12px] md:px-4">
					<span>{product.name}</span>
					<span class="text-black/55">£{product.price}</span>
				</span>
			</a>
		</li>
	{/each}
</ul>
