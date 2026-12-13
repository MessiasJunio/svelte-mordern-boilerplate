import {
	browserLocalPersistence,
	browserSessionPersistence,
	setPersistence,
	signInWithEmailAndPassword
} from 'firebase/auth';
import { auth } from '#lib/firebase/app.ts';
import { writeStorage } from '#lib/storage.ts';
import type { Credentials } from './credentials.ts';
import { errorCode, errorMessage, INVALID_CREDENTIALS, isCredentialError } from './errors.ts';
import { formatWait, recordFailure, recordSuccess, remainingWait } from './login-throttle.ts';
import { isValidUsername, loginEmail } from './user.ts';

// The login and the app are separate documents. These session storage keys connect them.
/** Set when this device has just logged in, so the app claims the single device of the user. */
export const NEW_LOGIN = 'mepro_login_novo';
/** Why the last session ended. */
export const EXIT_MESSAGE = 'mepro_login_msg';

/** Returns the message to show, or `null` when Firebase accepted the login. */
export async function login(credentials: Credentials): Promise<string | null> {
	const { password, keep, website } = credentials;
	const username = credentials.username.trim();
	const key = username.toLowerCase();

	const wait = remainingWait(key);
	if (wait > 0) return `Muitas tentativas. Aguarde ${formatWait(wait)} para tentar de novo.`;

	if (website || !isValidUsername(username)) {
		// A bot filled the hidden field, or no such user can exist: same answer, no request.
		recordFailure(key);
		await new Promise((resolve) => setTimeout(resolve, 700 + Math.random() * 600));
		return INVALID_CREDENTIALS;
	}

	try {
		await setPersistence(auth, keep ? browserLocalPersistence : browserSessionPersistence);
		// Before signing in: the page is left as soon as Firebase reports the user.
		writeStorage(NEW_LOGIN, '1', 'session');
		await signInWithEmailAndPassword(auth, loginEmail(username), password);
		recordSuccess(key);
		return null;
	} catch (error) {
		writeStorage(NEW_LOGIN, '', 'session');
		if (isCredentialError(error)) recordFailure(key);
		else if (errorCode(error) === 'auth/too-many-requests') recordFailure(key, 300);
		return errorMessage(error);
	}
}
