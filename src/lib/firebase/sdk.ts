import { initializeApp } from 'firebase/app';
import {
	browserLocalPersistence,
	createUserWithEmailAndPassword,
	EmailAuthProvider,
	getAuth,
	initializeAuth,
	inMemoryPersistence,
	onAuthStateChanged,
	reauthenticateWithCredential,
	signInWithEmailAndPassword,
	signOut,
	updatePassword
} from 'firebase/auth';
import {
	arrayUnion,
	collection,
	deleteDoc,
	doc,
	documentId,
	getDoc,
	getDocs,
	getFirestore,
	increment,
	initializeFirestore,
	limit,
	onSnapshot,
	orderBy,
	persistentLocalCache,
	query,
	runTransaction,
	setDoc,
	updateDoc,
	where,
	writeBatch
} from 'firebase/firestore';

/**
 * The Firebase functions that the MEPRO scripts call as `FBM.name`. It is a plain object because
 * `42-uso-firebase.js` replaces some of them to count reads and writes.
 */
export const sdk = {
	arrayUnion,
	browserLocalPersistence,
	collection,
	createUserWithEmailAndPassword,
	deleteDoc,
	doc,
	documentId,
	EmailAuthProvider,
	getAuth,
	getDoc,
	getDocs,
	getFirestore,
	increment,
	initializeApp,
	initializeAuth,
	initializeFirestore,
	inMemoryPersistence,
	limit,
	onAuthStateChanged,
	onSnapshot,
	orderBy,
	persistentLocalCache,
	query,
	reauthenticateWithCredential,
	runTransaction,
	setDoc,
	signInWithEmailAndPassword,
	signOut,
	updateDoc,
	updatePassword,
	where,
	writeBatch
};
