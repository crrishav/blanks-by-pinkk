<script>
	import { onMount } from 'svelte';
	import { money } from '../../lib/pricing.js';
	import Logo from '../../lib/components/Logo.svelte';

	/** @type {'loading' | 'signedOut' | 'closed' | 'ready'} */
	let phase = $state('loading');
	let password = $state('');
	let loginError = $state('');
	let status = $state(null);
	let orders = $state([]);
	let signups = $state([]);
	let problem = $state('');
	let filter = $state('to send');
	let showTest = $state(false);
	let openId = $state(null);
	let form = $state({ carrier: 'Royal Mail', tracking: '', trackingUrl: '', notify: true });
	let busy = $state(false);

	const FILTERS = ['to send', 'dispatched', 'pending', 'refunded', 'all'];
	const CARRIERS = ['Royal Mail', 'Evri', 'DPD', 'DHL', 'Parcelforce', 'Hand delivered', 'Other'];

	async function api(path, body) {
		const response = await fetch(`/api/admin${path}`, {
			method: body ? 'POST' : 'GET',
			headers: body ? { 'content-type': 'application/json' } : {},
			body: body ? JSON.stringify(body) : undefined
		});
		const data = await response.json().catch(() => ({}));
		if (response.status === 401 && path !== '/login') phase = 'signedOut';
		if (response.status === 503 && path === '/status') phase = 'closed';
		return { ok: response.ok, status: response.status, data };
	}

	async function load() {
		problem = '';
		const s = await api('/status');
		if (!s.ok) return;
		status = s.data;
		phase = 'ready';
		const [o, u] = await Promise.all([status.stripe ? api('/orders') : null, api('/signups')]);
		if (o && !o.ok) problem = o.data.error ?? 'Orders could not be loaded';
		orders = o?.ok ? o.data.orders : [];
		signups = u.ok ? u.data.signups : [];
	}

	async function login(event) {
		event.preventDefault();
		busy = true;
		const r = await api('/login', { password });
		busy = false;
		if (!r.ok) {
			loginError = r.data.error ?? 'Could not sign in';
			return;
		}
		password = '';
		loginError = '';
		await load();
	}

	async function logout() {
		await api('/logout', {});
		phase = 'signedOut';
		orders = [];
		signups = [];
	}

	const visible = $derived(
		orders.filter((o) => (showTest || o.live) && (filter === 'all' || o.status === filter))
	);
	const counted = $derived(orders.filter((o) => showTest || o.live));
	const sum = (list, key) => list.reduce((total, o) => total + (o[key] ?? 0), 0);
	const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).getTime() / 1000;
	const thisMonth = $derived(counted.filter((o) => o.created >= monthStart));
	const countBy = (s) => counted.filter((o) => o.status === s).length;

	/** Garments still to send, by product and size: what the factory has to make or pick. */
	const toMake = $derived.by(() => {
		const table = new Map();
		for (const o of counted.filter((x) => x.status === 'to send')) {
			for (const line of o.items) {
				const row = table.get(line.name) ?? new Map();
				row.set(line.size, (row.get(line.size) ?? 0) + line.qty);
				table.set(line.name, row);
			}
		}
		return [...table].map(([name, sizes]) => ({
			name,
			sizes: [...sizes].sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
		}));
	});

	const date = (seconds) =>
		new Date(seconds * 1000).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
	const address = (a) =>
		a ? [a.line1, a.line2, a.city, a.state, a.postal_code, a.country].filter(Boolean).join(', ') : '';

	function startDispatch(order) {
		openId = openId === order.id ? null : order.id;
		form = { carrier: 'Royal Mail', tracking: '', trackingUrl: '', notify: Boolean(status?.email) };
	}

	async function dispatch(order) {
		busy = true;
		const r = await api('/dispatch', { id: order.id, ...form });
		busy = false;
		if (!r.ok) {
			problem = r.data.error ?? 'Could not save';
			return;
		}
		openId = null;
		problem = r.data.emailed ? '' : form.notify ? 'Saved. The customer was not emailed: email is not set up.' : '';
		await load();
	}

	async function sendToKazi(order) {
		busy = true;
		const r = await api('/send-to-kazi', { id: order.id });
		busy = false;
		problem = r.ok ? '' : (r.data.error ?? 'The dashboard did not take it');
		await load();
	}

	async function removeSignup(email) {
		if (!confirm(`Remove ${email} from the list?`)) return;
		await api('/signups/delete', { email });
		signups = signups.filter((s) => s.email !== email);
	}

	function signupsCsv() {
		const rows = [['Email', 'Signed up'], ...signups.map((s) => [s.email, s.at ?? ''])];
		const blob = new Blob([rows.map((r) => r.join(',')).join('\r\n')], { type: 'text/csv' });
		const a = document.createElement('a');
		a.href = URL.createObjectURL(blob);
		a.download = 'blanks-by-pinkk-signups.csv';
		a.click();
	}

	const copy = (text) => navigator.clipboard?.writeText(text);

	onMount(load);
