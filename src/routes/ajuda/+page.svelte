<script lang="ts">
	import './ajuda.css';
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';

	// The script works on the markup below, so it loads once that is on the page.
	onMount(() => void import('#lib/mepro/ajuda.js'));
</script>

<svelte:head>
	<title>Central de ajuda · MEPRO APP</title>
	<meta
		name="description"
		content="Documentação do MEPRO APP, o app de gestão para vários ramos: serviços, barbearias, academias, oficinas, transporte, vendas com catálogo online, escolas, robô do WhatsApp e notificações."
	/>
	<meta name="theme-color" content="#3d5afe" />
	<!-- Before the first paint, so a saved theme does not flash. -->
	<script>
		try {
			const tema = localStorage.getItem('ajudaTema');
			if (tema) document.documentElement.dataset.tema = tema;
		} catch {
			// Storage is blocked: follow the system theme.
		}
	</script>
</svelte:head>

<div id="prog"></div>
<header class="top">
	<div class="topin">
		<button class="ibtn menu-btn" id="menuBtn" aria-label="Abrir índice">☰</button>
		<a class="marca" href="#inicio">
			<img src="/icon-192.png" alt="" /><span>MEPRO APP</span> <small>Central de ajuda</small>
		</a>
		<button class="kbtn" data-pal>
			<svg
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="2.4"
				stroke-linecap="round"
			>
				<circle cx="11" cy="11" r="7" />
				<path d="m20 20-3.5-3.5" />
			</svg><span>Buscar na ajuda…</span><kbd>Ctrl K</kbd>
		</button>
		<button class="ibtn" id="tema" aria-label="Alternar tema claro/escuro">🌓</button>
		<a class="btnapp" href={resolve('/')}>Abrir o MEPRO APP</a>
	</div>
</header>

<div class="hero" id="inicio">
	<div class="heroin">
		<a class="pill" href="#catalogo"><b>NOVO</b> Catálogo online com pedido pelo WhatsApp →</a>
		<h1>Um app. <em>Vários negócios.</em></h1>
		<p class="lead">
			O MEPRO APP se adapta ao seu ramo: barbearia, academia, oficina, transporte, loja, escola e
			muito mais. Escolha o seu negócio abaixo e veja só o que importa para você.
		</p>
		<button class="hsearch" data-pal>
			<svg
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="2.4"
				stroke-linecap="round"
			>
				<circle cx="11" cy="11" r="7" />
				<path d="m20 20-3.5-3.5" />
			</svg><span>Como posso ajudar? Ex.: mensalidade, recibo, frete…</span>
		</button>
		<div class="stats">
			<span><b>3</b> setores</span><span><b>14</b> ramos de atividade</span><span>
				<b>Web, PWA e Android</b>
			</span><span><b>Várias empresas</b> numa conta</span>
		</div>
	</div>
</div>

<div class="lanc">
	<div class="lgrid" id="apps">
		<div class="lh">
			<b>Escolha seu negócio</b><span>Toque para ver só o que é do seu ramo</span>
		</div>
		<button class="app" data-f="serv" data-go="servicos" style="--c:#3d5afe">
			<i>🛠️</i>Serviços
		</button>
		<button class="app" data-f="barb" data-go="barbearia" style="--c:#f97316">
			<i>💈</i>Barbearia e salão
		</button>
		<button class="app" data-f="acad" data-go="academia" style="--c:#ef4444">
			<i>🏋️</i>Academia
		</button>
		<button class="app" data-f="ofic" data-go="oficina" style="--c:#475569">
			<i>🚗</i>Oficina e retífica
		</button>
		<button class="app" data-f="serv" data-go="clientes" style="--c:#0ea5e9">
			<i>❄️</i>Técnicos e refrigeração
		</button>
		<button class="app" data-f="transp" data-go="transporte" style="--c:#0891b2">
			<i>🚚</i>Transporte
		</button>
		<button class="app" data-f="transp" data-go="transporte" style="--c:#ca8a04">
			<i>🌾</i>Grãos
		</button>
		<button class="app" data-f="vend" data-go="vendas" style="--c:#16a34a"><i>🛒</i>Vendas</button>
		<button class="app" data-f="vend" data-go="catalogo" style="--c:#db2777">
			<i>🛍️</i>Catálogo online
		</button>
		<button class="app" data-f="esc" data-go="escolar" style="--c:#7c3aed"><i>🎓</i>Escolar</button>
		<button class="app" data-go="robo" style="--c:#22c55e"><i>🤖</i>Robô WhatsApp</button>
		<button class="app" data-go="notificacoes" style="--c:#f59e0b"><i>🔔</i>Notificações</button>
		<button class="app" data-go="area-aluno" style="--c:#e11d48"><i>📱</i>Área do Aluno</button>
		<button class="app" data-go="suporte" style="--c:#6366f1"><i>🎧</i>Suporte</button>
	</div>
</div>
<div class="novs" id="novs"></div>

