<script>
	import { page } from '$app/state';
	import { goBack } from '../lib/history.js';
	import Logo from '../lib/components/Logo.svelte';
</script>

<svelte:head>
	<title>{page.status === 404 ? 'Page not found' : 'Something went wrong'} | Blanks By Pinkk</title>
</svelte:head>

<main class="flex min-h-dvh flex-col items-center justify-center gap-6 px-4 text-center uppercase">
	<a href="/" aria-label="Back to the shop"><Logo class="h-auto w-28" /></a>
	<h1>{page.status === 404 ? 'Page not found' : 'Something went wrong'}</h1>
	<button class="underline underline-offset-4" onclick={goBack}>Go back</button>
</main>