</script>

<svelte:head>
	<title>Orders | Blanks By Pinkk</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<main class="mx-auto flex min-h-dvh max-w-5xl flex-col gap-6 px-4 py-5 text-sm">
	<header class="flex items-center justify-between">
		<a href="/"><Logo class="h-auto w-24" /></a>
		<span class="tracking-widest uppercase">Orders</span>
		{#if phase === 'ready'}
			<button class="uppercase underline" onclick={logout}>Sign out</button>
		{:else}
			<span class="w-16"></span>
		{/if}
	</header>

	{#if phase === 'loading'}
		<p class="py-20 text-center uppercase opacity-50">Loading…</p>
	{:else if phase === 'closed'}
		<p class="py-20 text-center uppercase opacity-60">The order tracker is not set up yet</p>
	{:else if phase === 'signedOut'}
		<form class="mx-auto flex w-full max-w-xs flex-col gap-2 py-20" onsubmit={login}>
			<input
				type="password"
				class="border border-black p-3"
				placeholder="PASSWORD"
				aria-label="Password"
				autocomplete="current-password"
				bind:value={password}
				required
			/>
			<button class="bg-black p-3 text-white uppercase disabled:opacity-40" disabled={busy}>Sign in</button>
			{#if loginError}<p class="text-xs uppercase" role="alert">{loginError}</p>{/if}
		</form>
	{:else}
		{#if status}
			<ul class="flex flex-wrap gap-2 text-xs uppercase">
				{#each [['Stripe', status.stripe], ['Webhook', status.webhook], ['Email', status.email], ['New order alerts', status.alerts], ['Sign-ups', status.signups]] as [label, on] (label)}
					<li class={['border px-2 py-1', on ? 'border-black' : 'border-black/20 opacity-50']}>
						{label} {on ? '✓' : '·'}
					</li>
				{/each}
			</ul>
		{/if}

		{#if problem}<p class="border border-black p-3 uppercase" role="alert">{problem}</p>{/if}

		<section class="grid grid-cols-2 gap-px border border-black bg-black md:grid-cols-5">
			{#each [['To send', countBy('to send')], ['Orders', counted.filter((o) => o.status !== 'pending').length], ['Gross', money(sum(counted, 'total'))], ['Net after Stripe', money(sum(counted, 'net'))], ['This month', money(sum(thisMonth, 'total'))]] as [label, value] (label)}
				<div class="flex flex-col gap-1 bg-white p-3 last:col-span-2 md:last:col-span-1">
					<span class="text-xs uppercase opacity-60">{label}</span>
					<span class="text-lg">{value}</span>
				</div>
			{/each}
		</section>

		{#if toMake.length}
			<section>
				<h2 class="pb-2 uppercase">To make or pick</h2>
				<table class="w-full border-collapse">
					<tbody>
						{#each toMake as row (row.name)}
							<tr class="border-t border-black/20">
								<td class="py-2 uppercase">{row.name}</td>
								<td class="py-2 text-right">
									{#each row.sizes as [size, qty] (size)}
										<span class="ml-4">Size {size} × {qty}</span>
									{/each}
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</section>
		{/if}

		<section class="flex flex-col gap-3">
			<div class="flex flex-wrap items-center gap-2">
				{#each FILTERS as f (f)}
					<button
						class={['border px-3 py-1 uppercase', filter === f ? 'bg-black text-white' : 'border-black']}
						onclick={() => (filter = f)}
					>
						{f}
					</button>
				{/each}
				<label class="ml-auto flex items-center gap-2 text-xs uppercase">
					<input type="checkbox" bind:checked={showTest} /> Test orders
				</label>
				{#if status?.stripe}
					<a class="text-xs uppercase underline" href="/api/admin/orders.csv" download>Export CSV</a>
				{/if}
			</div>

			{#if !status?.stripe}
				<p class="py-10 text-center uppercase opacity-50">Connect Stripe to see orders</p>
			{/if}

			{#each visible as order (order.id)}
				<article class="flex flex-col gap-3 border border-black p-4">
					<div class="flex flex-wrap items-baseline justify-between gap-2">
						<div class="flex flex-col">
							<span class="uppercase">{order.customer.name || 'No name'}{order.live ? '' : ' · test'}</span>
							<span class="text-xs opacity-60">{date(order.created)} · {order.customer.email}{order.customer.phone ? ` · ${order.customer.phone}` : ''}</span>
						</div>
						<span class="border border-black px-2 py-0.5 text-xs uppercase">{order.status}</span>
					</div>

					<ul>
						{#each order.items as line, i (i)}
							<li class="uppercase">{line.name} · Size {line.size} × {line.qty}</li>
						{/each}
					</ul>

					{#if order.address}
						<button class="text-left text-xs opacity-70 hover:opacity-100" title="Copy address" onclick={() => copy(`${order.customer.name}\n${address(order.address)}`)}>
							{address(order.address)} ⧉
						</button>
					{/if}

					<div class="flex flex-wrap gap-x-5 gap-y-1 text-xs uppercase">
						<span>Paid {money(order.total)}</span>
						{#if order.delivery}<span>Delivery {money(order.delivery)}</span>{/if}
						{#if order.discount}<span>Discount {money(order.discount)}</span>{/if}
						{#if order.fee !== null}<span>Stripe fee {money(order.fee)}</span>{/if}
						{#if order.refunded}<span>Refunded {money(order.refunded)}</span>{/if}
						{#if order.net !== null}<span>Net {money(order.net)}</span>{/if}
					</div>

					<div class="flex flex-wrap items-center gap-3 text-xs uppercase">
						{#if order.kaziRef}
							<a class="underline" href="{status.dashboard}/production" target="_blank" rel="noopener">
								Kazi {order.kaziRef} ↗
							</a>
						{:else if order.status !== 'pending'}
							<button class="underline disabled:opacity-40" disabled={busy} onclick={() => sendToKazi(order)}>
								Not in Kazi dashboard · send now
							</button>
						{/if}
						{#if order.dispatchedAt}
							<span>
								Sent {date(Date.parse(order.dispatchedAt) / 1000)}{order.carrier ? ` · ${order.carrier}` : ''}
								{#if order.tracking}
									· {#if order.trackingUrl}<a class="underline" href={order.trackingUrl} target="_blank" rel="noopener">{order.tracking}</a>{:else}{order.tracking}{/if}
								{/if}
							</span>
						{/if}
						{#if order.paymentIntent}
							<a class="underline opacity-60" href="https://dashboard.stripe.com/{order.live ? '' : 'test/'}payments/{order.paymentIntent}" target="_blank" rel="noopener">Stripe ↗</a>
						{/if}
						{#if order.status === 'to send' || order.status === 'dispatched'}
							<button class="ml-auto border border-black px-3 py-1 uppercase" onclick={() => startDispatch(order)}>
								{order.status === 'dispatched' ? 'Edit dispatch' : 'Mark sent'}
							</button>
						{/if}
					</div>

					{#if openId === order.id}
						<form class="flex flex-wrap items-end gap-2 border-t border-black/20 pt-3" onsubmit={(e) => { e.preventDefault(); dispatch(order); }}>
							<label class="flex flex-col gap-1 text-xs uppercase">Carrier
								<select class="border border-black p-2" bind:value={form.carrier}>
									{#each CARRIERS as c (c)}<option>{c}</option>{/each}
								</select>
							</label>
							<label class="flex flex-col gap-1 text-xs uppercase">Tracking number
								<input class="border border-black p-2" bind:value={form.tracking} maxlength="80" />
							</label>
							{#if form.carrier !== 'Royal Mail'}
								<label class="flex flex-col gap-1 text-xs uppercase">Tracking link
									<input class="border border-black p-2" type="url" placeholder="https://" bind:value={form.trackingUrl} />
								</label>
							{/if}
							<label class={['flex items-center gap-2 text-xs uppercase', !status.email && 'opacity-40']}>
								<input type="checkbox" bind:checked={form.notify} disabled={!status.email} /> Email the customer
							</label>
							<button class="bg-black px-4 py-2 text-white uppercase disabled:opacity-40" disabled={busy}>Save</button>
						</form>
					{/if}
				</article>
			{:else}
				{#if status?.stripe}<p class="py-10 text-center uppercase opacity-50">No orders here</p>{/if}
			{/each}
		</section>

		<section class="flex flex-col gap-2 pb-10">
			<div class="flex items-center justify-between">
				<h2 class="uppercase">Email sign-ups · {signups.length}</h2>
				{#if signups.length}<button class="text-xs uppercase underline" onclick={signupsCsv}>Export CSV</button>{/if}
			</div>
			{#if !status?.signups}
				<p class="text-xs uppercase opacity-50">Sign-ups are off until storage is connected</p>
			{/if}
			<ul>
				{#each signups as s (s.email)}
					<li class="flex justify-between border-t border-black/20 py-2">
						<span>{s.email}</span>
						<span class="flex gap-4 text-xs opacity-60">
							{s.at ? date(Date.parse(s.at) / 1000) : ''}
							<button class="underline" onclick={() => removeSignup(s.email)}>Remove</button>
						</span>
					</li>
				{/each}
			</ul>
		</section>
	{/if}
</main>
