<script>
	import { onMount } from 'svelte';
	import { products } from '../../../lib/catalog.js';
	import { business } from '../../../lib/business.js';
	import Footer from '../../../lib/components/Footer.svelte';

	const PLACEMENTS = ['Left chest', 'Centre chest', 'Back', 'Sleeve', 'Hood', 'Other'];
	const MAX_FILE = 3_000_000;

	let form = $state({ name: '', email: '', phone: '', colour: products[0].id, qty: 1, placement: 'Left chest', notes: '' });
	let file = $state(null);
	let hp = $state('');
	let busy = $state(false);
	let sent = $state(false);
	let problem = $state('');
	// One key per request, reused if the visitor retries, so the factory never gets it twice.
	const key = crypto.randomUUID?.() ?? null;

	const chosen = $derived(products.find((p) => p.id === form.colour));

	// Product pages link here with their colour already chosen.
	onMount(() => {
		const colour = new URLSearchParams(location.search).get('colour');
		if (products.some((p) => p.id === colour)) form.colour = colour;
	});

	function pickFile(event) {
		problem = '';
		const picked = event.currentTarget.files?.[0] ?? null;
		if (picked && picked.size > MAX_FILE) {
			problem = 'Artwork must be under 3 MB.';
			event.currentTarget.value = '';
			file = null;
			return;
		}
		file = picked;
	}

	const base64 = (blob) =>
		new Promise((resolve, reject) => {
			const reader = new FileReader();
			reader.onload = () => resolve(String(reader.result).split(',')[1]);
			reader.onerror = reject;
			reader.readAsDataURL(blob);
		});

	async function submit(event) {
		event.preventDefault();
		busy = true;
		problem = '';
		try {
			const artwork = file ? { name: file.name, type: file.type, data: await base64(file) } : null;
			const response = await fetch('/api/embroidery', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ ...form, qty: Number(form.qty), key, artwork, hp })
			});
			const result = await response.json().catch(() => ({}));
			if (result.ok) sent = true;
			else problem = result.error ?? 'Please try again.';
		} catch {
			problem = 'We could not send that just now. Please try again in a few minutes.';
		}
		busy = false;
	}
</script>

<svelte:head>
	<title>Custom embroidery | Blanks By Pinkk</title>
	<meta name="description" content="Custom embroidery on Blanks By Pinkk hoodies. Send your logo or artwork for a quote." />
</svelte:head>

<div class="mx-auto grid max-w-5xl gap-10 px-4 pt-10 pb-6 text-[13px] md:grid-cols-[1fr_1.2fr] md:px-6 md:pt-16">
	<section class="flex flex-col gap-4">
		<h1 class="text-[15px]">Custom embroidery</h1>
		<p class="text-black/70">
			Your logo, name or artwork stitched onto any HD-01 hoodie. Tell us what you have in mind and we
			will reply by email with a quote and a proof before anything is made.
		</p>
		{#if chosen}
			<div class="aspect-[4/5] w-full max-w-xs bg-[#f3f3f1]">
				<img class="h-full w-full object-contain p-[12%]" sizes="320px" srcset={chosen.images[0].srcset} src={chosen.images[0].src} alt={chosen.name} />
			</div>
		{/if}
	</section>

	<section>
		{#if sent}
			<div class="flex flex-col gap-3 py-10" role="status">
				<h2 class="text-[15px]">Request sent</h2>
				<p class="text-black/70">Thank you. We will email {form.email} with a quote.</p>
				<a class="underline" href="/">Back to the shop</a>
			</div>
		{:else}
			<form class="flex flex-col gap-5" onsubmit={submit}>
				<div class="grid gap-5 sm:grid-cols-2">
					<div class="flex flex-col gap-1.5"><label for="emb-1" class="text-[12px] text-black/55">Name</label>
						<input id="emb-1" class="border-b border-black/30 bg-transparent py-2 outline-none focus:border-black" bind:value={form.name} required maxlength="120" autocomplete="name" />
					</div>
					<div class="flex flex-col gap-1.5"><label for="emb-2" class="text-[12px] text-black/55">Email</label>
						<input id="emb-2" class="border-b border-black/30 bg-transparent py-2 outline-none focus:border-black" type="email" bind:value={form.email} required autocomplete="email" />
					</div>
					<div class="flex flex-col gap-1.5"><label for="emb-3" class="text-[12px] text-black/55">Phone (optional)</label>
						<input id="emb-3" class="border-b border-black/30 bg-transparent py-2 outline-none focus:border-black" type="tel" bind:value={form.phone} maxlength="40" autocomplete="tel" />
					</div>
					<div class="flex flex-col gap-1.5"><label for="emb-4" class="text-[12px] text-black/55">How many</label>
						<input id="emb-4" class="border-b border-black/30 bg-transparent py-2 outline-none focus:border-black" type="number" min="1" max="100000" inputmode="numeric" bind:value={form.qty} required />
					</div>
					<div class="flex flex-col gap-1.5"><label for="emb-5" class="text-[12px] text-black/55">Colour</label>
						<select id="emb-5" class="border-b border-black/30 bg-transparent py-2 outline-none focus:border-black" bind:value={form.colour}>
							{#each products as p (p.id)}<option value={p.id}>{p.color}</option>{/each}
						</select>
					</div>
					<div class="flex flex-col gap-1.5"><label for="emb-6" class="text-[12px] text-black/55">Placement</label>
						<select id="emb-6" class="border-b border-black/30 bg-transparent py-2 outline-none focus:border-black" bind:value={form.placement}>
							{#each PLACEMENTS as p (p)}<option>{p}</option>{/each}
						</select>
					</div>
				</div>

				<div class="flex flex-col gap-1.5"><label for="emb-7" class="text-[12px] text-black/55">What should we stitch? Size, thread colours, anything else</label>
					<textarea id="emb-7" class="min-h-28 border border-black/30 bg-transparent p-2 outline-none focus:border-black" bind:value={form.notes} maxlength="3000"></textarea>
				</div>

				<div class="flex flex-col gap-1.5"><label for="emb-8" class="text-[12px] text-black/55">Artwork (optional) · PNG, JPEG, WebP or PDF, up to 3 MB</label>
					<input id="emb-8" class="text-[12px] file:mr-3 file:border file:border-black file:bg-white file:px-3 file:py-1.5" type="file" accept="image/png,image/jpeg,image/webp,application/pdf" onchange={pickFile} />
				</div>

				<input class="hidden" tabindex="-1" autocomplete="off" aria-hidden="true" bind:value={hp} />

				<button class="h-12 bg-black text-white transition-opacity hover:opacity-85 disabled:opacity-35" disabled={busy}>
					{busy ? 'Sending…' : 'Request a quote'}
				</button>
				{#if problem}<p role="alert">{problem}</p>{/if}
				<p class="text-[11px] text-black/55">
					Your details and artwork go to our workshop, Kazi Manufacturing in Kathmandu, to prepare the
					quote. See our <a class="underline" href="/privacy">privacy policy</a>. Questions: {business.email}
				</p>
			</form>
		{/if}
	</section>
</div>

<Footer />
