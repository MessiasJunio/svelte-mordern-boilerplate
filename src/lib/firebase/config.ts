import type { FirebaseOptions } from 'firebase/app';
import { environmentFor, type Environment } from './environment.ts';

// Firebase web configs are public identifiers, not secrets: access is controlled by firestore.rules.
const configs: Record<Environment, FirebaseOptions> = {
	production: {
		apiKey: 'AIzaSyBYXjLYcS51IvRhfqK2GCxp_AgaUACOHEk',
		authDomain: 'climapro-22c84.firebaseapp.com',
		projectId: 'climapro-22c84',
		storageBucket: 'climapro-22c84.firebasestorage.app',
		messagingSenderId: '724013800146',
		appId: '1:724013800146:web:3ebe23f2c83d4e56286b0b'
	},
	staging: {
		apiKey: 'AIzaSyA1pnPfueEnDtBPvJ7Hcg5bdSx10y9NlRk',
		authDomain: 'mepro-staging.firebaseapp.com',
		projectId: 'mepro-staging',
		storageBucket: 'mepro-staging.firebasestorage.app',
		messagingSenderId: '839877942193',
		appId: '1:839877942193:web:af1f95ef4d3fe5bf797b90'
	}
};

// Browser and service worker only: the server has no `location`.
export const environment = environmentFor(location.hostname, import.meta.env.DEV);

export const firebaseConfig = configs[environment];
