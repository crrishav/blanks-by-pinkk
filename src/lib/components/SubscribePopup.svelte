<script>
	import { onMount } from 'svelte';
	import { shop } from '../shop.svelte.js';

	let open = $state(false);
	let email = $state('');
	let hp = $state('');
	let busy = $state(false);
	let done = $state(false);
	let problem = $state('');

	const close = () => (shop.popupClosed = true);

	// Shown only when the shop can keep the address; under `npm run dev` it stays hidden.
	onMount(async () => {
		try {
			open = (await (await fetch('/api/subscribe')).json()).open === true;
		} catch {
			open = false;
		}
	});

	async function submit(event) {
		event.preventDefault();
		busy = true;
		problem = '';
		try {
			const response = await fetch('/api/subscribe', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ email, hp })
			});
			const result = await response.json();
			if (result.ok) {
				done = true;
				setTimeout(close, 1800);
			} else problem = result.error ?? 'Please try again.';
		} catch {
			problem = 'Please try again.';
		}
		busy = false;
	}
</script>

{#if open}
	<div class="fixed bottom-0 left-0 z-[99] flex w-full flex-col items-center">
		<div
			class="relative flex w-full flex-col items-center bg-white/10 backdrop-blur-md"
			role="dialog"
			aria-labelledby="subscribe-title"
		>
			<button
				class="absolute top-3 right-4 z-10 p-1 transition-opacity hover:opacity-70"
				aria-label="Close"
				onclick={close}
			>
				<svg class="size-6" aria-hidden="true" viewBox="0 0 48 48">
					<path
						d="M14 14L34 34M14 34L34 14"
						fill="none"
						stroke="#000"
						stroke-width="4"
						stroke-linecap="round"
					/>
				</svg>
			</button>
			<div class="flex w-[min(520px,100%)] flex-col gap-2 p-4">
				<h2 id="subscribe-title" class="uppercase">Receive website updates</h2>
				{#if done}
					<p class="py-3 uppercase" role="status">You are on the list</p>
				{:else}
					<form class="flex w-full flex-col gap-2" onsubmit={submit}>
						<input
							type="email"
							required
							bind:value={email}
							class="w-full border border-black p-3 uppercase"
							placeholder="EMAIL ADDRESS"
							aria-label="Email address"
							autocomplete="email"
						/>
						<input class="hidden" tabindex="-1" autocomplete="off" aria-hidden="true" bind:value={hp} />
						<button
							class="w-full bg-black p-3 text-white uppercase transition-opacity hover:opacity-70 disabled:opacity-40"
							disabled={busy}
						>
							NEXT
						</button>
						<p class="text-xs">
							Emails about new pieces and restocks. Unsubscribe any time. See our
							<a class="underline" href="/privacy">privacy policy</a>.
						</p>
						{#if problem}<p class="text-xs uppercase" role="alert">{problem}</p>{/if}
					</form>
				{/if}
			</div>
		</div>
	</div>
{/if}
