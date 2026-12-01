<script>
	import { onMount } from 'svelte';
	import { business } from '../../lib/business.js';
	import Logo from '../../lib/components/Logo.svelte';
	import { clearCart } from '../../lib/shop.svelte.js';

	/** @type {'checking' | 'paid' | 'pending' | 'unknown'} */
	let status = $state('checking');

	onMount(async () => {
		const id = new URLSearchParams(location.search).get('session_id');
		try {
			if (!id) throw new Error('No order');
			const response = await fetch(`/api/checkout?session_id=${encodeURIComponent(id)}`);
			const order = await response.json();
			if (!order.complete) throw new Error('Not completed');
			status = order.paid ? 'paid' : 'pending';
			clearCart();
		} catch {
			status = 'unknown';
		}
	});
</script>

<svelte:head><title>Your order | Blanks By Pinkk</title></svelte:head>

<main class="flex min-h-dvh flex-col items-center gap-10 px-4 py-5 text-center">
	<a href="/"><Logo class="h-auto w-28" /></a>

	<div class="flex max-w-md flex-1 flex-col items-center justify-center gap-3" aria-live="polite">
		{#if status === 'checking'}
			<p class="uppercase">Checking your order…</p>
		{:else if status === 'paid'}
			<h1 class="text-xl uppercase">Thank you for your order</h1>
			<p>We have received your payment.</p>
		{:else if status === 'pending'}
			<h1 class="text-xl uppercase">Order received</h1>
			<p>Your payment is still being processed.</p>
		{:else}
			<h1 class="text-xl uppercase">We could not confirm your order</h1>
			<p>If money has left your account, please contact us before paying again.</p>
		{/if}
		{#if status !== 'checking'}
			<p>Questions? <a class="underline" href="mailto:{business.email}">{business.email}</a></p>
		{/if}
		<a class="mt-6 border border-black px-8 py-3 uppercase" href="/">Back to the shop</a>
	</div>
</main>
