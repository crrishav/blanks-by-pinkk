import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';

export default {
	// Every page is built ahead of time. The fallback is the page shown for unknown addresses.
	plugins: [tailwindcss(), sveltekit({ adapter: adapter({ fallback: '404.html' }) })]
};
