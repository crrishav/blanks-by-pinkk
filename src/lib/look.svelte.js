/**
 * Which design the shop shows: the current one, or the original (video behind the hoodies).
 * Each visitor's choice is kept in their browser. `app.html` reads it before the page appears
 * and hides the page until the chosen design is in place, so it never flashes the other one.
 */
const KEY = 'look';

export const look = $state({ original: false });

export function loadLook() {
	try {
		look.original = localStorage.getItem(KEY) === 'original';
	} catch {
		look.original = false;
	}
	document.documentElement.dataset.lookReady = '';
}

export function toggleLook() {
	look.original = !look.original;
	try {
		if (look.original) localStorage.setItem(KEY, 'original');
		else localStorage.removeItem(KEY);
	} catch {
		// Without storage the choice lasts for this visit only.
	}
	window.scrollTo(0, 0);
}
