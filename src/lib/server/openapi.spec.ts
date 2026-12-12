import { describe, expect, it } from 'vitest';
import { openapi } from './openapi';

// The documentation endpoints themselves are not part of the documented API.
const undocumented = ['/api/docs', '/api/openapi.json'];

describe('openapi', () => {
	it('documents every API route, and only routes that exist', () => {
		const routes = Object.keys(import.meta.glob('/src/routes/api/**/+server.ts'))
			.map((file) =>
				file
					.replace('/src/routes', '')
					.replace('/+server.ts', '')
					// SvelteKit `[id]` and `[id=matcher]` are `{id}` in OpenAPI
					.replace(/\[(\w+)(?:=\w+)?\]/g, '{$1}')
			)
			.filter((route) => !undocumented.includes(route));

		expect(Object.keys(openapi.paths).sort()).toEqual(routes.sort());
	});
});
