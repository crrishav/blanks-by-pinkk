<script>
	import { page } from '$app/state';
	import { lastUpdated } from '../../lib/business.js';
	import Logo from '../../lib/components/Logo.svelte';
	import { canGoBack, goBack } from '../../lib/history.js';
	import { policies } from '../../lib/policies.js';

	let { children } = $props();

	// The link points at the shop, which is right for new tabs and direct visitors.
	function back(event) {
		if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
		if (!canGoBack()) return;
		event.preventDefault();
		goBack();
	}
</script>

<main class="legal mx-auto flex min-h-dvh max-w-2xl flex-col px-4 py-5">
	<header class="relative flex min-h-12 items-center justify-center print:hidden">
		<a class="absolute left-0 px-2 py-1" href="/" aria-label="Back" onclick={back}>&lt;</a>
		<a href="/"><Logo class="h-auto w-28" /></a>
	</header>

	<article class="flex-1 pt-8">
		{@render children()}
		<p class="mt-10 text-sm text-black/60">Last updated: {lastUpdated}</p>
		<button class="mt-3 text-sm underline print:hidden" onclick={() => window.print()}>
			Print or save this page
		</button>
	</article>

	<!--
		Switching between policies replaces the history entry, so one step back returns to
		the shop view the visitor left, however many policies they looked at.
	-->
	<nav class="mt-10 pb-3 print:hidden" aria-label="Policies" data-sveltekit-replacestate>
		<ul class="flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm text-black/60">
			{#each policies as { href, label } (href)}
				<li>
					<a {href} aria-current={page.url.pathname === href ? 'page' : undefined}>{label}</a>
				</li>
			{/each}
		</ul>
	</nav>
</main>

<style>
	.legal :global(h1) {
		font-size: 1.25rem;
		text-transform: uppercase;
	}

	.legal :global(h2) {
		margin-top: 2rem;
		text-transform: uppercase;
	}

	.legal :global(p),
	.legal :global(ul),
	.legal :global(ol),
	.legal :global(dl) {
		margin-top: 0.75rem;
		line-height: 1.6;
	}

	.legal :global(article ul) {
		list-style: disc;
		padding-left: 1.25rem;
	}

	.legal :global(article ol) {
		list-style: decimal;
		padding-left: 1.25rem;
	}

	.legal :global(dt) {
		margin-top: 0.75rem;
		color: rgb(0 0 0 / 0.6);
	}

	.legal :global(article a) {
		text-decoration: underline;
	}

	.legal :global(blockquote) {
		margin-top: 0.75rem;
		border: 1px solid #000;
		padding: 0 1rem 0.75rem;
	}

	[aria-current='page'] {
		color: #000;
		text-decoration: underline;
	}
</style>
