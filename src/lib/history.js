import { goto } from '$app/navigation';

// Only needed where the browser cannot say whether there is a page to go back to.
let moved = false;

/** Call after every navigation. */
export function noteNavigation(navigation) {
	if (navigation.from) moved = true;
}

/**
 * Whether the previous history entry is a page of this site. The browser's own answer
 * survives reloads; it is false when the visitor landed straight on this page.
 */
export const canGoBack = () => window.navigation?.canGoBack ?? moved;

/** Return to where the visitor came from, or to the shop if they came from elsewhere. */
export function goBack() {
	if (canGoBack()) history.back();
	else goto('/');
}
