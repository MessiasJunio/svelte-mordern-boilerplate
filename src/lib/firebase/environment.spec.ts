import { describe, expect, it } from 'vitest';
import { environmentFor } from './environment';

describe('environmentFor', () => {
	it.each([
		['meproapp.web.app', false, 'production'],
		['climapro-22c84.web.app', false, 'production'],
		['mepro-staging.web.app', false, 'staging'],
		['localhost', false, 'staging'],
		['192.168.0.10', true, 'staging']
	])('%s (dev: %s) uses %s', (hostname, dev, expected) => {
		expect(environmentFor(hostname, dev)).toBe(expected);
	});
});
