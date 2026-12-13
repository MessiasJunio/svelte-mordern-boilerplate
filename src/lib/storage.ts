// Web storage that never throws: it can be blocked or full, and the app must still work.
type Area = 'local' | 'session';

const open = (area: Area) => (area === 'local' ? localStorage : sessionStorage);

export function readStorage(key: string, area: Area = 'local') {
	try {
		return open(area).getItem(key) ?? '';
	} catch {
		return '';
	}
}

export function writeStorage(key: string, value: string, area: Area = 'local') {
	try {
		open(area).setItem(key, value);
	} catch {
		// Nothing to do: the value is lost when the page closes.
	}
}

/** Reads a value once: the next read finds nothing. */
export function takeStorage(key: string, area: Area = 'local') {
	const value = readStorage(key, area);
	if (value) writeStorage(key, '', area);
	return value;
}
