<script>
	import { shopPolicies } from '../policies.js';
	import { toggleLook } from '../look.svelte.js';
</script>

<footer
	class="flex w-full flex-[1_1_calc(4rem_+_3vw)] flex-col items-center justify-end px-5 pb-6 max-md:px-1 max-md:pb-8 md:flex-[1_1_2.5vw] md:justify-center md:py-0"
>
	<ul
		class="flex flex-wrap items-center justify-center gap-2 text-sm text-black/60 max-md:gap-x-1 max-md:gap-y-0.5 max-md:mt-8 max-md:text-[10px] md:my-4"
	>
		{#each shopPolicies as { href, label } (href)}
			<li><a class="px-3 max-md:px-1" {href}>{label}</a></li>
		{/each}
		<li><button class="px-3 uppercase max-md:px-1" onclick={toggleLook}>New design</button></li>
	</ul>
</footer>
