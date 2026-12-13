/** The same text for every cause, so the form never reveals which usernames exist. */
export const INVALID_CREDENTIALS = 'Usuário ou senha incorretos.';

const credentialCodes = new Set([
	'auth/invalid-credential',
	'auth/invalid-login-credentials',
	'auth/user-not-found',
	'auth/wrong-password',
	'auth/invalid-email',
	'auth/user-disabled'
]);

export function errorCode(error: unknown) {
	return error instanceof Error && 'code' in error ? String(error.code) : '';
}

export function isCredentialError(error: unknown) {
	return credentialCodes.has(errorCode(error));
}

export function errorMessage(error: unknown) {
	if (isCredentialError(error)) return INVALID_CREDENTIALS;
	switch (errorCode(error)) {
		case 'auth/network-request-failed':
		case 'unavailable':
			return 'Sem conexão com a internet. Tente novamente.';
		case 'auth/too-many-requests':
			return 'Muitas tentativas. Aguarde 5 min para tentar de novo.';
		case 'permission-denied':
			return 'Sem permissão para esta operação.';
		default:
			return `Erro: ${error instanceof Error ? error.message : 'desconhecido'}`;
	}
}
