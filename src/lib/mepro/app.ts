import { session, type Account } from '#lib/auth/session.svelte.ts';
import type { UserDocument } from '#lib/auth/user.ts';
import { app, auth } from '#lib/firebase/app.ts';
import { firebaseConfig } from '#lib/firebase/config.ts';
import { firestore } from '#lib/firebase/firestore.ts';
import { sdk } from '#lib/firebase/sdk.ts';

/** What the scripts in `./js` get from the Svelte side, as the global `MEPRO`. */
const bridge = {
	config: firebaseConfig,
	app,
	auth,
	firestore,
	sdk,
	sair: (message: string) => void session.logout(message),
	carregarMessaging: () => import('firebase/messaging'),
	registrarServiceWorker: () =>
		navigator.serviceWorker.register('/service-worker.js', {
			// Vite serves the worker unbundled in development.
			type: import.meta.env.DEV ? 'module' : 'classic'
		})
};

declare global {
	interface Window {
		MEPRO: typeof bridge;
		iniciarMepro: (conta: { id: string; dados: UserDocument | null }) => void;
	}
}

/**
 * The app scripts. They are classic scripts and not modules: they share one global scope, and the
 * HTML they build calls their functions from `onclick` attributes.
 */
const scripts = import.meta.glob<string>('./js/*.js', {
	query: '?url&no-inline',
	import: 'default',
	eager: true
});

let loading: Promise<unknown> | undefined;

function load(src: string) {
	return new Promise<void>((resolve, reject) => {
		const script = document.createElement('script');
		// Download in parallel, run in order: a file uses only those with a lower number.
		script.async = false;
		script.src = src;
		script.onload = () => resolve();
		script.onerror = () => reject(new Error(`Could not load ${src}`));
		document.head.append(script);
	});
}

/** Loads the app scripts and opens the app for `account`. The page must already have its markup. */
export async function startApp(account: Account) {
	window.MEPRO = bridge;
	loading ??= Promise.all(
		Object.keys(scripts)
			.sort(byLoadOrder)
			.map((file) => load(scripts[file]))
	);
	await loading;
	window.iniciarMepro({ id: account.id, dados: account.profile });
}

/** By number, except 35 (start), which always runs last. */
function byLoadOrder(a: string, b: string) {
	const last = (file: string) => Number(file.includes('/35-'));
	return last(a) - last(b) || a.localeCompare(b);
}
