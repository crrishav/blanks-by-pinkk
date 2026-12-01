/**
 * Runs `task` once the page has finished loading and the browser has a quiet moment,
 * so extras never compete with what is on screen. Returns a function that cancels it.
 */
export function whenSettled(task) {
	let handle;
	const schedule = () => {
		handle = window.requestIdleCallback
			? requestIdleCallback(task, { timeout: 2000 })
			: setTimeout(task, 200);
	};

	if (document.readyState === 'complete') schedule();
	else addEventListener('load', schedule, { once: true });

	return () => {
		removeEventListener('load', schedule);
		if (window.cancelIdleCallback) cancelIdleCallback(handle);
		else clearTimeout(handle);
	};
}
