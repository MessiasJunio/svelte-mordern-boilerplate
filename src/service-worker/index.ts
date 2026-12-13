import { initializeApp } from 'firebase/app';
import { getMessaging, onBackgroundMessage } from 'firebase/messaging/sw';
import { self } from '$app/service-worker';
import { firebaseConfig } from '#lib/firebase/config.ts';

// Push notifications only. It caches nothing: Firestore has its own offline cache.

self.addEventListener('notificationclick', (event) => {
	event.notification.close();
	const { link = '/' } = (event.notification.data ?? {}) as { link?: string };
	event.waitUntil(open(new URL(link, self.location.origin).href));
});

/** Reuses an open MEPRO APP window when there is one. */
async function open(url: string) {
	const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
	const client = windows.find((item) => item.url.startsWith(self.location.origin));
	if (!client) return self.clients.openWindow(url);
	client.navigate(url).catch(() => {});
	return client.focus();
}

// The messages carry only data, so MEPRO APP builds the notification itself.
onBackgroundMessage(getMessaging(initializeApp(firebaseConfig)), ({ data = {} }) => {
	const options: NotificationOptions & { renotify: boolean; vibrate: number[] } = {
		body: data.corpo ?? '',
		icon: '/icon-192.png',
		badge: '/icon-192.png',
		tag: data.tag || 'MEPRO APP',
		renotify: true,
		vibrate: [200, 100, 200],
		data: { link: data.link || '/' }
	};
	void self.registration.showNotification(data.titulo || 'MEPRO APP', options);
});
