import { resolve } from '$app/paths';
import swaggerCss from 'swagger-ui-dist/swagger-ui.css?url';
import swaggerJs from 'swagger-ui-dist/swagger-ui-bundle.js?url';
import type { RequestHandler } from './$types';

// Plain HTML rather than a +page.svelte, so Tailwind's reset in the root layout
// does not break the Swagger UI styles.
export const GET: RequestHandler = () =>
	new Response(
		`<!doctype html>
<html lang="en">
	<head>
		<meta charset="utf-8" />
		<meta name="viewport" content="width=device-width, initial-scale=1" />
		<title>API docs</title>
		<link rel="stylesheet" href="${swaggerCss}" />
	</head>
	<body>
		<div id="swagger-ui"></div>
		<script src="${swaggerJs}"></script>
		<script>
			SwaggerUIBundle({ url: '${resolve('/api/openapi.json')}', dom_id: '#swagger-ui' });
		</script>
	</body>
</html>`,
		{ headers: { 'content-type': 'text/html; charset=utf-8' } }
	);
