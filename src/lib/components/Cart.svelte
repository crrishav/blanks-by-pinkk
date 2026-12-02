<script>
	import { onMount } from 'svelte';
	import { getProduct } from '../catalog.js';
	import { shop, changeQty } from '../shop.svelte.js';
	import { shopPolicies } from '../policies.js';
	import { deliveryFor, money } from '../pricing.js';

	let { onclose } = $props();

	const subtotal = $derived(
		shop.cart.reduce((sum, line) => sum + getProduct(line.id).price * 100 * line.qty, 0)
	);
	const delivery = $derived(shop.cart.length ? deliveryFor(subtotal) : 0);

	// Open only once payments are set up and the policy pages are complete.
	let open = $state(false);
	let busy = $state(false);
	let problem = $state('');
	let panel;

	onMount(async () => {
		panel.focus();
		if (!shopPolicies.length) return;
		try {
			open = (await (await fetch('/api/checkout')).json()).open === true;
		} catch {
			// No checkout service, as under `npm run dev`: leave checkout closed.
		}
	});

	async function pay() {
		busy = true;
		problem = '';
		try {
			const response = await fetch('/api/checkout', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ items: shop.cart })
			});
			const result = await response.json();
			if (!result.url) {
				problem = result.error;
				busy = false;
				return;
			}
			location.assign(result.url);
		} catch {
			problem = 'Payment could not be started. Please try again.';
			busy = false;
		}
	}
</script>

<svelte:window onpageshow={() => (busy = false)} onkeydown={(e) => e.key === 'Escape' && onclose()} />

<div class="fixed inset-0 z-50 flex justify-end">
	<button class="absolute inset-0 bg-black/20" aria-label="Close bag" tabindex="-1" onclick={onclose}></button>
	<div
		bind:this={panel}
		tabindex="-1"
		role="dialog"
		aria-modal="true"
		aria-label="Bag"
		class="relative flex h-full w-full flex-col bg-white text-[13px] outline-none md:w-[420px]"
	>
		<div class="flex h-12 flex-none items-center justify-between border-b border-black/10 px-4 md:px-6">
			<h2>Bag ({shop.cart.reduce((n, l) => n + l.qty, 0)})</h2>
			<button class="hover:opacity-60" onclick={onclose}>Close</button>
		</div>

		<ul class="no-scroll-bar flex-1 overflow-y-auto">
			{#each shop.cart as line (line.id + line.size)}
				{@const product = getProduct(line.id)}
				<li class="flex gap-4 border-b border-black/10 px-4 py-4 md:px-6">
					<a href="/products/{product.slug}" class="block w-20 flex-none bg-[#f3f3f1]" onclick={onclose}>
						<img class="aspect-[4/5] w-full object-contain p-2" sizes="80px" srcset={product.images[0].srcset} src={product.images[0].src} alt="" />
					</a>
					<div class="flex flex-1 flex-col gap-1">
						<p class="flex justify-between gap-2"><span>{product.name}</span><span>{money(product.price * 100 * line.qty)}</span></p>
						<p class="text-black/55">Size {line.size}</p>
						<div class="mt-auto flex items-center gap-3 text-black/70">
							<button class="size-6 border border-black/15 hover:border-black" aria-label="Remove one" onclick={() => changeQty(line, -1)}>−</button>
							<span aria-label="Quantity">{line.qty}</span>
							<button class="size-6 border border-black/15 hover:border-black" aria-label="Add one" onclick={() => changeQty(line, 1)}>+</button>
						</div>
					</div>
				</li>
			{:else}
				<li class="px-4 py-16 text-center text-black/55 md:px-6">Your bag is empty</li>
			{/each}
		</ul>

		<div class="flex flex-none flex-col gap-1.5 border-t border-black/10 px-4 pt-4 pb-6 md:px-6">
			<p class="flex justify-between"><span>Subtotal</span><span>{money(subtotal)}</span></p>
			{#if shop.cart.length}
				<p class="flex justify-between text-black/55"><span>Delivery</span><span>{delivery ? money(delivery) : 'Free'}</span></p>
			{/if}
			<p class="flex justify-between pt-1"><span>Total</span><span>{money(subtotal + delivery)}</span></p>
			{#if open}
				<button
					class="mt-3 h-12 bg-black text-white transition-opacity hover:opacity-85 disabled:opacity-35"
					disabled={busy || !shop.cart.length}
					onclick={pay}
				>
					{busy ? 'Opening payment…' : 'Checkout'}
				</button>
				<p class="text-[11px] text-black/55">UK delivery only. Address and payment on Stripe's secure page.</p>
				{#if problem}<p class="text-[12px]" role="alert">{problem}</p>{/if}
			{:else}
				<p class="mt-3 text-[12px] text-black/55">Online checkout is not open yet. No orders or payments are taken.</p>
			{/if}
		</div>
	</div>
</div>
