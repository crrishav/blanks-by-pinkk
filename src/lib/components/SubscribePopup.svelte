<script>
	import { shop } from '../shop.svelte.js';

	const close = () => (shop.popupClosed = true);
</script>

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
			<!-- Visual only: nothing is sent or stored. -->
			<form
				class="flex w-full flex-col gap-2"
				onsubmit={(e) => {
					e.preventDefault();
					close();
				}}
			>
				<input
					type="email"
					class="w-full border border-black p-3 uppercase"
					placeholder="EMAIL ADDRESS"
					aria-label="Email address"
					autocomplete="off"
				/>
				<button class="w-full bg-black p-3 text-white uppercase transition-opacity hover:opacity-70">
					NEXT
				</button>
			</form>
		</div>
	</div>
</div>
