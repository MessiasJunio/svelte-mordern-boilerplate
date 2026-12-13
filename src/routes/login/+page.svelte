<script lang="ts">
	import '../layout.css';
	import { onAuthStateChanged } from 'firebase/auth';
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { EXIT_MESSAGE, login } from '#lib/auth/login.ts';
	import Loading from '#lib/components/Loading.svelte';
	import LoginForm from '#lib/components/LoginForm.svelte';
	import StagingBanner from '#lib/components/StagingBanner.svelte';
	import { auth } from '#lib/firebase/app.ts';
	import { environment } from '#lib/firebase/config.ts';
	import { takeStorage } from '#lib/storage.ts';

	const message = takeStorage(EXIT_MESSAGE, 'session');
	let status = $state<'connecting' | 'signed-out' | 'signed-in'>('connecting');

	onMount(() =>
		onAuthStateChanged(auth, (user) => {
			if (!user) {
				status = 'signed-out';
				return;
			}
			if (status === 'signed-out') status = 'signed-in';
			location.replace(resolve('/'));
		})
	);
</script>

<svelte:head>
	<title>MEPRO APP</title>
	<meta name="theme-color" content="#3D5AFE" />
	<link rel="manifest" href="/manifest.webmanifest" />
</svelte:head>

{#if status === 'connecting'}
	<Loading label="Conectando…" />
{:else}
	<LoginForm onlogin={login} {message} busy={status === 'signed-in'} />
{/if}

{#if environment === 'staging'}
	<StagingBanner />
{/if}
