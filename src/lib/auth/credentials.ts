export type Credentials = {
	username: string;
	password: string;
	/** Stay logged in after the browser is closed. */
	keep: boolean;
	/** Honeypot: people never see this field, so only a bot fills it. */
	website: string;
};
