import { readStorage, writeStorage } from '#lib/storage.ts';

/**
 * Progressive waiting time after failed logins, per username and per device.
 * It only slows down guessing on this device; Firebase Auth has its own limit on the server.
 */
const STORAGE_KEY = 'mepro_lgTent';
const DAY = 24 * 60 * 60 * 1000;
/** Counts the failures of every username on this device. Not a valid username, so it cannot clash. */
const DEVICE = '*';
/** [failures, seconds to wait], highest first. The device as a whole tolerates twice as many. */
const WAITS = [
	[10, 900],
	[7, 300],
	[5, 120],
	[3, 30]
] as const;

type Attempts = { count: number; last: number; until: number };
type AttemptsByKey = Partial<Record<string, Attempts>>;

function read(): AttemptsByKey {
	try {
		return (JSON.parse(readStorage(STORAGE_KEY) || '{}') ?? {}) as AttemptsByKey;
	} catch {
		return {};
	}
}

const write = (attempts: AttemptsByKey) => writeStorage(STORAGE_KEY, JSON.stringify(attempts));

/** Milliseconds until `username` may try again; zero or less means now. */
export function remainingWait(username: string) {
	const attempts = read();
	return Math.max(attempts[username]?.until ?? 0, attempts[DEVICE]?.until ?? 0) - Date.now();
}

export function recordFailure(username: string, minimumSeconds = 0) {
	const attempts = read();
	const now = Date.now();
	for (const key of [username, DEVICE]) {
		const previous = attempts[key];
		const count = (previous && now - previous.last < DAY ? previous.count : 0) + 1;
		const tolerance = key === DEVICE ? 2 : 1;
		const wait = WAITS.find(([failures]) => count >= failures * tolerance)?.[1] ?? 0;
		attempts[key] = {
			count,
			last: now,
			until: now + 1000 * Math.max(minimumSeconds, wait)
		};
	}
	write(attempts);
}

export function recordSuccess(username: string) {
	const attempts = read();
	delete attempts[username];
	const device = attempts[DEVICE];
	if (device) {
		device.count = Math.max(0, device.count - 3);
		device.until = 0;
	}
	write(attempts);
}

export function formatWait(milliseconds: number) {
	const seconds = Math.ceil(milliseconds / 1000);
	return seconds < 60 ? `${seconds} s` : `${Math.ceil(seconds / 60)} min`;
}
