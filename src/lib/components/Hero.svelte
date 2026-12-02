<script>
	import wideStill from '../assets/video/background.webp';
	import phoneStill from '../assets/video/background-phone.webp';
</script>

<!-- A still frame of the brand video; phones get the 9:16 crop. -->
<picture>
	<source media="(max-width: 767px)" srcset={phoneStill} />
	<img
		class="h-[62svh] w-full object-cover md:h-[78svh]"
		src={wideStill}
		alt=""
		fetchpriority="high"
	/>
</picture>
