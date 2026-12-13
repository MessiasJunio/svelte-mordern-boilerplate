import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { formatWait, recordFailure, recordSuccess, remainingWait } from './login-throttle';

const fail = (username: string, times: number) => {
	for (let i = 0; i < times; i++) recordFailure(username);
};

describe('login throttle', () => {
	beforeEach(() => {
		vi.useFakeTimers();
		const items = new Map<string, string>();
		vi.stubGlobal('localStorage', {
			getItem: (key: string) => items.get(key) ?? null,
			setItem: (key: string, value: string) => items.set(key, value)
		});
	});

	afterEach(() => {
		vi.useRealTimers();
		vi.unstubAllGlobals();
	});

	it.each([
		[2, 0],
		[3, 30],
		[5, 120],
		[7, 300],
		[10, 900]
	])('after %i failures waits %i s', (failures, seconds) => {
		fail('carlos', failures);
		expect(remainingWait('carlos')).toBe(seconds * 1000);
	});

	it('blocks the whole device after twice as many failures', () => {
		fail('ana', 2);
		fail('bia', 2);
		fail('caio', 1);
		expect(remainingWait('davi')).toBeLessThanOrEqual(0);
		fail('caio', 1);
		expect(remainingWait('davi')).toBe(30_000);
	});

	it('forgets the failures after a success', () => {
		fail('carlos', 3);
		recordSuccess('carlos');
		expect(remainingWait('carlos')).toBeLessThanOrEqual(0);
		fail('carlos', 2);
		expect(remainingWait('carlos')).toBeLessThanOrEqual(0);
	});

	it('starts over a day after the last failure', () => {
		fail('carlos', 2);
		vi.advanceTimersByTime(24 * 60 * 60 * 1000);
		fail('carlos', 1);
		expect(remainingWait('carlos')).toBeLessThanOrEqual(0);
	});

	it('honours the minimum wait asked by Firebase', () => {
		recordFailure('carlos', 300);
		expect(remainingWait('carlos')).toBe(300_000);
	});

	it('formats the wait', () => {
		expect(formatWait(29_500)).toBe('30 s');
		expect(formatWait(61_000)).toBe('2 min');
	});
});
