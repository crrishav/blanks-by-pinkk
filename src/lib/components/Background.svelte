<script>
	import { onMount } from 'svelte';
	import { whenSettled } from '../idle.js';
	import wideStill from '../assets/video/background.webp';
	import wideAv1 from '../assets/video/background-av1.mp4?url';
	import wideH264 from '../assets/video/background.mp4?url';
	import phoneStill from '../assets/video/background-phone.webp';
	import phoneAv1 from '../assets/video/background-phone-av1.mp4?url';
	import phoneH264 from '../assets/video/background-phone.mp4?url';

	// Phones get a copy rotated to 9:16. The same width as Tailwind's `md` breakpoint.
	const PHONE = '(max-width: 767px)';

	let video;
	let playing = $state(false);

	onMount(() => {
		// The still image is all that visitors get if they ask for less motion or less
		// data, or are on a very slow connection. The video is then never downloaded.
		const connection = navigator.connection;
		if (
			matchMedia('(prefers-reduced-motion: reduce)').matches ||
			connection?.saveData ||
			connection?.effectiveType?.includes('2g')
		) {
			return;
		}

		const phone = matchMedia(PHONE);
		const av1 = video.canPlayType('video/mp4; codecs="av01.0.04M.08"') !== '';

		function load(useAv1 = av1) {
			playing = false;
			const [small, fallback] = phone.matches ? [phoneAv1, phoneH264] : [wideAv1, wideH264];
			video.src = useAv1 ? small : fallback;
			video.muted = true;
			// Playback can be refused (for example in battery saver); the still then stays.
			video.play().catch(() => {});
		}

		// Some browsers claim AV1 support and then fail to decode it.
		const retry = () => {
			if (video.src.includes('-av1')) load(false);
		};
		// A video does not change file by itself when the screen is turned or resized.
		const swap = () => load();

		const cancel = whenSettled(() => {
			video.addEventListener('error', retry);
			phone.addEventListener('change', swap);
			load();
		});

		return () => {
			cancel();
			video.removeEventListener('error', retry);
			phone.removeEventListener('change', swap);
		};
	});
</script>

<!-- Behind every shop page, faded so black text and products stay readable over the strokes. -->
<div class="pointer-events-none fixed inset-0 -z-10 opacity-45" aria-hidden="true">
	<!-- The video's first frame, shown until the video itself is playing. -->
	<picture>
		<source media={PHONE} srcset={phoneStill} />
		<img class="absolute inset-0 h-full w-full object-cover" src={wideStill} alt="" />
	</picture>
	<video
		bind:this={video}
		class="absolute inset-0 h-full w-full object-cover transition-opacity duration-300"
		class:opacity-0={!playing}
		onplaying={() => (playing = true)}
		loop
		muted
		playsinline
		preload="none"
		disablepictureinpicture
		tabindex="-1"
	></video>
</div>
