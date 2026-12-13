const DOMAIN = '@climapro.app';

/** Firebase Auth needs an e-mail, so each username is the local part of one. */
export const loginEmail = (username: string) => username.trim().toLowerCase() + DOMAIN;

export const MAIN_MASTER_EMAIL = loginEmail('EzioAdm');

export const isValidUsername = (username: string) => /^[A-Za-z0-9._-]{3,30}$/.test(username);

/** The fields of a `usuarios/{uid}` document that decide who may enter. */
export type UserDocument = {
	nome: string;
	usuario: string;
	/** Empty for a master, who has access to every company. */
	empresaId?: string;
	perfil?: 'master' | 'proprietario' | 'funcionario';
	perms?: Record<string, boolean>;
	ativo?: boolean;
};
