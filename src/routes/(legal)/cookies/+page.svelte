<script>
	import Detail from '../../../lib/components/Detail.svelte';
</script>

<svelte:head><title>Cookie Policy | Blanks By Pinkk</title></svelte:head>

<h1>Cookie Policy</h1>
<p>
	This website sets no cookies, and has no advertising or analytics tracking. It does use your
	browser's own storage, which UK rules on cookies and similar technologies also cover.
</p>

<h2>What is stored</h2>
<dl>
	<dt>cart (local storage)</dt>
	<dd>Remembers the items in your cart. It stays until you empty the cart or clear site data.</dd>
	<dt>sveltekit: entries (session storage)</dt>
	<dd>
		Remember your place as you move between pages, so the back button works. Removed when you close
		the tab.
	</dd>
</dl>
<p>
	Both are strictly necessary for features you ask for, so we do not ask for consent. The information
	stays on your device. You can delete or block it in your browser settings; the cart may then not be
	remembered.
</p>
<p>
	If we add anything that needs your consent, we will ask first and update this page. Questions:
	<Detail name="email" />.
</p>
