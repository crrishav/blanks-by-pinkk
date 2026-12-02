<script>
	import { shop } from '../shop.svelte.js';
	import Logo from '../components/Logo.svelte';

	let { back, onGrid, cartOpen, onmenu, oncart } = $props();

	const count = $derived(shop.cart.reduce((n, line) => n + line.qty, 0));
</script>

<!--
	The bar is see-through so the background video shows, except over the cart. On the
	wide-screen grid it also lets clicks through to the page's logo behind it.
-->
<nav
	class={[
		'fixed top-0 left-0 z-[99] flex h-16 w-full items-center py-3',
		cartOpen && 'bg-white',
		onGrid && !cartOpen && 'md:pointer-events-none'
	]}
>
	<div class="pointer-events-auto absolute top-2 left-4 z-10 flex h-12 items-center">
		<button
			class="menu relative h-12 w-4"
			class:back
			aria-label={back ? 'Back' : 'Zoom'}
			onclick={onmenu}
		>
			<span class="line first"></span>
			<span class="line second"></span>
		</button>
	</div>

	<!-- Phones show the logo in the bar; wider screens place it in the page. -->
	{#if onGrid && !cartOpen}
		<div class="absolute top-4 left-1/2 -translate-x-1/2 md:hidden">
			<Logo class="h-auto w-28" />
		</div>
	{/if}

	<div class="pointer-events-auto absolute top-2 right-4 z-10 flex h-12 items-center max-md:right-2">
		<button class="flex items-center" aria-label="Cart" onclick={oncart}>
			{#if count}
				<span>{count}</span>
			{/if}
			<svg class="size-6" aria-hidden="true" viewBox="0 0 24 24" fill="none">
				<rect x="6" y="8" width="12" height="10" rx="2" stroke="currentColor" stroke-width="2" />
				<path
					d="M9 7C9 5.34315 10.3431 4 12 4C13.6569 4 15 5.34315 15 7"
					stroke="currentColor"
					stroke-width="2"
					stroke-linecap="round"
				/>
			</svg>
		</button>
	</div>
</nav>

<style>
	/* Two bars that read as "+" on the grid and fold into "<" when going back. */
	.line {
		position: absolute;
		top: calc(50% - 1px);
		left: 0;
		width: 16px;
		height: 2px;
		border-radius: 999px;
		background: #000;
		transition:
			transform 0.3s,
			width 0.3s;
	}

	.second {
		transform: rotate(90deg);
	}

	.back .line {
		width: 9px;
		left: 2px;
	}

	.back .first {
		transform: translateY(-2.8px) rotate(-45deg);
	}

	.back .second {
		transform: translateY(2.8px) rotate(45deg);
	}
</style>
