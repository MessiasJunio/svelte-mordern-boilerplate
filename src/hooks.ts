import type { Reroute } from '@sveltejs/kit/hooks';

/** Addresses of the old site: shared catalogue links, installed apps and the Meta settings use them. */
const oldPages: Partial<Record<string, string>> = {
	'/index.html': '/',
	'/aluno.html': '/aluno',
	'/ajuda.html': '/ajuda',
	'/catalogo.html': '/catalogo',
	'/privacidade.html': '/privacidade'
};

export const reroute: Reroute = ({ url }) => oldPages[url.pathname];
