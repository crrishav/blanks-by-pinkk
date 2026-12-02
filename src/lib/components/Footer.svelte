<script>
	import { onMount } from 'svelte';
	import { shopPolicies } from '../policies.js';
	import { toggleLook } from '../look.svelte.js';

	let signupOpen = $state(false);
	let email = $state('');
	let hp = $state('');
	let busy = $state(false);
	let done = $state(false);
	let problem = $state('');

	// The sign-up shows only when the shop can keep the address; under `npm run dev` it stays hidden.
	onMount(async () => {
		try {
			signupOpen = (await (await fetch('/api/subscribe')).json()).open === true;
		} catch {
			signupOpen = false;
		}
	});

	async function submit(event) {
		event.preventDefault();
		busy = true;
		problem = '';
		try {
			const result = await (
				await fetch('/api/subscribe', {
					method: 'POST',
					headers: { 'content-type': 'application/json' },
					body: JSON.stringify({ email, hp })
				})
			).json();
			if (result.ok) done = true;
			else problem = result.error ?? 'Please try again.';
		} catch {
			problem = 'Please try again.';
		}
		busy = false;
	}
</script>

<footer class="mt-24 grid gap-10 border-t border-black/10 px-4 pt-8 pb-10 text-[12px] md:grid-cols-[1fr_auto] md:px-6">
	{#if signupOpen}
		<section class="flex max-w-sm flex-col gap-3" aria-labelledby="signup-title">
			<h2 id="signup-title">Newsletter</h2>
			{#if done}
				<p role="status">Thank you. You are on the list.</p>
			{:else}
				<form class="flex border-b border-black" onsubmit={submit}>
					<input
						type="email"
						required
						bind:value={email}
						class="min-w-0 flex-1 bg-transparent py-2 outline-none placeholder:text-black/40"
						placeholder="Email address"
						aria-label="Email address"
						autocomplete="email"
					/>
					<input class="hidden" tabindex="-1" autocomplete="off" aria-hidden="true" bind:value={hp} />
					<button class="py-2 pl-3 hover:opacity-60 disabled:opacity-40" disabled={busy}>Subscribe</button>
				</form>
				<p class="text-black/55">
					New pieces and restocks. Unsubscribe any time. See our <a class="underline" href="/privacy">privacy policy</a>.
				</p>
				{#if problem}<p role="alert">{problem}</p>{/if}
			{/if}
		</section>
	{:else}
		<div></div>
	{/if}

	<nav aria-label="Customer care">
		<ul class="flex flex-col gap-1.5 md:items-end">
			<li><a class="hover:opacity-60" href="/embroidery">Custom embroidery</a></li>
			<li><button class="hover:opacity-60" onclick={toggleLook}>Original design</button></li>
			{#each shopPolicies as { href, label } (href)}
				<li><a class="capitalize hover:opacity-60" {href}>{label.toLowerCase()}</a></li>
			{/each}
		</ul>
	</nav>

	<p class="text-black/40 md:col-span-2">© {new Date().getFullYear()} Blanks By Pinkk</p>
</footer>
