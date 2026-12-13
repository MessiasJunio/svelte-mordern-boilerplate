import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { doc, getDoc, onSnapshot, setDoc, updateDoc } from 'firebase/firestore';
import { auth } from '#lib/firebase/app.ts';
import { firestore } from '#lib/firebase/firestore.ts';
import { readStorage, takeStorage, writeStorage } from '#lib/storage.ts';
import { errorCode, errorMessage } from './errors.ts';
import { EXIT_MESSAGE, NEW_LOGIN } from './login.ts';
import { MAIN_MASTER_EMAIL, type UserDocument } from './user.ts';

const REMOVED = 'Seu acesso foi removido ou desativado.';

export type Account = {
	id: string;
	/** The `usuarios/{id}` document. The main master has none. */
	profile: UserDocument | null;
};

/**
 * - `connecting`: waiting for Firebase to report the stored login
 * - `entering`: loading the profile
 * - `signed-out`: the login page must be opened
 * - `failed`: logged in, but the profile could not be loaded
 */
type Status = 'connecting' | 'entering' | 'signed-in' | 'signed-out' | 'failed';

/** The login of the app page: who is in, and for how long they may stay. */
class Session {
	status = $state<Status>('connecting');
	account = $state.raw<Account | null>(null);
	error = $state('');

	#started = false;
	/** Increases on every auth change, so that slow work of an earlier one is dropped. */
	#run = 0;
	#leaving = false;
	#companyId = '';
	#unsubscribe: (() => void)[] = [];
	#unsubscribeCompany: (() => void) | null = null;

	/** Follows the Firebase login for as long as the page is open. */
	start() {
		if (this.#started) return;
		this.#started = true;
		onAuthStateChanged(auth, (user) => void this.#enter(user));
	}

	/** Ends the session. The login page shows `message`. */
	async logout(message = '') {
		// Signing out makes open listeners fail, and those failures must not replace the message.
		if (this.#leaving) return;
		this.#leaving = true;
		this.#stopWatching();
		writeStorage(EXIT_MESSAGE, message, 'session');
		await signOut(auth);
	}

	async #enter(user: User | null) {
		const run = ++this.#run;
		this.#stopWatching();
		this.account = null;

		if (!user) {
			this.status = 'signed-out';
			return;
		}

		this.status = 'entering';
		const newLogin = takeStorage(NEW_LOGIN, 'session') !== '';

		if (user.email === MAIN_MASTER_EMAIL) {
			this.account = { id: user.uid, profile: null };
			this.status = 'signed-in';
			return;
		}

		const reference = doc(firestore, 'usuarios', user.uid);
		let profile: UserDocument | undefined;
		try {
			profile = (await getDoc(reference)).data() as UserDocument | undefined;
		} catch (error) {
			if (run !== this.#run) return;
			// Keep the new login for the next try, which still has to claim the single device.
			if (newLogin) writeStorage(NEW_LOGIN, '1', 'session');
			this.error = errorMessage(error);
			this.status = 'failed';
			return;
		}
		if (run !== this.#run) return;
		if (!profile) return this.logout('Usuário não encontrado ou removido.');
		if (profile.ativo === false) {
			return this.logout('Usuário desativado. Fale com o administrador.');
		}

		this.account = { id: user.uid, profile };
		this.status = 'signed-in';
		updateDoc(reference, { ultimoAcesso: Date.now() }).catch((error: unknown) =>
			console.warn('ultimoAcesso', error)
		);
		if (profile.perfil !== 'master') this.#keepSingleDevice(user.uid, newLogin);
		this.#watchUser(user.uid, profile);
	}

	#stopWatching() {
		for (const unsubscribe of this.#unsubscribe) unsubscribe();
		this.#unsubscribe = [];
		this.#unsubscribeCompany?.();
		this.#unsubscribeCompany = null;
	}

	/** Ends the session as soon as the access is taken away. */
	#watchUser(id: string, profile: UserDocument) {
		this.#watchCompany(profile);
		this.#unsubscribe.push(
			onSnapshot(
				doc(firestore, 'usuarios', id),
				(snapshot) => {
					const data = snapshot.data() as UserDocument | undefined;
					// Offline, a document that is missing from the cache says nothing about the server.
					if (!data && snapshot.metadata.fromCache) return;
					if (!data || data.ativo === false) return void this.logout(REMOVED);
					if ((data.empresaId ?? '') !== this.#companyId) this.#watchCompany(data);
				},
				(error) => this.#accessError(error)
			)
		);
	}

	#watchCompany(profile: UserDocument) {
		this.#unsubscribeCompany?.();
		this.#unsubscribeCompany = null;
		this.#companyId = profile.empresaId ?? '';
		if (profile.perfil === 'master') return;
		if (!this.#companyId) return void this.logout(REMOVED);

		this.#unsubscribeCompany = onSnapshot(
			doc(firestore, 'empresas', this.#companyId),
			(snapshot) => {
				if (!snapshot.exists() && !snapshot.metadata.fromCache) void this.logout(REMOVED);
			},
			(error) => this.#accessError(error)
		);
	}

	#accessError(error: unknown) {
		console.error(error);
		if (errorCode(error) === 'permission-denied') {
			void this.logout('Seu acesso foi alterado. Entre novamente.');
		}
	}

	/**
	 * One device per user: a new login writes its own id to `sessoes/{uid}`, and any other device
	 * that sees a different id signs out. Reopening the app keeps the id.
	 */
	#keepSingleDevice(id: string, newLogin: boolean) {
		const reference = doc(firestore, 'sessoes', id);
		const storageKey = `mepro_sid_${id}`;
		let deviceId = readStorage(storageKey);
		if (newLogin || !deviceId) {
			deviceId = crypto.randomUUID();
			writeStorage(storageKey, deviceId);
			setDoc(reference, { sid: deviceId, em: Date.now(), disp: deviceName() }).catch(
				(error: unknown) => console.warn('sessoes', error)
			);
		}

		this.#unsubscribe.push(
			onSnapshot(
				reference,
				(snapshot) => {
					const current = snapshot.data() as { sid?: string; disp?: string } | undefined;
					// Read again: another tab of this device may have logged in meanwhile.
					if (!current?.sid || current.sid === (readStorage(storageKey) || deviceId)) return;
					const where = current.disp ? ` (${current.disp})` : '';
					void this.logout(
						`Sua conta foi conectada em outro aparelho${where}. Só é permitido 1 aparelho por usuário – entre de novo para usar aqui.`
					);
				},
				(error) => console.warn('sessoes', error)
			)
		);
	}
}

function deviceName() {
	const agent = navigator.userAgent;
	if (/Android/i.test(agent)) return 'celular Android';
	if (/iPhone|iPad/i.test(agent)) return 'iPhone/iPad';
	if (/Windows/i.test(agent)) return 'computador Windows';
	if (/Macintosh/i.test(agent)) return 'Mac';
	return 'navegador';
}

export const session = new Session();
