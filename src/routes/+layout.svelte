<script>
	import '../app.css';
	import { onMount } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import { loadCart } from '../lib/shop.svelte.js';
	import { loadLook } from '../lib/look.svelte.js';
	import { noteNavigation } from '../lib/history.js';
	import font from '@fontsource/questrial/files/questrial-latin-400-normal.woff2?url';

	let { children } = $props();

	onMount(() => {
		loadCart();
		loadLook();
	});
	afterNavigate(noteNavigation);
</script>

<svelte:head>
	<title>Blanks By Pinkk</title>
	<!-- Ask for the font early, so text does not change typeface after it appears. -->
	<link rel="preload" href={font} as="font" type="font/woff2" crossorigin="anonymous" />
</svelte:head>

{@render children()}
