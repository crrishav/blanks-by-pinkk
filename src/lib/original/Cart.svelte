<script>
	import { onMount } from 'svelte';
	import { getProduct } from '../catalog.js';
	import { shop, changeQty, keepScroll } from '../shop.svelte.js';
	import { shopPolicies } from '../policies.js';
	import { deliveryFor, money } from '../pricing.js';

	const subtotal = $derived(
		shop.cart.reduce((sum, line) => sum + getProduct(line.id).price * 100 * line.qty, 0)
	);
	const delivery = $derived(shop.cart.length ? deliveryFor(subtotal) : 0);

	// Open only once payments are set up and the policy pages are complete.
	let open = $state(false);
	let busy = $state(false);
	let problem = $state('');

	onMount(async () => {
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

<svelte:window onpageshow={() => (busy = false)} />

<div class="fixed top-0 left-0 z-50 flex h-dvh w-full flex-col bg-white pt-12">
	<div
		class="no-scroll-bar flex h-full w-full items-start justify-center gap-x-16 gap-y-10 overflow-y-auto p-5 max-lg:flex-col max-lg:justify-start max-md:p-4"
		{@attach keepScroll('cart')}
	>
		<section class="flex w-[min(40rem,50%)] flex-col pt-1.5 max-lg:order-2 max-lg:w-full">
			<h3 class="pb-2 font-medium uppercase">Checkout</h3>
			{#if open}
				<p class="py-2 uppercase opacity-50">
					UK delivery only. You enter your address and pay on Stripe's secure page.
				</p>
				<button
					class="my-2 w-full border border-black bg-black p-3 text-white uppercase disabled:opacity-40"
					disabled={busy || !shop.cart.length}
					onclick={pay}
				>
					{busy ? 'Opening payment…' : 'Checkout'}
				</button>
				<p class="text-xs uppercase" role="alert">{problem}</p>
			{:else}
				<p class="py-2 uppercase opacity-50">
					Online checkout is not open yet. No orders or payments are taken.
				</p>
			{/if}
			<ul class="flex flex-wrap gap-x-4 gap-y-1 py-2 text-xs uppercase">
				{#each shopPolicies as { href, label } (href)}
					<li><a class="underline underline-offset-4 opacity-60" {href}>{label}</a></li>
				{/each}
			</ul>
		</section>

		<section class="flex w-[min(40rem,50%)] flex-col pt-1.5 uppercase max-lg:w-full">
			<h3 class="pb-2 font-medium">Order Summary</h3>

			<ul class="no-scroll-bar my-2 flex max-h-[50vh] flex-col gap-4 overflow-y-auto py-4">
				{#each shop.cart as line (line.id + line.size)}
					{@const product = getProduct(line.id)}
					<li class="flex items-center gap-4">
						<img
								class="size-24 flex-none object-contain"
								sizes="96px"
								srcset={product.images[0].srcset}
								src={product.images[0].src}
								alt=""
							/>
						<div class="flex flex-1 flex-col">
							<p class="flex justify-between">
								<span>{product.name}</span>
								<span>{money(product.price * 100)}</span>
							</p>
							<p class="flex justify-between"><span>Size</span><span>{line.size}</span></p>
							<div class="flex justify-between">
								<span>Qty</span>
								<span class="flex items-center">
									<button class="w-6 font-medium" aria-label="Add one" onclick={() => changeQty(line, 1)}>+</button>
									<span class="w-9 text-center">{line.qty}</span>
									<button class="w-3 font-medium" aria-label="Remove one" onclick={() => changeQty(line, -1)}>
										−
									</button>
								</span>
							</div>
						</div>
					</li>
				{:else}
					<li class="flex justify-center py-20">Your cart is empty</li>
				{/each}
			</ul>

			<div class="flex flex-col gap-1 py-2">
				<p class="flex justify-between"><span>Subtotal</span><span>{money(subtotal)}</span></p>
				{#if shop.cart.length}
					<p class="flex justify-between">
						<span>Delivery</span><span>{delivery ? money(delivery) : 'Free'}</span>
					</p>
				{/if}
			</div>
			<p class="flex justify-between py-2 font-medium">
				<span>Total</span><span>{money(subtotal + delivery)}</span>
			</p>
		</section>
	</div>
</div>
