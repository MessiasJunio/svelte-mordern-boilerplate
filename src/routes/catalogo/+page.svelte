<script lang="ts">
	import './catalogo.css';
	import { onMount } from 'svelte';
	import { page } from '$app/state';

	// The script works on the markup below, so it loads once that is on the page.
	onMount(() => void import('#lib/mepro/catalogo.js'));
</script>

<svelte:head>
	<title>Catálogo de produtos</title>
	<meta name="theme-color" content="#0b6e8a" />
	<meta
		name="description"
		content="Confira os produtos e preços e faça seu pedido pelo WhatsApp."
	/>
	<meta property="og:title" content="Catálogo de produtos" />
	<meta
		property="og:description"
		content="Confira os produtos e preços e faça seu pedido pelo WhatsApp."
	/>
	<meta property="og:image" content="{page.url.origin}/icon-512.png" />
</svelte:head>

<header class="hero">
	<div class="wrap">
		<div class="hrow">
			<div class="logo" id="logo"></div>
			<div class="hn">
				<div class="kick">Catálogo online</div>
				<h1 id="nome">Carregando…</h1>
				<div class="sub" id="sub"></div>
			</div>
		</div>
		<div class="hinfo" id="hinfo"></div>
		<div class="hmsg" id="hmsg"></div>
		<div class="hact">
			<a
				class="hwa"
				id="hwa"
				aria-label="WhatsApp"
				style="display:none"
				target="_blank"
				rel="noopener"
			></a><button class="hsh" id="hsh" style="display:none"> 🔗 Compartilhar </button>
		</div>
	</div>
</header>
<div class="bar" id="bar">
	<div class="wrap">
		<div class="sbox">
			<svg
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="2"
				stroke-linecap="round"
			>
				<circle cx="11" cy="11" r="7" />
				<path d="m20 20-3.5-3.5" />
			</svg>
			<input id="q" type="search" placeholder="O que você procura?" autocomplete="off" />
			<select id="ord" aria-label="Ordenar">
				<option value="az">A–Z</option>
				<option value="menor">Menor preço</option>
				<option value="maior">Maior preço</option>
			</select>
		</div>
		<div class="cats" id="cats"></div>
	</div>
</div>
<main class="wrap">
	<div class="info" id="info"></div>
	<div class="grid" id="grid"></div>
</main>
<footer id="ft"></footer>
<div class="cartbar" id="cartbar">
	<button>
		<span class="ct" id="cbN">0</span><span class="cl">Ver meu pedido</span><span
			class="cv"
			id="cbV"
		></span>
	</button>
</div>
<div class="ov" id="ov"></div>
<div class="sheet" id="sheet" role="dialog" aria-modal="true"></div>
<div class="toast" id="toast"></div>
