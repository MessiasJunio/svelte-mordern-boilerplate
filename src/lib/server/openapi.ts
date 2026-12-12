import type { OpenAPIV3_1 } from 'openapi-types';

/** The API description served at `/api/openapi.json`. Add every new endpoint to `paths`. */
export const openapi = {
	openapi: '3.1.0',
	info: {
		title: 'Svelte Modern Boilerplate API',
		version: '0.0.1'
	},
	paths: {
		'/api/health': {
			get: {
				tags: ['System'],
				summary: 'Check that the server is running',
				operationId: 'getHealth',
				responses: {
					'200': {
						description: 'The server is running',
						content: {
							'application/json': {
								schema: { $ref: '#/components/schemas/Health' }
							}
						}
					}
				}
			}
		}
	},
	components: {
		schemas: {
			Health: {
				type: 'object',
				required: ['status'],
				properties: {
					status: { type: 'string', enum: ['ok'] }
				}
			}
		}
	}
} satisfies OpenAPIV3_1.Document;