<div class="wrap">
	<nav class="toc" id="toc" aria-label="Índice"></nav>
	<div id="ov"></div>
	<main id="conteudo">
		<div class="filtro">
			<div class="fl" id="fl"></div>
			<div class="finfo" id="finfo"></div>
		</div>

		<section id="visao">
			<h2><span class="ic">✨</span>Visão geral</h2>
			<p class="sub">
				O MEPRO APP é um sistema de gestão simples, feito para o celular e para o computador.
			</p>
			<p>
				Cada empresa escolhe um <b>setor de atuação</b>, e o MEPRO APP mostra somente as telas que
				fazem sentido para ela. Uma mesma conta pode administrar <b>várias empresas</b>, cada uma
				com seus próprios dados, que nunca se misturam.
			</p>
			<div class="grid">
				<div class="feat">
					<b>☁️ Tudo na nuvem</b>
					<p>
						Os dados ficam salvos com segurança e sincronizam na hora entre celular, computador e
						todos os usuários da empresa.
					</p>
				</div>
				<div class="feat">
					<b>🏢 Várias empresas</b>
					<p>
						Troque de empresa com um toque. Clientes, agenda, motivos e funcionários de uma empresa
						nunca aparecem em outra.
					</p>
				</div>
				<div class="feat">
					<b>📄 PDF e Excel</b>
					<p>
						Orçamentos, ordens de serviço, recibos, boletins, provas e relatórios saem em PDF;
						relatórios também em planilha Excel.
					</p>
				</div>
				<div class="feat">
					<b>💬 WhatsApp</b>
					<p>
						Envie orçamentos e comprovantes pelo WhatsApp e deixe o robô agendar os horários para
						você.
					</p>
				</div>
			</div>
		</section>

		<section id="acesso">
			<h2><span class="ic">📱</span>Onde usar e como entrar</h2>
			<table>
				<tbody>
					<tr>
						<th>Como usar</th>
						<th>Para quem</th>
					</tr>
					<tr>
						<td><b>Navegador</b> — <a href={resolve('/')}>meproapp.web.app</a></td>
						<td>Computador ou qualquer celular. Funciona no Chrome, Edge, Safari e Firefox.</td>
					</tr>
					<tr>
						<td><b>App instalado pelo Chrome</b></td>
						<td>
							No celular, abra o site no Chrome e toque em <b>⋮ → Instalar app</b>. Ganha ícone na
							tela inicial e recebe <a href="#notificacoes">notificações push</a> mesmo fechado.
						</td>
					</tr>
					<tr>
						<td><b>App Android (APK)</b></td>
						<td>Instalação direta no Android, com lembretes no próprio aparelho.</td>
					</tr>
				</tbody>
			</table>
			<h3>Entrar</h3>
			<ol class="passos">
				<li>
					Abra o MEPRO APP e informe o <b>usuário</b> e a <b>senha</b> recebidos do administrador.
				</li>
				<li>
					Se você tem acesso a mais de uma empresa, escolha com qual quer trabalhar. Dá para trocar
					depois pelo nome da empresa no topo.
				</li>
				<li>
					Em <b>Configurações</b> você pode trocar sua <b>foto</b> e <b>alterar sua senha</b>.
				</li>
			</ol>
			<div class="telas">
				<figure class="tela">
					<img
						src="/ajuda/01-login.webp"
						data-n="01-login"
						loading="lazy"
						width="585"
						height="1200"
						alt="Tela do MEPRO APP: Tela de entrada"
					/>
					<figcaption>
						<b>Tela de entrada</b> — marque “Manter conectado” para não precisar digitar a senha toda
						vez neste aparelho.
					</figcaption>
				</figure>
			</div>
		</section>

		<section id="empresa">
			<h2><span class="ic">🏢</span>Cadastrar a empresa</h2>
			<p class="sub">Configurações → Empresas → Nova empresa (ou Editar dados da empresa).</p>
			<ol class="passos">
				<li>
					<b>Nome, proprietário e documento</b>: CNPJ ou CPF, com conferência automática dos
					dígitos.
				</li>
				<li><b>Setor de atuação</b>: Serviços, Vendas ou Escolar.</li>
				<li>
					<b>Ramo (subgrupo)</b> para Serviços: 💈 Barbearia, 💇 Salão/Estética, ❄️ Refrigeração, 🚗 Oficina,
					⚡ Elétrica, 🚰 Hidráulica, 💻 Informática, 📡 Internet/Telecom, 🧽 Limpeza, 🐾 Pet shop, 🩺
					Saúde/Clínica, 🏋️ Academia ou 🧩 Outro. O ramo adapta as telas (por exemplo, barbearia e academia
					não usam equipamentos).
				</li>
				<li><b>Endereço</b>: digite o CEP e o MEPRO APP completa rua, bairro e cidade.</li>
				<li><b>Logo</b>: aparece ao lado do nome da empresa no topo do app e nos PDFs.</li>
				<li><b>Funcionalidades habilitadas</b>: marque o que a empresa vai usar (veja abaixo).</li>
			</ol>
		</section>

		<section id="funcionalidades">
			<h2><span class="ic">🧩</span>Funcionalidades habilitadas</h2>
			<p>
				Cada empresa liga só o que usa. O que estiver desmarcado <b>
					some do menu e da tela inicial
				</b>
				para todos os usuários — e os dados já cadastrados <b>não são apagados</b>.
			</p>
			<table>
				<tbody>
					<tr>
						<th>Setor</th>
						<th>Funcionalidades que podem ser ligadas ou desligadas</th>
					</tr>
					<tr>
						<td>🛠️ Serviços</td>
						<td>
							Clientes · Funcionários · Orçamentos · Serviços · Agenda · Aceite de agendamentos ·
							Motivos de atendimento · Manutenções · Produtos · Serviços do catálogo · Mensalidades
							e planos · Treinos personalizados · Robô do WhatsApp · Relatórios e financeiro
						</td>
					</tr>
					<tr>
						<td>🛒 Vendas</td>
						<td>
							Clientes · Produtos e estoque · Vendas · A receber (promissórias) · Relatórios de
							vendas
						</td>
					</tr>
					<tr>
						<td>🎓 Escolar</td>
						<td>
							Alunos e notas · Lista de presença · Banco de questões · Provas e gabaritos · Matérias
						</td>
					</tr>
				</tbody>
			</table>
		</section>

		<section id="usuarios">
			<h2><span class="ic">👥</span>Usuários e permissões</h2>
			<p class="sub">Configurações → Usuários da empresa.</p>
			<table>
				<tbody>
					<tr>
						<th>Perfil</th>
						<th>O que pode fazer</th>
					</tr>
					<tr>
						<td><span class="tag">Master</span></td>
						<td>
							Administrador geral: todas as empresas, licenças, painel administrativo, usuários e
							Central de suporte. Um master pode criar <b>outros masters</b> (aparecem no grupo “Administradores
							master”, no topo da lista de usuários).
						</td>
					</tr>
					<tr>
						<td><span class="tag">Proprietário</span></td>
						<td>
							Gerencia a própria empresa: dados, usuários, notificações, robô e funcionalidades.
						</td>
					</tr>
					<tr>
						<td><span class="tag">Funcionário</span></td>
						<td>Usa o dia a dia, conforme as permissões marcadas para ele.</td>
					</tr>
				</tbody>
			</table>
			<h3>Permissões do funcionário</h3>
			<div class="grid">
				<div class="feat">
					<b>Clientes</b>
					<p>Cadastrar e editar clientes e equipamentos.</p>
				</div>
				<div class="feat">
					<b>Orçamentos</b>
					<p>Criar e editar orçamentos.</p>
				</div>
				<div class="feat">
					<b>Agenda</b>
					<p>Criar e editar agendamentos.</p>
				</div>
				<div class="feat">
					<b>Serviços</b>
					<p>Registrar serviços e ajustar manutenções.</p>
				</div>
				<div class="feat">
					<b>Produtos</b>
					<p>Cadastrar e editar produtos.</p>
				</div>
				<div class="feat">
					<b>Financeiro</b>
					<p>Ver faturamento, totais e marcar como pago.</p>
				</div>
				<div class="feat">
					<b>Excluir</b>
					<p>Excluir registros (deixe desligado para a maioria da equipe).</p>
				</div>
			</div>
			<h3>Desativar usuário ou empresa <span class="novo">NOVO</span></h3>
			<ul>
				<li>
					<b>Usuário:</b> no cadastro do usuário, use <b>Desativar</b> (ou desmarque “Ativo”). Ele
					sai do MEPRO APP na hora e não consegue mais entrar. Para liberar de novo, toque em
					<b>Reativar</b>.
				</li>
				<li>
					<b>Empresa:</b> só o master, em Empresas → editar → bloco <b>Situação da empresa</b>. Com
					a empresa desativada, proprietário, funcionários e alunos veem a mensagem “Empresa
					desabilitada pelo administrador do sistema”. Os dados continuam guardados e voltam ao
					reativar. Isso independe da licença.
				</li>
			</ul>
		</section>

		<section id="servicos">
			<h2><span class="ic">🛠️</span>Setor de Serviços</h2>
			<p class="sub">
				Para quem atende clientes com hora marcada, executa serviços e acompanha manutenções.
			</p>
			<div class="tags">
				<span class="tag">Barbearia</span><span class="tag">Salão</span><span class="tag">
					Refrigeração
				</span><span class="tag">Oficina</span><span class="tag">Elétrica</span><span class="tag">
					Hidráulica
				</span><span class="tag">Informática</span><span class="tag">Telecom</span><span
					class="tag"
				>
					Limpeza
				</span><span class="tag">Pet shop</span><span class="tag">Saúde</span><span class="tag">
					Academia
				</span><span class="tag">Transporte de combustível</span><span class="tag">
					Transporte de grãos
				</span><span class="tag">Outro</span>
			</div>
			<p>
				O caminho típico é: <b>
					cliente → agendamento → orçamento (opcional) → serviço → manutenção futura
				</b>, com relatórios mostrando quanto entrou e quanto saiu. O botão <b>+</b> no canto da tela
				cria o item da tela em que você está.
			</p>
		</section>

		<section id="inicio-serv">
			<h2><span class="ic">🏠</span>Tela inicial</h2>
			<p>
				Resumo do dia: atendimentos de hoje e atrasados, agendamentos aguardando aceite, serviços em
				andamento, manutenções que vencem e atalhos para criar <b>
					cliente, orçamento, agendamento e serviço
				</b>. Há também o botão para os <a href="#motivos">motivos de atendimento</a>.
			</p>
			<p>
				Em <b>academias</b>, a tela inicial mostra o que importa para o negócio: alunos ativos,
				mensalidades a receber, inadimplentes e caixa do mês (veja
				<a href="#academia">Academias</a>).
			</p>
			<div class="telas">
				<figure class="tela">
					<img
						src="/ajuda/02-inicio.webp"
						data-n="02-inicio"
						loading="lazy"
						width="585"
						height="1200"
						alt="Tela do MEPRO APP: Tela inicial"
					/>
					<figcaption>
						<b>Tela inicial</b> — atalhos no topo, indicadores do mês e os atendimentos de hoje, com aviso
						de atraso.
					</figcaption>
				</figure>
			</div>
		</section>

		<section id="clientes">
			<h2><span class="ic">👤</span>Clientes e equipamentos</h2>
			<div class="grid">
				<div class="feat">
					<b>Cliente ou funcionário</b>
					<p>No cadastro você escolhe o tipo. Funcionários aparecem como executores na agenda.</p>
				</div>
				<div class="feat">
					<b>Documento validado</b>
					<p>CPF/CNPJ conferidos e aviso de cliente duplicado ao cadastrar.</p>
				</div>
				<div class="feat">
					<b>Endereço pelo CEP</b>
					<p>Preenchimento automático do endereço.</p>
				</div>
				<div class="feat">
					<b>WhatsApp com um toque</b>
					<p>Abra a conversa com o cliente direto da ficha.</p>
				</div>
				<div class="feat">
					<b>Equipamentos</b>
					<p>
						Cadastre os equipamentos de cada cliente (ar-condicionado, veículo, computador…) para
						ligar serviços e manutenções a eles.
					</p>
				</div>
				<div class="feat">
					<b>Histórico</b>
					<p>Na ficha do cliente você vê agendamentos, orçamentos e serviços dele.</p>
				</div>
			</div>
			<div class="dica">
				<b>💈 Barbearias e 🏋️ academias</b>Nesses ramos o cadastro esconde os equipamentos, que não
				fazem sentido para o negócio. Em academias o cliente é chamado de <b>aluno</b>.
			</div>
			<div class="telas">
				<figure class="tela">
					<img
						src="/ajuda/03-clientes.webp"
						data-n="03-clientes"
						loading="lazy"
						width="585"
						height="1200"
						alt="Tela do MEPRO APP: Lista de clientes"
					/>
					<figcaption>
						<b>Lista de clientes</b> — busca, filtros e a situação da próxima manutenção de cada um.
					</figcaption>
				</figure>
				<figure class="tela">
					<img
						src="/ajuda/04-ficha-cliente.webp"
						data-n="04-ficha-cliente"
						loading="lazy"
						width="585"
						height="1200"
						alt="Tela do MEPRO APP: Ficha do cliente"
					/>
					<figcaption>
						<b>Ficha do cliente</b> — ligar, WhatsApp, agendar, orçamento e novo serviço em um toque;
						equipamentos e histórico logo abaixo.
					</figcaption>
				</figure>
			</div>
		</section>

		<section id="funcionarios">
			<h2><span class="ic">👷</span>Funcionários</h2>
			<p>
				Cadastre os profissionais como <b>funcionário</b> no cadastro de clientes. Eles aparecem no
				campo
				<b>Executor</b> da agenda, como <b>personal</b> nos treinos e como opção de profissional no
				<a href="#robo">robô do WhatsApp</a>.
			</p>
		</section>

		<section id="agenda">
			<h2><span class="ic">📅</span>Agenda</h2>
			<ol class="passos">
				<li>
					Toque em <b>+</b> na Agenda e escolha cliente, data, hora, duração e <b>executor</b>.
				</li>
				<li>Escolha o <b>motivo do atendimento</b> digitando parte do nome (ex.: “corte”).</li>
				<li>
					Se o executor já tiver outro atendimento no mesmo horário, o MEPRO APP avisa o <b>
						conflito
					</b>.
				</li>
			</ol>
			<div class="grid">
				<div class="feat">
					<b>✅ Aceite de agendamentos</b>
					<p>
						Com o aceite ligado, novos agendamentos ficam <b>pendentes</b> até alguém tocar em
						<b>Aceitar agendamento</b>.
					</p>
				</div>
				<div class="feat">
					<b>⏱️ Atendimento ao vivo</b>
					<p>Cronômetro do atendimento e aviso de agendamento <b>atrasado</b>.</p>
				</div>
				<div class="feat">
					<b>🔧 Concluir e registrar serviço</b>
					<p>
						Abre um novo serviço já preenchido com os dados do agendamento, com situação <b>
							Pendente
						</b>.
					</p>
				</div>
				<div class="feat">
					<b>❌ Cancelar e reabrir</b>
					<p>Cancele quando o cliente desistir; reabra se ele voltar atrás.</p>
				</div>
				<div class="feat">
					<b>🤖 Vindos do WhatsApp</b>
					<p>
						Agendamentos feitos pelo robô ficam identificados, com a <b>justificativa</b> quando o cliente
						cancela.
					</p>
				</div>
				<div class="feat">
					<b>📲 Cliente avisado na hora</b>
					<p>
						Ao aceitar ou cancelar um agendamento do robô, o cliente recebe a mensagem no WhatsApp
						em segundos.
					</p>
				</div>
			</div>
			<div class="telas">
				<figure class="tela">
					<img
						src="/ajuda/05-agenda.webp"
						data-n="05-agenda"
						loading="lazy"
						width="585"
						height="1200"
						alt="Tela do MEPRO APP: Agenda"
					/>
					<figcaption>
						<b>Agenda</b> — atendimentos por dia, com filtros e destaque para os atrasados.
					</figcaption>
				</figure>
				<figure class="tela">
					<img
						src="/ajuda/06-novo-agendamento.webp"
						data-n="06-novo-agendamento"
						loading="lazy"
						width="585"
						height="1200"
						alt="Tela do MEPRO APP: Novo agendamento"
					/>
					<figcaption>
						<b>Novo agendamento</b> — cliente, data, hora, duração, executor e motivo. O MEPRO APP já
						avisa se o horário está livre.
					</figcaption>
				</figure>
			</div>
		</section>

		<section id="motivos">
			<h2><span class="ic">📋</span>Motivos de atendimento</h2>
			<p>
				Lista de serviços que a empresa oferece (ex.: Corte de cabelo, Barba, Instalação de ar).
				Cada motivo pode ter <b>duração</b> e <b>valor</b>, usados na agenda, nos serviços e pelo
				robô do WhatsApp.
			</p>
			<ul>
				<li>Busca rápida digitando o nome, na agenda e no serviço.</li>
				<li>Listas prontas por ramo para importar (ex.: barbearia) — e você ajusta como quiser.</li>
				<li>Cada empresa tem os <b>seus</b> motivos; eles não aparecem em outras empresas.</li>
			</ul>
		</section>

		<section id="orcamentos">
			<h2><span class="ic">📄</span>Orçamentos</h2>
			<ol class="passos">
				<li>Escolha o cliente e os equipamentos (quando houver).</li>
				<li>
					Adicione os itens: digite na busca de <b>📦 Produtos</b> ou de <b>🛠️ Serviços</b> e toque
					no item cadastrado. Preço, unidade e estoque vêm do cadastro; quantidade e valor podem ser
					ajustados. Para algo fora do catálogo, use <b>＋ Item avulso</b>.
				</li>
				<li>Envie ao cliente em <b>PDF</b> ou pelo <b>WhatsApp</b>.</li>
				<li>
					Marque como <span class="tag">Aprovado</span> ou <span class="tag l">Recusado</span>.
					Aprovado, gere o
					<b>serviço</b> com um toque; ao concluir o serviço o orçamento vira
					<span class="tag v">Executado</span>.
				</li>
			</ol>
			<p>Também dá para <b>duplicar</b> um orçamento para reaproveitar os itens.</p>
			<div class="telas">
				<figure class="tela">
					<img
						src="/ajuda/07-orcamentos.webp"
						data-n="07-orcamentos"
						loading="lazy"
						width="585"
						height="1200"
						alt="Tela do MEPRO APP: Lista de orçamentos"
					/>
					<figcaption>
						<b>Lista de orçamentos</b> — filtros por situação: pendentes, aprovados e executados.
					</figcaption>
				</figure>
				<figure class="tela">
					<img
						src="/ajuda/08-orcamento-novo.webp"
						data-n="08-orcamento-novo"
						loading="lazy"
						width="585"
						height="1200"
						alt="Tela do MEPRO APP: Montando o orçamento"
					/>
					<figcaption>
						<b>Montando o orçamento</b> — produtos e serviços separados, com subtotal de cada grupo e
						aviso de estoque.
					</figcaption>
				</figure>
				<figure class="tela">
					<img
						src="/ajuda/09-orcamento-ver.webp"
						data-n="09-orcamento-ver"
						loading="lazy"
						width="585"
						height="1200"
						alt="Tela do MEPRO APP: Orçamento pronto"
					/>
					<figcaption>
						<b>Orçamento pronto</b> — aprove ou recuse, envie pelo WhatsApp ou exporte o PDF com assinaturas.
					</figcaption>
				</figure>
			</div>
		</section>

		<section id="os">
			<h2><span class="ic">🔧</span>Serviços (ordens de serviço)</h2>
			<p>Cada serviço tem número próprio e uma <b>situação</b>:</p>
			<table>
				<tbody>
					<tr>
						<th>Situação</th>
						<th>Quando usar</th>
					</tr>
					<tr>
						<td><span class="tag l">Pendente</span></td>
						<td>
							Serviço registrado, aguardando início. É a situação padrão de todo serviço novo.
						</td>
					</tr>
					<tr>
						<td><span class="tag">Em andamento</span></td>
						<td>
							Atendimento iniciado: o MEPRO APP marca a hora de início e calcula o tempo de
							execução.
						</td>
					</tr>
					<tr>
						<td><span class="tag v">Concluída</span></td>
						<td>Serviço finalizado, com data, pagamento e próxima manutenção.</td>
					</tr>
				</tbody>
			</table>
			<div class="grid">
				<div class="feat">
					<b>💲 Valor e desconto</b>
					<p>Serviço novo não é salvo com valor zerado. Aplique desconto em R$ ou %.</p>
				</div>
				<div class="feat">
					<b>💳 Pagamento</b>
					<p>Dinheiro, Pix, débito, crédito à vista ou parcelado, com cálculo das parcelas.</p>
				</div>
				<div class="feat">
					<b>📸 Fotos de evidência</b>
					<p>Anexe fotos do antes e depois; elas ficam guardadas no serviço.</p>
				</div>
				<div class="feat">
					<b>🔔 Próxima manutenção</b>
					<p>Informe o intervalo e o MEPRO APP cria o lembrete automaticamente.</p>
				</div>
				<div class="feat">
					<b>📄 PDF da OS</b>
					<p>Ordem de serviço em PDF com logo, itens, valores, relatório técnico e assinatura.</p>
				</div>
				<div class="feat">
					<b>🔗 Ligado à agenda</b>
					<p>Serviço criado do agendamento fica vinculado a ele; concluir um conclui o outro.</p>
				</div>
				<div class="feat">
					<b>📦 Produtos e serviços</b>
					<p>
						Escolha itens do catálogo direto no serviço, como no orçamento. <a
							href="#itens-servico"
						>
							Veja como
						</a>.
					</p>
				</div>
			</div>
			<h3 id="itens-servico">📦 Produtos e serviços no serviço</h3>
			<p>
				Agora o serviço tem a mesma busca do orçamento. Assim você registra exatamente as peças
				usadas e os serviços feitos, mesmo quando o serviço não veio de um orçamento.
			</p>
			<ol class="passos">
				<li>
					Abra um <b>novo serviço</b> (ou edite um existente) e role até <b>Produtos e serviços</b>.
				</li>
				<li>
					Em <b>📦 Produtos utilizados</b>, digite o nome ou o código da peça e toque nela. Tocar de
					novo no mesmo item soma <b>+1</b> na quantidade.
				</li>
				<li>
					Em <b>🛠️ Serviços</b>, busque o serviço cadastrado ou use <b>＋ Item avulso</b> para algo fora
					do catálogo.
				</li>
				<li>Ajuste quantidade e valor se precisar e informe um <b>desconto</b>, se houver.</li>
				<li>
					O campo <b>Valor</b> é preenchido sozinho com o total dos itens. Você ainda pode mudar o valor
					final antes de salvar.
				</li>
			</ol>
			<div class="dica">
				<b>💡 Bom saber</b>Se o produto controla estoque, o MEPRO APP mostra o estoque atual e avisa
				quando a quantidade usada é maior. Os itens aparecem na visualização do serviço, na mensagem
				de WhatsApp e no
				<b>PDF da OS</b>, separados em produtos e serviços. Serviços gerados de um orçamento já
				chegam com os itens dele, e agora também podem ser editados.
			</div>
			<div class="telas">
				<figure class="tela">
					<img
						src="/ajuda/10-servicos.webp"
						data-n="10-servicos"
						loading="lazy"
						width="585"
						height="1200"
						alt="Tela do MEPRO APP: Lista de serviços"
					/>
					<figcaption>
						<b>Lista de serviços</b> — agrupados por mês, com valor, situação do pagamento e próxima manutenção.
					</figcaption>
				</figure>
				<figure class="tela">
					<img
						src="/ajuda/11-servico-itens.webp"
						data-n="11-servico-itens"
						loading="lazy"
						width="585"
						height="1200"
						alt="Tela do MEPRO APP: Itens no serviço"
					/>
					<figcaption>
						<b>Itens no serviço</b> — busca de produtos e de serviços, subtotais, desconto e total que
						preenche o valor.
					</figcaption>
				</figure>
				<figure class="tela">
					<img
						src="/ajuda/12-servico-ver.webp"
						data-n="12-servico-ver"
						loading="lazy"
						width="585"
						height="1200"
						alt="Tela do MEPRO APP: Serviço registrado"
					/>
					<figcaption>
						<b>Serviço registrado</b> — itens separados por grupo, desconto, total e todos os dados do
						atendimento.
					</figcaption>
				</figure>
			</div>
			<h3 id="desconto-servico">💲 Desconto no serviço</h3>
			<p>
				Abaixo dos itens fica o quadro de valores: <b>Valor do serviço</b>, <b>Desconto</b> e
				<b>Total a cobrar</b>, que é calculado na hora.
			</p>
			<ul>
				<li>
					Digite o desconto <b>em reais</b> (ex.: <kbd>20</kbd>) ou <b>em porcentagem</b> (ex.:
					<kbd>10%</kbd>). O MEPRO APP mostra quanto o desconto representa.
				</li>
				<li>O desconto não pode ser maior que o valor do serviço.</li>
				<li>
					O <b>total com desconto</b> é o valor usado no pagamento, nas parcelas e nos relatórios financeiros.
				</li>
				<li>Na tela do serviço, no WhatsApp e no PDF aparecem o valor, o desconto e o total.</li>
			</ul>
			<h3 id="relatorio-tecnico">📝 Relatório técnico e garantia</h3>
			<p>
				O campo <b>Relatório técnico</b> é um texto livre para descrever tudo o que foi feito:
				diagnóstico, procedimentos, peças substituídas, testes e recomendações ao cliente. Ele
				aparece em destaque na tela do serviço, na mensagem do WhatsApp e no <b>PDF do serviço</b>.
			</p>
			<p>
				Em <b>Garantia do serviço</b> você escolhe <b>✅ Habilitar garantia</b> ou
				<b>🚫 Desabilitar garantia</b>:
			</p>
			<table>
				<tbody>
					<tr>
						<th>Opção</th>
						<th>O que acontece</th>
					</tr>
					<tr>
						<td>✅ Habilitar garantia</td>
						<td>
							O campo de garantia aparece no formulário e a garantia sai na tela do serviço, no
							WhatsApp e no PDF.
						</td>
					</tr>
					<tr>
						<td>🚫 Desabilitar garantia</td>
						<td>
							O campo de garantia some do formulário e a garantia <b>não aparece</b> em nenhum desses
							lugares. O texto digitado fica guardado, caso você habilite de novo.
						</td>
					</tr>
				</tbody>
			</table>
			<h3 id="reabrir">🔄 Reabrir um serviço concluído</h3>
			<ol class="passos">
				<li>
					Abra o serviço concluído e toque em <b>🔄 Reabrir serviço</b> (ou, ao editar, mude a
					situação para
					<b>Em andamento</b> ou <b>Pendente</b>).
				</li>
				<li>Escreva a <b>justificativa da reabertura</b>. Ela é obrigatória.</li>
				<li>Confirme. O serviço volta para <span class="tag">Em andamento</span>.</li>
			</ol>
			<p>
				Cada reabertura fica registrada com <b>data, hora, quem reabriu e a justificativa</b>. A
				última aparece no topo do serviço e todas ficam no <b>Histórico de reaberturas</b>, que
				também sai no PDF.
			</p>
			<div class="alerta">
				<b>💳 Serviço pago</b>Se o serviço já estava pago, ao reabrir o pagamento sai do caixa e
				precisa ser registrado de novo quando o serviço for concluído. Os dados anteriores (data,
				valor e forma de pagamento) ficam guardados no histórico.
			</div>
			<div class="telas">
				<figure class="tela">
					<img
						src="/ajuda/12b-servico-relatorio.webp"
						data-n="12b-servico-relatorio"
						loading="lazy"
						width="585"
						height="1200"
						alt="Tela do MEPRO APP: Relatório técnico"
					/>
					<figcaption>
						<b>Relatório técnico</b> — texto completo do que foi feito, logo abaixo dos dados do serviço.
					</figcaption>
				</figure>
				<figure class="tela">
					<img
						src="/ajuda/12c-reabrir.webp"
						data-n="12c-reabrir"
						loading="lazy"
						width="585"
						height="1200"
						alt="Tela do MEPRO APP: Reabrir serviço"
					/>
					<figcaption>
						<b>Reabrir serviço</b> — justificativa obrigatória e aviso quando o serviço já estava pago.
					</figcaption>
				</figure>
			</div>
			<h3 id="promissorias-servico">
				📝 Promissórias no serviço (crediário) <span class="novo">NOVO</span>
			</h3>
			<p>
				O cliente pode pagar o serviço em parcelas, com ou sem entrada, como no crediário das
				vendas.
			</p>
			<ol class="passos">
				<li>No serviço, marque <b>📝 Gerar promissórias (crediário)</b>.</li>
				<li>Informe a <b>entrada</b> (se houver) e a forma de pagamento dela.</li>
				<li>
					Escolha o <b>nº de parcelas</b> (até 24), o <b>1º vencimento</b> e o <b>intervalo</b>:
					mensal, quinzenal ou semanal.
				</li>
				<li>Confira as parcelas geradas (dá para ajustar valor e data de cada uma) e salve.</li>
			</ol>
			<p>
				As parcelas ficam na aba <b>Receber</b>, com as vencidas em destaque e cobrança pelo
				WhatsApp. O serviço só fica <b>pago</b> quando todas as parcelas forem recebidas. O PDF do serviço
				traz as promissórias com o termo de reconhecimento de dívida.
			</p>
			<div class="dica">
				<b>💡 Aba Receber</b>Aparece quando existe algum serviço com promissória (e sempre no ramo
				Oficina). Toque na parcela para registrar o recebimento.
			</div>
			<h3 id="recibo">🧾 Recibo de pagamento <span class="novo">NOVO</span></h3>
			<p>
				Toda parcela recebida (de serviço ou de venda) e toda entrada geram um <b>recibo</b>. Ele
				abre logo após registrar o recebimento e também pelo botão <b>🧾 Recibo</b> nas listas.
			</p>
			<ul>
				<li>
					Mostra só o <b>valor recebido</b>, com o valor por extenso, a data, quem recebeu e a
					referência (serviço ou venda e parcela).
				</li>
				<li>
					O número do recibo é o nº do serviço/venda + a parcela (ex.: <kbd>125-2</kbd>; a entrada
					sai como
					<kbd>125-E</kbd>).
				</li>
				<li>
					Baixe o <b>PDF</b> ou envie direto pelo <b>WhatsApp</b> do cliente. Se o celular não anexar
					sozinho, o MEPRO APP salva o PDF e abre a conversa: toque no 📎 e anexe.
				</li>
			</ul>
		</section>

		<section id="manut">
			<h2><span class="ic">🔔</span>Manutenções</h2>
			<p>
				Lembretes das próximas manutenções de cada cliente/equipamento, calculadas a partir dos
				serviços concluídos. Veja o que está <b>vencido</b>, <b>vencendo</b> e <b>em dia</b>, chame
				o cliente pelo WhatsApp, agende ou
				<b>adie</b> o lembrete.
			</p>
			<div class="telas">
				<figure class="tela">
					<img
						src="/ajuda/13-manutencoes.webp"
						data-n="13-manutencoes"
						loading="lazy"
						width="585"
						height="1200"
						alt="Tela do MEPRO APP: Próximas manutenções"
					/>
					<figcaption>
						<b>Próximas manutenções</b> — quem chamar agora, atrasadas e as que vencem nos próximos 30
						dias.
					</figcaption>
				</figure>
			</div>
		</section>

		<section id="produtos">
			<h2><span class="ic">📦</span>Produtos e serviços</h2>
			<p>
				O catálogo tem duas abas, e os dois são usados nos <a href="#orcamentos">orçamentos</a> e
				nos
				<a href="#itens-servico">serviços</a> para montar valores em poucos toques.
			</p>
			<div class="grid">
				<div class="feat">
					<b>📦 Produtos</b>
					<p>
						Código, categoria, unidade, <b>preço de custo</b> e <b>preço de venda</b> (com a
						<b>margem de lucro</b> padrão definida em Configurações), foto e controle de estoque com mínimo
						e aviso de reposição.
					</p>
				</div>
				<div class="feat">
					<b>🛠️ Serviços</b>
					<p>
						O catálogo dos serviços que você executa, com valor, unidade (por serviço, hora,
						metro…), tempo estimado e descrição.
					</p>
				</div>
			</div>
			<h3 id="codigo-margem">🏷️ Código interno e margem de lucro <span class="novo">NOVO</span></h3>
			<ul>
				<li>
					<b>Código interno</b>: cada produto ganha um código único no formato <kbd>AAA-0000</kbd>,
					gerado pelo MEPRO APP. Ele é separado do campo <b>Código</b> (código de barras ou SKU do fornecedor)
					e serve para achar o produto na busca.
				</li>
				<li>
					<b>Margem de lucro</b>: a margem é calculada sobre o custo (<b>
						venda = custo + margem%
					</b>; ex.: custo R$ 100 com 30% → R$ 130). Defina a margem padrão em
					<b>Configurações → 💲 Margem de lucro dos produtos</b>.
				</li>
				<li>
					No cadastro do produto, a opção <b>Calcular o preço de venda pela margem</b> liga ou desliga
					o cálculo. Desligada, você digita o custo e o preço de venda e o MEPRO APP só mostra a margem
					obtida.
				</li>
			</ul>
			<div class="telas">
				<figure class="tela">
					<img
						src="/ajuda/14-produtos.webp"
						data-n="14-produtos"
						loading="lazy"
						width="585"
						height="1200"
						alt="Tela do MEPRO APP: Produtos"
					/>
					<figcaption>
						<b>Produtos</b> — estoque com barra até o mínimo, custo e margem de cada item.
					</figcaption>
				</figure>
				<figure class="tela">
					<img
						src="/ajuda/15-mao-de-obra.webp"
						data-n="15-mao-de-obra"
						loading="lazy"
						width="585"
						height="1200"
						alt="Tela do MEPRO APP: Serviços do catálogo"
					/>
					<figcaption>
						<b>Serviços do catálogo</b> — serviços agrupados por categoria, com valor e tempo estimado.
					</figcaption>
				</figure>
			</div>
		</section>

		<section id="relatorios">
			<h2><span class="ic">📊</span>Relatórios e financeiro</h2>
			<div class="grid">
				<div class="feat">
					<b>Períodos</b>
					<p>Dia, semana, mês ou ano, com setas para navegar entre períodos.</p>
				</div>
				<div class="feat">
					<b>Indicadores</b>
					<p>Faturamento, recebido, a receber, despesas e saldo, com gráficos.</p>
				</div>
				<div class="feat">
					<b>Despesas</b>
					<p>Lance as despesas da empresa para ver o resultado real.</p>
				</div>
				<div class="feat">
					<b>Exportar</b>
					<p>Relatório em <b>PDF</b> ou planilha <b>Excel</b>.</p>
				</div>
			</div>
			<div class="alerta">
				<b>Permissão</b>Valores financeiros só aparecem para quem tem a permissão <b>Financeiro</b>.
			</div>
			<div class="telas">
				<figure class="tela">
					<img
						src="/ajuda/16-relatorios.webp"
						data-n="16-relatorios"
						loading="lazy"
						width="585"
						height="1200"
						alt="Tela do MEPRO APP: Relatórios"
					/>
					<figcaption>
						<b>Relatórios</b> — escolha o período, veja entradas, saídas e saldo, e exporte em PDF ou
						Excel.
					</figcaption>
				</figure>
			</div>
		</section>

		<section id="academia">
			<h2><span class="ic">🏋️</span>Academias e estúdios</h2>
			<p class="sub">
				Com o ramo Academia, o MEPRO APP troca o vocabulário (alunos em vez de clientes) e ganha
				telas próprias.
			</p>
			<h3>💳 Mensalidades e planos</h3>
			<ol class="passos">
				<li><b>Cadastre os planos</b> (ex.: Mensal, Trimestral) com valor e periodicidade.</li>
				<li>
					<b>Lance a mensalidade</b> do aluno escolhendo o plano — e, se quiser, gere também os
					<b>meses seguintes</b> de uma vez.
				</li>
				<li>
					<b>Receba</b>: informe a forma de pagamento, desconto e juros; o MEPRO APP gera o
					<b>recibo em PDF</b>.
				</li>
				<li>Errou? Use <b>estornar</b>, <b>cancelar</b> ou <b>reabrir</b>.</li>
			</ol>
			<p>
				Filtre por aluno ou veja <b>todas</b> as mensalidades, com destaque para as <b>vencidas</b>
				e a lista de
				<b>inadimplentes</b>.
			</p>
			<h3>🏋️ Treinos personalizados</h3>
			<ul>
				<li>
					Monte o treino de cada aluno organizado por <b>dia da semana</b>, com exercícios, séries,
					repetições e observações.
				</li>
				<li>
					Escolha o <b>personal trainer</b> responsável (um funcionário cadastrado), objetivo e validade.
				</li>
				<li>Copie um dia para outro, reordene exercícios e envie a <b>ficha em PDF</b>.</li>
			</ul>
			<h3 id="area-aluno">📱 Área do Aluno <span class="novo">NOVO</span></h3>
			<p>
				O aluno acompanha o próprio treino no celular, em
				<a href={resolve('/aluno')} target="_blank" rel="noopener">meproapp.web.app/aluno.html</a>
				(dá para instalar como app pelo Chrome: <b>⋮ → Instalar app</b>).
			</p>
			<ol class="passos">
				<li>Abra o cadastro do aluno e toque em <b>Gerar usuário e senha</b>.</li>
				<li>
					O MEPRO APP cria o login (primeiro nome + 4 números) e uma senha de 6 caracteres. Envie
					pelo WhatsApp na hora: a senha <b>não fica salva</b> no MEPRO APP.
				</li>
				<li>
					Esqueceu a senha? Gere de novo: um novo usuário é criado e o anterior deixa de funcionar.
				</li>
				<li>
					Para cortar o acesso, use <b>Bloquear acesso</b>. Ao excluir o aluno, o acesso é
					desativado sozinho.
				</li>
			</ol>
			<table>
				<tbody>
					<tr>
						<th>Aba</th>
						<th>O que o aluno vê</th>
					</tr>
					<tr>
						<td><b>Hoje</b></td>
						<td>
							O treino do dia. Ele marca cada série feita, usa o <b>cronômetro de descanso</b> e acompanha
							o progresso em %. Em dia sem treino, aparece o próximo.
						</td>
					</tr>
					<tr>
						<td><b>Semana</b></td>
						<td>
							Os treinos de todos os dias. Pode abrir e fazer o treino de outro dia, se quiser.
						</td>
					</tr>
					<tr>
						<td><b>Minha ficha</b></td>
						<td>
							Objetivo, nível, personal, período, restrições, orientações do personal e contato da
							academia pelo WhatsApp.
						</td>
					</tr>
				</tbody>
			</table>
			<div class="alerta">
				<b>🔒 Privacidade</b>O aluno só vê os próprios treinos e mensalidades, e só enquanto a
				licença da academia estiver ativa.
			</div>
			<h3>📊 Tela inicial e relatórios da academia</h3>
			<p>
				Alunos ativos, mensalidades recebidas e a receber, inadimplência e caixa do período — com
				exportação em PDF/Excel.
			</p>
			<div class="telas">
				<figure class="tela">
					<img
						src="/ajuda/18-academia-inicio.webp"
						data-n="18-academia-inicio"
						loading="lazy"
						width="585"
						height="1200"
						alt="Tela do MEPRO APP: Início da academia"
					/>
					<figcaption>
						<b>Início da academia</b> — mensalidades atrasadas, a receber, recebido no mês e alunos ativos.
					</figcaption>
				</figure>
				<figure class="tela">
					<img
						src="/ajuda/19-mensalidades.webp"
						data-n="19-mensalidades"
						loading="lazy"
						width="585"
						height="1200"
						alt="Tela do MEPRO APP: Mensalidades"
					/>
					<figcaption>
						<b>Mensalidades</b> — resumo do mês, cadastro de planos, lançamento e filtros por situação.
					</figcaption>
				</figure>
			</div>
		</section>

		<section id="barbearia">
			<h2><span class="ic">💈</span>Barbearias e salões</h2>
			<ul>
				<li>Telas sem equipamentos, focadas em agenda e atendimento.</li>
				<li>Motivos prontos (corte, barba, sobrancelha, pigmentação…), com duração e valor.</li>
				<li>Agenda por profissional, com aceite e aviso de conflito.</li>
				<li>Combina perfeitamente com o <a href="#robo">robô do WhatsApp</a>.</li>
			</ul>
		</section>

		<section id="oficina">
			<h2>
				<span class="ic">🚗</span>Oficinas mecânicas e retífica <span class="novo">NOVO</span>
			</h2>
			<p class="sub">
				Com o ramo <b>Oficina mecânica</b> (também auto center e retífica), o MEPRO APP passa a
				falar de
				<b>veículos</b> em vez de equipamentos.
			</p>
			<div class="grid">
				<div class="feat">
					<b>🚙 Veículos do cliente</b>
					<p>
						Placa, marca, modelo, ano, cor, km, combustível, além do <b>motor</b> e do
						<b>nº do motor</b>.
					</p>
				</div>
				<div class="feat">
					<b>📋 Motivos e itens</b>
					<p>
						Tipos de serviço, peças e despesas próprios de oficina, incluindo mais de 40 motivos de
						retífica.
					</p>
				</div>
				<div class="feat">
					<b>💰 Aba Receber</b>
					<p>
						Sempre ativa na oficina, para acompanhar valores e <a href="#promissorias-servico">
							promissórias
						</a>.
					</p>
				</div>
			</div>
			<h3>🚗 Entrada do veículo</h3>
			<p>
				No serviço, preencha o <b>km na entrada</b>, o <b>combustível no tanque</b>, o
				<b>checklist de entrada</b>
				e as <b>avarias</b> já existentes. Se o km for maior que o do cadastro, o veículo é atualizado.
			</p>
			<h3>⚙️ Ficha técnica de retífica</h3>
			<p>
				Marque <b>Serviço de retífica de motor</b> para registrar: peça recebida, motor e nº, cilindros,
				plaina do cabeçote, medidas do virabrequim (mancal e biela), válvulas e sedes, teste de trinca
				e as peças aplicadas.
			</p>
			<div class="dica">
				<b>💡 Bom saber</b>A entrada do veículo e a ficha de retífica saem na visualização do
				serviço, no WhatsApp e no PDF.
			</div>
		</section>

		<section id="transporte">
			<h2>
				<span class="ic">🚚</span>Transporte de combustível e de grãos
				<span class="novo">NOVO</span>
			</h2>
			<p class="sub">
				Ramos <b>Transporte</b> (carretas tanque) e <b>Transporte de grãos / graneleiro</b>. O menu
				muda para:
				<b>Início, Fretes, Frota, Motoristas, Clientes e Relatórios</b>.
			</p>
			<div class="grid">
				<div class="feat">
					<b>🛢️ Fretes</b>
					<p>
						Origem, destino, cliente, veículo, motorista, datas de carga e entrega, produto por
						compartimento e cobrança (por m³, km ou valor fechado; nos grãos, por tonelada, saca, km
						ou fechado).
					</p>
				</div>
				<div class="feat">
					<b>⚖️ Falta / quebra</b>
					<p>
						O MEPRO APP compara o carregado com o descarregado. Só o que passar da <b>tolerância</b> (%)
						é descontado, pelo preço da falta (nos grãos, R$ por saca de 60 kg).
					</p>
				</div>
				<div class="feat">
					<b>💵 Lucro do frete</b>
					<p>
						Frete − desconto da falta − custos da viagem (diesel, pedágio, diárias…) − comissão do
						motorista.
					</p>
				</div>
				<div class="feat">
					<b>🚛 Frota</b>
					<p>
						Cavalos e carretas com placa, capacidade por compartimento/caixa, km e documentos com
						vencimento (aviso 30 dias antes).
					</p>
				</div>
				<div class="feat">
					<b>🪪 Motoristas</b>
					<p>
						CNH, MOPP (no combustível), outros documentos com vencimento e comissão. Relatório de
						comissões em PDF.
					</p>
				</div>
				<div class="feat">
					<b>📊 Relatórios</b>
					<p>
						Fretes do mês, faturamento, faltas, custos, comissões e lucro, por cliente, veículo e
						motorista, em PDF.
					</p>
				</div>
			</div>
			<h3>Andamento do frete</h3>
			<p>
				O frete avança por etapas: <b>Programado → Carregado → Em trânsito → Entregue</b> (ou
				Cancelado). Depois de entregue, registre o <b>recebimento</b>. Em qualquer frete dá para
				gerar o <b>PDF</b>, enviar ao cliente pelo <b>WhatsApp</b> ou usar <b>Repetir viagem</b> para
				criar outro com os mesmos dados.
			</p>
			<h3>🌾 Transporte de grãos</h3>
			<ul>
				<li>Pesos em <b>kg / toneladas</b> e conversão em <b>sacas</b>.</li>
				<li>Peso base do frete pela <b>origem</b> ou pelo <b>destino</b>.</li>
				<li>
					Campos de <b>ticket de balança</b> (origem e destino), contrato, safra, umidade e impureza.
				</li>
				<li>
					Carretas graneleiras, bitrem e rodotrem com capacidade por caixa; documentos com AET e sem
					MOPP. Tolerância sugerida de 0,25%.
				</li>
			</ul>
			<div class="dica">
				<b>💡 Para conhecer</b>Em Configurações → <b>Dados de exemplo</b>, carregue fretes, frota e
				motoristas de exemplo (combustível ou grãos).
			</div>
			<h3 id="manut-frota">🔧 Manutenção da frota</h3>
			<p>
				Em <b>Frota → Manutenções</b>, registre cada manutenção: veículo, data, km, tipo
				(preventiva, corretiva ou socorro), categorias (óleo, pneus, freios…), oficina, nota fiscal,
				peças com quantidade e valor, mão de obra e outros custos. O total é calculado sozinho e o
				km maior atualiza o veículo.
			</p>
			<ul>
				<li>
					Informe a <b>próxima troca</b> por km ou data: o MEPRO APP avisa quando faltar 2.000 km ou 30
					dias.
				</li>
				<li>
					A ficha do veículo mostra o histórico e as próximas manutenções; há PDF da manutenção e do
					histórico.
				</li>
				<li>
					O relatório mostra o <b>resultado após manutenção</b> (lucro dos fretes − manutenções do mês).
				</li>
			</ul>
		</section>

		<section id="vendas">
			<h2><span class="ic">🛒</span>Setor de Vendas</h2>
			<div class="grid">
				<div class="feat">
					<b>📦 Produtos e estoque</b>
					<p>
						Foto, código, custo, preço com margem automática, estoque atual e mínimo, com aviso de
						estoque baixo.
					</p>
				</div>
				<div class="feat">
					<b>🛒 Vendas</b>
					<p>
						Carrinho com busca rápida, quantidade e preço editáveis, desconto e baixa automática do
						estoque.
					</p>
				</div>
				<div class="feat">
					<b>💳 Formas de pagamento</b>
					<p>Dinheiro, Pix, débito, crédito à vista/parcelado e <b>promissória (crediário)</b>.</p>
				</div>
				<div class="feat">
					<b>📝 Pedido em aberto</b>
					<p>Salve o pedido e conclua a venda depois.</p>
				</div>
				<div class="feat">
					<b>💰 A receber</b>
					<p>
						Parcelas das promissórias com vencimento; registre cada recebimento e gere o
						<a href="#recibo">recibo</a>.
					</p>
				</div>
				<div class="feat">
					<b>🛍️ Catálogo online <span class="novo">NOVO</span></b>
					<p>
						Vitrine com link para o cliente ver produtos e preços e mandar o pedido pelo WhatsApp.
						<a href="#catalogo">Saiba mais</a>.
					</p>
				</div>
				<div class="feat">
					<b>📊 Relatórios</b>
					<p>Vendas por período, produtos mais vendidos e recebimentos, em PDF e Excel.</p>
				</div>
			</div>
			<p>Cada venda gera um <b>comprovante em PDF</b> que pode ser enviado pelo WhatsApp.</p>
			<div class="telas">
				<figure class="tela">
					<img
						src="/ajuda/20-vendas-inicio.webp"
						data-n="20-vendas-inicio"
						loading="lazy"
						width="585"
						height="1200"
						alt="Tela do MEPRO APP: Início das vendas"
					/>
					<figcaption>
						<b>Início das vendas</b> — vendas de hoje e do mês, promissórias e pedidos em aberto.
					</figcaption>
				</figure>
				<figure class="tela">
					<img
						src="/ajuda/21-vendas.webp"
						data-n="21-vendas"
						loading="lazy"
						width="585"
						height="1200"
						alt="Tela do MEPRO APP: Vendas"
					/>
					<figcaption><b>Vendas</b> — em aberto e concluídas, agrupadas por mês.</figcaption>
				</figure>
				<figure class="tela">
					<img
						src="/ajuda/22-vendas-produtos.webp"
						data-n="22-vendas-produtos"
						loading="lazy"
						width="585"
						height="1200"
						alt="Tela do MEPRO APP: Produtos e estoque"
					/>
					<figcaption>
						<b>Produtos e estoque</b> — alerta de reposição, custo e margem de cada produto.
					</figcaption>
				</figure>
			</div>
		</section>

		<section id="catalogo">
			<h2><span class="ic">🛍️</span>Catálogo online <span class="novo">NOVO</span></h2>
			<p class="sub">Para empresas do setor Vendas · Produtos → card “Catálogo online”.</p>
			<p>
				Uma vitrine na internet com seus produtos e preços, no estilo de loja virtual. Você manda o
				link pelo WhatsApp, o cliente escolhe os itens no celular e envia o pedido direto para o seu
				WhatsApp. Não precisa instalar nada nem criar conta.
			</p>
			<div class="grid">
				<div class="feat">
					<b>🔗 Um link só seu</b>
					<p>O endereço é da sua empresa e mostra seu logo, nome, cidade e a cor do app.</p>
				</div>
				<div class="feat">
					<b>🔎 Busca e categorias</b>
					<p>O cliente pesquisa, filtra por categoria e ordena pelo nome ou pelo preço.</p>
				</div>
				<div class="feat">
					<b>🛒 Carrinho e pedido</b>
					<p>
						Ele monta o pedido e envia pelo WhatsApp já com os itens, as quantidades, o total, o
						nome e as observações.
					</p>
				</div>
				<div class="feat">
					<b>🔄 Sempre atualizado</b>
					<p>Preço, foto ou estoque alterados no app aparecem no catálogo em poucos segundos.</p>
				</div>
				<div class="feat">
					<b>🔒 Só o que pode</b>
					<p>Custo e margem nunca aparecem. Produtos inativos ou sem preço ficam de fora.</p>
				</div>
				<div class="feat">
					<b>⚡ Leve e rápido</b>
					<p>
						A página abre rápido até no 4G e guarda o catálogo no celular do cliente para reabrir na
						hora.
					</p>
				</div>
			</div>
			<h3 id="catalogo-enviar">💬 Enviar o catálogo pelo WhatsApp</h3>
			<ol class="passos">
				<li>
					Abra <b>Produtos</b> e toque em <b>Enviar no WhatsApp</b> no card “🛍️ Catálogo online”.
				</li>
				<li>
					Escolha um <b>cliente</b> da lista ou deixe “Escolher o contato no WhatsApp” para mandar a qualquer
					pessoa.
				</li>
				<li>
					Escolha o modelo da mensagem: <b>👋 Padrão</b>, <b>🔥 Promoção</b>, <b>✨ Novidades</b> ou
					<b>⚡ Curta</b>. O primeiro nome do cliente e o link entram sozinhos, e você pode editar o
					texto.
				</li>
				<li>
					Toque em <b>Enviar no WhatsApp</b>. Também dá para <b>copiar a mensagem</b> ou compartilhar
					por outros apps.
				</li>
			</ol>
			<div class="dica">
				<b>Atalhos do card</b>Use <b>Link</b> para copiar o endereço (para Instagram, bio ou status)
				e
				<b>👁️ Ver</b> para abrir o catálogo como o cliente vê.
			</div>
			<h3 id="catalogo-config">⚙️ Configurar o catálogo</h3>
			<p>No card, toque em <b>⚙️</b> (somente o proprietário ou o master):</p>
			<div class="tbl">
				<table>
					<tbody>
						<tr>
							<th>Opção</th>
							<th>O que faz</th>
						</tr>
						<tr>
							<td><b>Catálogo no ar</b></td>
							<td>
								Liga ou pausa o link. Pausado, o cliente vê “Catálogo indisponível no momento”.
							</td>
						</tr>
						<tr>
							<td><b>WhatsApp dos pedidos</b></td>
							<td>Número que recebe os pedidos (o padrão é o telefone da empresa).</td>
						</tr>
						<tr>
							<td><b>Carrinho e pedido</b></td>
							<td>
								Desligado, o catálogo mostra só produtos e preços, com o botão “Tenho interesse”.
							</td>
						</tr>
						<tr>
							<td><b>Mensagem de boas-vindas</b></td>
							<td>Texto curto exibido no topo do catálogo.</td>
						</tr>
						<tr>
							<td><b>Produtos sem estoque</b></td>
							<td>
								Mostrar como “Esgotado” (com o botão “Avise-me quando chegar”) ou não mostrar.
							</td>
						</tr>
						<tr>
							<td><b>Quantidade em estoque</b></td>
							<td>Exibe quantas unidades estão disponíveis.</td>
						</tr>
					</tbody>
				</table>
			</div>
			<h3 id="catalogo-produto">🏷️ Produto no catálogo</h3>
			<p>
				No cadastro do produto há a <b>Descrição para o catálogo</b> (aparece na ficha do produto) e
				a opção
				<b>🛍️ Mostrar no catálogo online</b>, para esconder itens que você não quer divulgar. A foto
				do produto é a mesma usada no app.
			</p>
			<div class="alerta">
				<b>Importante</b>O pedido do catálogo chega como mensagem no WhatsApp. Confirme o pagamento
				e a entrega com o cliente e registre a venda no app. Se a licença vencer ou a empresa for
				desativada, o catálogo sai do ar sozinho.
			</div>
		</section>

		<section id="escolar">
			<h2><span class="ic">🎓</span>Setor Escolar</h2>
			<div class="grid">
				<div class="feat">
					<b>🎓 Alunos e notas</b>
					<p>
						Cadastro por turma, lançamento de notas por aluno ou pela turma toda, média e situação
						por matéria,
						<b>boletim em PDF</b>.
					</p>
				</div>
				<div class="feat">
					<b>✅ Presença</b>
					<p>
						Chamada por turma e matéria, histórico, frequência por aluno e <b>
							lista de presença em PDF
						</b>.
					</p>
				</div>
				<div class="feat">
					<b>📚 Matérias</b>
					<p>Cadastro das disciplinas usadas nas notas, chamadas e questões.</p>
				</div>
				<div class="feat">
					<b>❓ Banco de questões</b>
					<p>
						Questões de múltipla escolha ou discursivas, com imagens e marcação da alternativa
						correta.
					</p>
				</div>
				<div class="feat">
					<b>📝 Provas</b>
					<p>
						Sorteio de questões, <b>várias versões</b> embaralhadas, gabarito comparativo e PDFs da prova
						e do gabarito.
					</p>
				</div>
			</div>
			<div class="telas">
				<figure class="tela">
					<img
						src="/ajuda/23-escola-inicio.webp"
						data-n="23-escola-inicio"
						loading="lazy"
						width="585"
						height="1200"
						alt="Tela do MEPRO APP: Início da escola"
					/>
					<figcaption>
						<b>Início da escola</b> — atalhos para aluno, questão, prova e matéria, e questões por matéria.
					</figcaption>
				</figure>
				<figure class="tela">
					<img
						src="/ajuda/24-questoes.webp"
						data-n="24-questoes"
						loading="lazy"
						width="585"
						height="1200"
						alt="Tela do MEPRO APP: Banco de questões"
					/>
					<figcaption>
						<b>Banco de questões</b> — filtros por matéria, ano, dificuldade e tipo.
					</figcaption>
				</figure>
				<figure class="tela">
					<img
						src="/ajuda/25-alunos.webp"
						data-n="25-alunos"
						loading="lazy"
						width="585"
						height="1200"
						alt="Tela do MEPRO APP: Alunos"
					/>
					<figcaption>
						<b>Alunos</b> — por turma, com média geral e alerta de notas abaixo da média.
					</figcaption>
				</figure>
			</div>
		</section>

		<section id="robo">
			<h2><span class="ic">🤖</span>Robô de agendamento pelo WhatsApp</h2>
			<p class="sub">
				Seus clientes agendam, consultam e cancelam sozinhos, 24 horas por dia, no número de
				WhatsApp da empresa.
			</p>
			<div class="chat">
				<div class="msg c">oi</div>
				<div class="msg r">
					Olá, Ana! 👋 Sou o assistente de agendamentos da <b>Barbearia do Jr</b>. O que você
					deseja?<span class="bt">📅 Agendar horário</span><span class="bt">
						📋 Meus horários
					</span><span class="bt">❌ Cancelar horário</span>
				</div>
				<div class="msg c">📅 Agendar horário</div>
				<div class="msg r">
					Qual serviço você deseja agendar?<span class="bt">☰ Ver serviços</span>
				</div>
			</div>
			<h3>Como funciona para o cliente</h3>
			<ol class="passos">
				<li>Escolhe o <b>serviço</b>, o <b>profissional</b> (ou “qualquer um”) e o <b>dia</b>.</li>
				<li>
					Escolhe o <b>horário</b> na lista — ou digita o que prefere (ex.: 14:30). Se estiver
					ocupado ou fora do expediente, o robô <b>sugere os horários livres mais próximos</b> ou os próximos
					dias com vaga.
				</li>
				<li>
					Confirma. O agendamento entra no MEPRO APP (como <b>pendente</b>, se o aceite estiver
					ligado).
				</li>
				<li>Quando a empresa aceita ou cancela, o cliente é <b>avisado no WhatsApp</b> na hora.</li>
				<li>
					Em <b>Meus horários</b> ele vê os próximos agendamentos; em <b>Cancelar</b>, escolhe qual
					e informa o
					<b>motivo</b> (ou “prefiro não informar”).
				</li>
			</ol>
			<h3>Configurar (Configurações → 🤖 Robô de agendamento)</h3>
			<div class="grid">
				<div class="feat">
					<b>Dias e horários</b>
					<p>Horário de cada dia da semana e intervalo de almoço.</p>
				</div>
				<div class="feat">
					<b>Intervalo entre horários</b>
					<p>De quanto em quanto tempo o robô oferece horários (ex.: 30 min).</p>
				</div>
				<div class="feat">
					<b>Antecedência mínima</b>
					<p>Evita agendamentos em cima da hora.</p>
				</div>
				<div class="feat">
					<b>Dias à frente</b>
					<p>Até quantos dias no futuro o cliente pode marcar.</p>
				</div>
				<div class="feat">
					<b>Mensagem de boas-vindas</b>
					<p>Personalize o “olá” do robô.</p>
				</div>
				<div class="feat">
					<b>Liga/desliga</b>
					<p>Desligado, o robô responde que os agendamentos online estão pausados.</p>
				</div>
			</div>
			<div class="dica">
				<b>Usa os seus cadastros</b>O robô oferece os <a href="#motivos">motivos de atendimento</a>
				(com a duração de cada um) e os <a href="#funcionarios">funcionários</a> da empresa, e confere
				a agenda de cada profissional antes de oferecer um horário.
			</div>
			<div class="alerta">
				<b>Número exclusivo</b>O número usado pelo robô fica ligado à plataforma oficial do WhatsApp
				e não pode estar aberto ao mesmo tempo no aplicativo WhatsApp do celular.
			</div>
		</section>

		<section id="notificacoes">
			<h2><span class="ic">🔔</span>Notificações e push</h2>
			<p class="sub">
				Configurações → 🔔 Notificações. Cada opção mostra uma prévia de como o aviso aparece.
			</p>
			<div class="notif">
				<small>MEPRO APP · agora</small><b>☀️ Bom dia! Hoje tem 3 atendimentos 📅</b>🕘 09:00 · Ana
				– Corte de cabelo<br />🚀 Começa às 09:00 com Ana. Bom trabalho!
			</div>
			<div class="notif">
				<small>MEPRO APP · agora</small><b>⏰ Atrasado há 15 min: 10:30 · Bruno</b>💈 Barba com Jr<br
				/>✅ Já atendeu? Conclua ou reagende no MEPRO APP.
			</div>
			<div class="notif">
				<small>MEPRO APP · agora</small><b>📲 Ana agendou pelo WhatsApp!</b>💈 Corte de cabelo · 📅
				Amanhã, 16:00 · com Jr<br />👉 Toque para abrir e aceitar o horário.
			</div>
			<div class="notif">
				<small>MEPRO APP · agora</small><b>❌ Bruno cancelou pelo WhatsApp</b>💈 Barba · 📅 Amanhã,
				10:30<br />💬 Motivo: Tive um imprevisto
			</div>
			<table>
				<tbody>
					<tr>
						<th>Aviso</th>
						<th>Quando chega</th>
					</tr>
					<tr>
						<td>Atendimentos de hoje</td>
						<td>No horário que você escolher, com o resumo do dia.</td>
					</tr>
					<tr>
						<td>Atendimentos atrasados</td>
						<td>A cada intervalo escolhido, até o horário limite do dia.</td>
					</tr>
					<tr>
						<td>Agendamentos pelo robô</td>
						<td>Na hora em que um cliente agenda ou cancela pelo WhatsApp.</td>
					</tr>
				</tbody>
			</table>
			<h3>📲 Notificação push (com o MEPRO APP fechado)</h3>
			<ol class="passos">
				<li>
					Abra o MEPRO APP pelo <b>Chrome ou Edge</b> (no celular, instale pelo Chrome:
					<b>⋮ → Instalar app</b>).
				</li>
				<li>
					Em Notificações, toque em <b>📲 Ativar push neste aparelho</b> e permita as notificações.
				</li>
				<li>
					Chega na hora o aviso <b>🎉 Push funcionando!</b>. Ative em cada aparelho que deve tocar.
				</li>
			</ol>
		</section>

		<section id="config">
			<h2><span class="ic">⚙️</span>Configurações e backup</h2>
			<div class="grid">
				<div class="feat">
					<b>👤 Meu perfil</b>
					<p>Foto, senha e sair.</p>
				</div>
				<div class="feat">
					<b>🏢 Empresas</b>
					<p>Criar, editar e trocar de empresa.</p>
				</div>
				<div class="feat">
					<b>👥 Usuários</b>
					<p>Criar usuários, perfis e permissões.</p>
				</div>
				<div class="feat">
					<b>🔔 Notificações</b>
					<p>Lembretes, push e prévias.</p>
				</div>
				<div class="feat">
					<b>🤖 Robô do WhatsApp</b>
					<p>Horários e regras do agendamento automático.</p>
				</div>
				<div class="feat">
					<b>💲 Margem de lucro</b>
					<p>Margem padrão dos produtos.</p>
				</div>
				<div class="feat">
					<b>💾 Backup</b>
					<p>
						Copie o backup da empresa (ou de todas) e restaure colando o texto ou abrindo o arquivo.
					</p>
				</div>
				<div class="feat">
					<b>🧪 Dados de exemplo</b>
					<p>Carregue exemplos para conhecer o sistema.</p>
				</div>
				<div class="feat">
					<b>❓ Ajuda e suporte</b>
					<p>
						Abra um chamado, acompanhe as respostas e acesse esta central. <a href="#suporte">
							Veja como
						</a>.
					</p>
				</div>
			</div>
			<div class="alerta">
				<b>⚠️ Zona de risco</b>“Zerar registros da empresa” apaga os dados escolhidos
				definitivamente. Faça um backup antes.
			</div>
			<div class="telas">
				<figure class="tela">
					<img
						src="/ajuda/17-configuracoes.webp"
						data-n="17-configuracoes"
						loading="lazy"
						width="585"
						height="1200"
						alt="Tela do MEPRO APP: Configurações"
					/>
					<figcaption>
						<b>Configurações</b> — perfil, senha, usuários, robô do WhatsApp, notificações, margem de
						lucro e dados da empresa.
					</figcaption>
				</figure>
			</div>
		</section>

		<section id="licenca">
			<h2><span class="ic">🔑</span>Licença</h2>
			<p>
				Cada empresa tem uma licença com validade. Perto do vencimento o MEPRO APP avisa; vencida, o
				acesso fica bloqueado e aparece o <b>contato do suporte</b> para renovação. O administrador
				(Master) acompanha licenças, pagamentos e assinaturas no <b>Painel administrativo</b>.
			</p>
		</section>

		<section id="suporte">
			<h2><span class="ic">🎧</span>Ajuda e suporte <span class="novo">NOVO</span></h2>
			<p class="sub">
				Botão <b>❓</b> no topo de qualquer tela (ou Configurações → Ajuda e suporte).
			</p>
			<ol class="passos">
				<li>Escolha o tipo: <b>Reportar erro</b>, <b>Pedir ajuda</b> ou <b>Sugestão</b>.</li>
				<li>
					Escreva o assunto e a descrição. A tela em que você está já vem preenchida (pode mudar).
				</li>
				<li>
					Anexe até <b>5 arquivos</b>: prints, fotos ou PDF. Ajuda muito o suporte a entender o
					problema.
				</li>
				<li>Envie. O chamado recebe um número e aparece em <b>Meus chamados</b>.</li>
			</ol>
			<p>
				Cada chamado é uma conversa: o suporte responde, você responde de volta e pode anexar mais
				arquivos. Quando chega resposta nova, aparece um <b>ponto vermelho</b> no ❓. Se o chamado foi
				finalizado e o problema voltou, é só responder que ele é reaberto.
			</p>
			<table>
				<tbody>
					<tr>
						<th>Situação</th>
						<th>O que significa</th>
					</tr>
					<tr>
						<td><span class="tag">Aberto</span></td>
						<td>Recebido, aguardando o suporte.</td>
					</tr>
					<tr>
						<td><span class="tag">Em atendimento</span></td>
						<td>Um atendente assumiu e está cuidando.</td>
					</tr>
					<tr>
						<td><span class="tag">Finalizado</span></td>
						<td>Resolvido, com a solução registrada.</td>
					</tr>
				</tbody>
			</table>
			<div class="dica">
				<b>💡 Bom saber</b>O suporte funciona mesmo com a licença vencida ou a empresa bloqueada,
				mas precisa de internet para enviar.
			</div>
			<h3>Para o administrador (Master)</h3>
			<p>
				No <b>Painel administrativo → 🎧 Central de suporte</b>: resumo dos chamados, filtros
				(Abertos, Em atendimento, Aguardando resposta, Finalizados), busca,
				<b>iniciar atendimento</b>, responder com anexos,
				<b>finalizar</b> com a solução, reabrir e excluir.
			</p>
		</section>

		<section id="dados">
			<h2><span class="ic">🗂️</span>Histórico e numeração <span class="novo">NOVO</span></h2>
			<h3>Abertura mais rápida</h3>
			<p>
				Para abrir rápido mesmo com muitos anos de uso, o MEPRO APP carrega os lançamentos dos
				<b>últimos 12 meses</b> e tudo o que está <b>em aberto</b> (não pago, não recebido,
				pendente), sempre com os cadastros completos. O histórico mais antigo é buscado quando você
				precisa: ao escolher um mês antigo nos relatórios, ao tocar em
				<b>Carregar histórico completo</b> na busca ou na ficha do cliente, ao exportar o backup ou ao
				excluir um cliente.
			</p>
			<h3>Numeração sem repetir</h3>
			<p>
				Orçamentos, serviços, vendas, fretes, manutenções, mensalidades, treinos e provas recebem
				número na hora, mesmo sem internet. Se dois aparelhos criarem o mesmo número ao mesmo tempo,
				o MEPRO APP confere quando a internet volta, passa um deles para o <b>
					próximo número livre
				</b> e avisa na tela.
			</p>
			<h3>💻 Tela maior no computador</h3>
			<p>
				No computador (tela larga com mouse), o MEPRO APP usa mais espaço da tela, com textos,
				janelas e menu maiores. No celular e no APK continua igual.
			</p>
		</section>

		<section id="faq">
			<h2><span class="ic">❓</span>Perguntas frequentes</h2>
			<details>
				<summary>Meus dados ficam seguros?</summary>
				<p>
					Sim. Os dados ficam na nuvem, separados por empresa, e cada usuário só acessa as empresas
					e funções liberadas para ele. Veja a <a href={resolve('/privacidade')}>
						política de privacidade
					</a>.
				</p>
			</details>
			<details>
				<summary>Posso usar no celular e no computador ao mesmo tempo?</summary>
				<p>Pode. Tudo sincroniza na hora entre os aparelhos e usuários.</p>
			</details>
			<details>
				<summary>Desliguei uma funcionalidade. Perdi os dados?</summary>
				<p>Não. Ela só some do menu; ao religar, tudo volta como estava.</p>
			</details>
			<details>
				<summary>Por que não consigo salvar um serviço?</summary>
				<p>
					Serviços novos precisam de cliente e valor maior que zero. O motivo é opcional no serviço
					(continua obrigatório na agenda).
				</p>
			</details>
			<details>
				<summary>O cliente não recebeu o aviso do WhatsApp. O que faço?</summary>
				<p>
					Confira se o agendamento veio do robô (ícone 🤖) e se você aceitou ou cancelou pelo MEPRO
					APP. O aviso sai em segundos e, se a internet falhar, o robô tenta de novo em até 5
					minutos.
				</p>
			</details>
			<details>
				<summary>Não recebo as notificações push.</summary>
				<p>
					Use o Chrome ou o Edge, ative o push em Configurações → Notificações e permita as
					notificações do site. No app instalado pelo APK os avisos aparecem com o MEPRO APP aberto;
					para push com o app fechado, instale o MEPRO APP pelo Chrome.
				</p>
			</details>
			<details>
				<summary>Não encontro um serviço ou venda antiga.</summary>
				<p>
					Lançamentos com mais de 12 meses (já pagos) não carregam de início. Toque em
					<b>Carregar histórico completo</b> na busca ou escolha o mês antigo no relatório.
					<a href="#dados">Saiba mais</a>.
				</p>
			</details>
			<details>
				<summary>Um número de orçamento ou frete mudou sozinho.</summary>
				<p>
					Outro aparelho criou o mesmo número ao mesmo tempo; o MEPRO APP passou o seu para o
					próximo livre e avisou na tela. Assim nenhum número se repete.
				</p>
			</details>
			<details>
				<summary>Como falo com o suporte?</summary>
				<p>
					Toque no <b>❓</b> no topo da tela e abra um chamado; dá para anexar prints.
					<a href="#suporte">Veja como</a>.
				</p>
			</details>
			<details>
				<summary>Como mudo o ramo da empresa?</summary>
				<p>Somente o administrador (Master) altera setor e ramo, em Configurações → Empresas.</p>
			</details>
		</section>

		<div class="vazio" id="vazio">
			Nenhum tópico para esse ramo. <button>Ver todos</button>
		</div>
	</main>
</div>
<div id="zoom" role="dialog" aria-label="Imagem ampliada">
	<img alt="" />
	<p></p>
</div>
<div id="pal" role="dialog" aria-modal="true" aria-label="Buscar na ajuda">
	<div class="pbox">
		<div class="pin">
			<svg
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="2.4"
				stroke-linecap="round"
			>
				<circle cx="11" cy="11" r="7" />
				<path d="m20 20-3.5-3.5" />
			</svg><input id="pq" placeholder="O que você quer fazer?" autocomplete="off" /><kbd>Esc</kbd>
		</div>
		<div class="pres" id="pres"></div>
		<div class="pft">
			<span><kbd>↑</kbd> <kbd>↓</kbd> navegar</span><span><kbd>Enter</kbd> abrir</span><span>
				<kbd>Esc</kbd> fechar
			</span>
		</div>
	</div>
</div>
<button id="topo" aria-label="Voltar ao topo">↑</button>

<footer>
	<div>
		<span>© MEPRO APP · Central de ajuda</span><span>
			<a href={resolve('/')}>Abrir o MEPRO APP</a> ·
			<a href={resolve('/privacidade')}>Política de privacidade</a>
		</span>
	</div>
</footer>
