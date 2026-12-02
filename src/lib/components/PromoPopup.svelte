<script>
	import { onMount } from 'svelte';
	import lace from '../assets/lace-blue.webp';
	import { PROMO_CODE, PROMO_PERCENT } from '../promo.js';

	const SEEN = 'promo-seen';
	const DELAY_MS = 4000;

	let open = $state(false);
	// With email sign-ups switched on, the code is shown after the visitor joins the list.
	let askEmail = $state(false);
	let revealed = $state(false);
	let email = $state('');
	let hp = $state('');
	let busy = $state(false);
	let problem = $state('');
	let copied = $state(false);
	let dialog;

	onMount(() => {
		try {
			if (localStorage.getItem(SEEN)) return;
		} catch {
			return;
		}
		const timer = setTimeout(async () => {
			try {
				askEmail = (await (await fetch('/api/subscribe')).json()).open === true;
			} catch {
				askEmail = false;
			}
			revealed = !askEmail;
			open = true;
			queueMicrotask(() => dialog?.focus());
		}, DELAY_MS);
		return () => clearTimeout(timer);
	});

	function close() {
		open = false;
		try {
			localStorage.setItem(SEEN, '1');
		} catch {
			// Without storage it may show again on a later visit.
		}
	}

	async function join(event) {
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
			if (result.ok) revealed = true;
			else problem = result.error ?? 'Please try again.';
		} catch {
			problem = 'Please try again.';
		}
		busy = false;
	}

	async function copy() {
		try {
			await navigator.clipboard.writeText(PROMO_CODE);
			copied = true;
		} catch {
			copied = false;
		}
	}
</script>

<svelte:window onkeydown={(e) => open && e.key === 'Escape' && close()} />

{#if open}
	<div class="fixed inset-0 z-[60] flex items-center justify-center bg-black/45 p-5">
		<button class="absolute inset-0 cursor-default" tabindex="-1" aria-label="Close" onclick={close}></button>
		<div
			bind:this={dialog}
			tabindex="-1"
			role="dialog"
			aria-modal="true"
			aria-labelledby="promo-title"
			class="relative aspect-[672/1000] w-[min(360px,88vw,58svh)] bg-[#0a0ad0] bg-cover bg-center text-white shadow-[0_30px_70px_rgba(0,0,0,.5)] outline-none"
			style:background-image="url({lace})"
		>
			<button class="absolute top-1.5 right-2.5 text-2xl leading-none [text-shadow:0_1px_4px_rgba(0,0,0,.6)]" aria-label="Close" onclick={close}>×</button>

			<div class="absolute inset-[24%] flex flex-col items-center justify-center gap-2.5 text-center">
				<h2 id="promo-title" class="text-[clamp(28px,9vw,40px)] leading-none">{PROMO_PERCENT}% off</h2>
				<p class="text-[12px] text-white/85">your first order</p>

				{#if revealed}
					<button
						class="mt-1 border border-white px-4 py-2 text-[13px] tracking-[0.18em] hover:bg-white hover:text-[#0a0ad0]"
						onclick={copy}
						aria-label="Copy code {PROMO_CODE}"
					>
						{PROMO_CODE}
					</button>
					<p class="text-[11px] text-white/75" aria-live="polite">{copied ? 'Copied' : 'Use it at checkout'}</p>
					<button class="text-[11px] underline text-white/75" onclick={close}>Shop now</button>
				{:else}
					<form class="flex w-full flex-col items-center gap-2.5" onsubmit={join}>
						<input
							type="email"
							required
							bind:value={email}
							placeholder="your email"
							aria-label="Email address"
							autocomplete="email"
							class="w-full border-0 border-b border-white/80 bg-transparent py-1.5 text-center text-[13px] text-white outline-none placeholder:text-white/55"
						/>
						<input class="hidden" tabindex="-1" autocomplete="off" aria-hidden="true" bind:value={hp} />
						<button class="border border-white px-4 py-1.5 text-[10.5px] tracking-[0.12em] uppercase hover:bg-white hover:text-[#0a0ad0] disabled:opacity-50" disabled={busy}>
							Get the code
						</button>
						{#if problem}<p class="text-[11px]" role="alert">{problem}</p>{/if}
					</form>
					<button class="text-[11px] underline text-white/75" onclick={close}>No thanks</button>
				{/if}
			</div>
		</div>
	</div>
{/if}
