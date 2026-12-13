export type Environment = 'production' | 'staging';

/**
 * Which Firebase project to use. As in MEPRO APP, a hostname with "staging" uses the test project
 * and any other uses production. Local runs also use staging, so development never touches real data.
 */
export function environmentFor(hostname: string, dev: boolean): Environment {
	const local = hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]';
	return dev || local || /staging/i.test(hostname) ? 'staging' : 'production';
}
