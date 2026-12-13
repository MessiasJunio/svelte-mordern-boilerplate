<script lang="ts">
	import './aluno.css';
	import { onMount } from 'svelte';

	// The script works on the markup below, so it loads once that is on the page.
	onMount(() => void import('#lib/mepro/aluno.js'));
</script>

<svelte:head>
	<title>Meu Treino</title>
	<meta name="theme-color" content="#0e1120" />
	<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
	<meta name="apple-mobile-web-app-title" content="Meu Treino" />
	<link rel="manifest" href="/manifest-aluno.webmanifest" />
</svelte:head>

<div id="app">
	<div class="empty" style="padding-top:40vh"><div class="spin"></div></div>
</div>
<div class="ov" id="timer">
	<h3>Descanso</h3>
	<div class="ring">
		<svg width="230" height="230">
			<circle cx="115" cy="115" r="104" stroke="#232a52" stroke-width="12" fill="none" />
			<circle
				id="trc"
				cx="115"
				cy="115"
				r="104"
				stroke="#3D5AFE"
				stroke-width="12"
				fill="none"
				stroke-linecap="round"
				stroke-dasharray="653.5"
				stroke-dashoffset="0"
			/>
		</svg>
		<div class="tm" id="ttm">0:00</div>
	</div>
	<div class="row">
		<button class="btn sec" data-tm="-15">−15s</button><button class="btn sec" data-tm="15">
			+15s
		</button>
	</div>
	<div class="row" style="margin-top:10px">
		<button class="btn" data-tm="0">Pular descanso</button>
	</div>
	<div class="nx" id="tnx"></div>
</div>
<div class="ov modal" id="modal"></div>
<div class="toast" id="toast"></div>
