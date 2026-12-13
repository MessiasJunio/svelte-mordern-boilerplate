import type { Handle } from '@sveltejs/kit/hooks';

/** The security headers MEPRO APP gets from `firebase.json` on Firebase Hosting. */
const securityHeaders = {
	'X-Content-Type-Options': 'nosniff',
	'X-Frame-Options': 'SAMEORIGIN',
	'Referrer-Policy': 'strict-origin-when-cross-origin',
	'Permissions-Policy': 'geolocation=(), microphone=(), payment=()'
};

/** The public catalogue shows data that other people typed in, so it may only reach Firestore. */
const catalogueCsp = [
	"default-src 'self'",
	"script-src 'self' 'unsafe-inline'",
	"style-src 'self' 'unsafe-inline'",
	"img-src 'self' data:",
	"connect-src 'self' https://firestore.googleapis.com",
	"object-src 'none'",
	"base-uri 'none'",
	"form-action 'none'"
].join('; ');

export const handle: Handle = async ({ event, resolve }) => {
	const response = await resolve(event);
	for (const [name, value] of Object.entries(securityHeaders)) response.headers.set(name, value);
	if (event.route.id === '/catalogo') {
		response.headers.set('Content-Security-Policy', catalogueCsp);
	}
	return response;
};
