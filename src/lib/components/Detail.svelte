<script>
	import { business } from '../business.js';

	/** Which entry of the business details to show. */
	let { name } = $props();

	const value = $derived(business[name]);
	const blank = $derived(value?.startsWith('['));
</script>

{#if blank}
	<mark class="bg-yellow-200 px-1">{value}</mark>
{:else if name === 'email'}
	<a href="mailto:{value}">{value}</a>
{:else}{value}{/if}
