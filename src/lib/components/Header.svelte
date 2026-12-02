<script>
	import { shop } from '../shop.svelte.js';
	import Logo from './Logo.svelte';

	let { onbag } = $props();

	const count = $derived(shop.cart.reduce((n, line) => n + line.qty, 0));
</script>

<header class="sticky top-0 z-40 grid h-12 grid-cols-[1fr_auto_1fr] items-center bg-white px-4 text-[13px] md:px-6">
	<nav class="flex gap-5" aria-label="Main">
		<a href="/" class="hover:opacity-60">Shop</a>
		<a href="/contact" class="hover:opacity-60">Info</a>
	</nav>
	<a href="/" aria-label="Blanks By Pinkk, home"><Logo class="h-auto w-[72px]" /></a>
	<button class="justify-self-end hover:opacity-60" onclick={onbag}>Bag ({count})</button>
</header>
