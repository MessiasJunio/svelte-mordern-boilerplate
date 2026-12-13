/* ================= SETOR DE ATUAÇÃO ================= */
const SETORES = {
  servicos: { nome: 'Serviços', ico: '🔧', desc: 'Clientes, orçamentos, serviços, agenda e manutenções' },
  vendas: {
    nome: 'Vendas',
    ico: '🛒',
    desc: 'Clientes, produtos, vendas, promissórias a receber e relatório de vendas'
  },
  escolar: {
    nome: 'Gerenciamento escolar',
    ico: '🏫',
    desc: 'Banco de questões por matéria, ano e dificuldade, e geração de provas com gabarito'
  }
};
const setorEmp = e => (e && SETORES[e.setor] ? e.setor : 'servicos');
/* subgrupos (ramo de atividade) dentro de cada setor */
const SEGMENTOS = {
  servicos: [
    ['barbearia', '💈', 'Barbearia'],
    ['salao', '💇', 'Salão de beleza / Estética'],
    ['refrigeracao', '❄️', 'Refrigeração / Climatização'],
    ['oficina', '🚗', 'Oficina mecânica / Auto center / Retífica'],
    ['eletrica', '⚡', 'Elétrica'],
    ['hidraulica', '🚰', 'Hidráulica / Encanamento'],
    ['informatica', '💻', 'Informática / Assistência técnica'],
    ['telecom', '📡', 'Internet / Telecom'],
    ['limpeza', '🧽', 'Limpeza / Conservação'],
    ['pet', '🐾', 'Pet shop / Banho e tosa'],
    ['saude', '🩺', 'Saúde / Clínica'],
    ['academia', '🏋️', 'Academia / Estúdio fitness'],
    ['transporte', '🚛', 'Transporte / Fretes de combustível (carretas tanque)'],
    ['graos', '🌾', 'Transporte de grãos / Graneleiro (agro)'],
    ['outro', '🧩', 'Outro']
  ]
};
/* ramos sem equipamentos: esconde cadastro e campos de equipamento */
const SEG_SEM_EQUIP = ['barbearia', 'academia', 'transporte', 'graos'];
/* vocabulário: na academia o cliente é chamado de aluno */
const tCli = (cap, pl) => {
  const a = typeof ehAcademia === 'function' && ehAcademia();
  const w = a ? (pl ? 'alunos' : 'aluno') : pl ? 'clientes' : 'cliente';
  return cap ? w[0].toUpperCase() + w.slice(1) : w;
};
const usaEquip = e => {
  e = e || emp();
  return setorEmp(e) === 'servicos' && !SEG_SEM_EQUIP.includes(e && e.segmento);
};
/* ramo oficina mecânica: equipamento vira veículo e listas/textos ficam automotivos */
const ehOficina = e => {
  e = e || (typeof emp === 'function' ? emp() : null);
  return (
    !!e &&
    setorEmp(e) === 'servicos' &&
    (e.segmento === 'oficina' ||
      (e.segmento === 'outro' &&
        /mec[aâ]nic|oficina|auto ?cent|funilaria|ret[ií]fica|motor/i.test(e.segmentoOutro || '')))
  );
};
/* ramo refrigeração: serviço com vários equipamentos */
const ehRefrigeracao = e => {
  e = e || (typeof emp === 'function' ? emp() : null);
  return (
    !!e &&
    setorEmp(e) === 'servicos' &&
    (e.segmento === 'refrigeracao' ||
      (e.segmento === 'outro' && /refrig|climatiz|ar[- ]?condicionado/i.test(e.segmentoOutro || '')))
  );
};
const tEq = (cap, pl) => {
  const w = ehOficina() ? (pl ? 'veículos' : 'veículo') : pl ? 'equipamentos' : 'equipamento';
  return cap ? w[0].toUpperCase() + w.slice(1) : w;
};
/* ramo barbearia: serviço sem manutenção/garantia e com vocabulário de atendimento */
const ehBarbearia = e => {
  e = e || (typeof emp === 'function' ? emp() : null);
  return (
    !!e &&
    setorEmp(e) === 'servicos' &&
    (e.segmento === 'barbearia' || (e.segmento === 'outro' && /barb/i.test(e.segmentoOutro || '')))
  );
};
const SV_TXT = {
  tec: ['Técnico', 'Profissional'],
  rel: ['Relatório técnico', 'Observações do atendimento'],
  ent: ['Entrega', 'Término'],
  entF: ['Entrega (finalização)', 'Término do atendimento'],
  dEnt: ['Data de entrega', 'Data de término'],
  hEnt: ['Hora de entrega', 'Hora de término'],
  ass: ['Assinatura do técnico responsável', 'Assinatura do profissional']
};
/* barbearia com catálogo de serviços: o motivo dá lugar aos serviços com preço (serviço, agenda e robô) */
const barbServ = () => ehBarbearia() && recOn('maoobra');
const tSv = k => SV_TXT[k][ehBarbearia() ? 1 : 0];
const eqHide = () => (usaEquip() ? '' : ' style="display:none"');
const segInfo = e => {
  const l = SEGMENTOS[setorEmp(e)] || [],
    s = e && l.find(x => x[0] === e.segmento);
  if (!s) return null;
  return { k: s[0], ico: s[1], nome: s[0] === 'outro' && e.segmentoOutro ? e.segmentoOutro : s[2] };
};
function segOpts(set, sel) {
  const l = SEGMENTOS[set] || [];
  return `<option value="">Não informado</option>${l.map(([k, i, n]) => `<option value="${k}" ${k === sel ? 'selected' : ''}>${i} ${n}</option>`).join('')}`;
}
function segUi() {
  const b = $('eSegBox');
  if (!b) return;
  const set = val('eSetor');
  b.style.display = SEGMENTOS[set] ? '' : 'none';
  const o = $('eSegOutro');
  if (o) o.style.display = val('eSeg') === 'outro' ? '' : 'none';
}
/* ---- funcionalidades habilitadas por empresa (somente o master configura) ---- */
const RECURSOS = {
  servicos: [
    ['clientes', '👥', 'Cadastro de clientes'],
    ['funcionarios', '👷', 'Cadastro de funcionários (executores da agenda)'],
    ['orcamentos', '📄', 'Orçamentos'],
    ['servicos', '🔧', 'Serviços'],
    ['agenda', '📅', 'Agenda / agendamentos'],
    ['aceite', '✅', 'Aceite de agendamentos (pendente até aceitar)'],
    ['motivos', '📋', 'Motivos de atendimento (cadastro)'],
    ['manut', '🔔', 'Manutenções (lembretes)'],
    ['produtos', '📦', 'Produtos'],
    ['maoobra', '🛠️', 'Serviços (catálogo)'],
    ['receber', '💰', 'Promissórias a receber (crediário)'],
    ['mensal', '💳', 'Mensalidades e planos (academias)'],
    ['treinos', '🏋️', 'Treinos personalizados (academias)'],
    ['whatsbot', '🤖', 'Robô de agendamento pelo WhatsApp'],
    ['fretes', '🛢️', 'Fretes (transporte de combustível / grãos)'],
    ['frota', '🚛', 'Frota – cavalos, carretas tanque e graneleiras (transporte)'],
    ['motoristas', '🪪', 'Motoristas – CNH, MOPP, toxicológico (transporte)'],
    ['relatorios', '📊', 'Relatórios e financeiro']
  ],
  vendas: [
    ['clientes', '👥', 'Cadastro de clientes'],
    ['produtos', '📦', 'Produtos e estoque'],
    ['vendas', '🛒', 'Vendas'],
    ['receber', '💰', 'A receber (promissórias)'],
    ['relatorios', '📊', 'Relatórios de vendas']
  ],
  escolar: [
    ['alunos', '🎓', 'Alunos e notas'],
    ['presenca', '✅', 'Lista de presença'],
    ['questoes', '❓', 'Banco de questões'],
    ['provas', '📝', 'Provas e gabaritos'],
    ['materias', '📚', 'Matérias']
  ]
};
const recOn = (k, e) => {
  e = e || emp();
  if (!e) return true;
  const r = e.recursos || {};
  if (k === 'motivos' && r.maoobra !== false && ehBarbearia(e)) return false;
  return r[k] !== false;
}; // barbearia usa o catálogo de serviços: some a tela de motivos
function recGuard(k) {
  if (recOn(k)) return true;
  const r = Object.values(RECURSOS)
    .flat()
    .find(x => x[0] === k);
  toast(
    r
      ? `A funcionalidade “${r[2]}” está desabilitada para esta empresa`
      : 'Funcionalidade desabilitada para esta empresa'
  );
  return false;
}
/* a tela Produtos também abriga o catálogo de mão de obra (setor serviços) */
const viewOn = k =>
  k === 'inicio' || recOn(k) || (k === 'produtos' && setorEmp(emp()) === 'servicos' && recOn('maoobra'));
const viewsOn = V => V.filter(v => viewOn(v[0]));
function recursosHtml(set, e) {
  const r = (e && e.recursos) || {};
  return `<div class="hint" style="margin:0 0 8px">Desmarque o que esta empresa <b>não</b> vai usar. As telas desabilitadas somem do menu e da tela inicial para todos os usuários da empresa. Os dados já cadastrados não são apagados.</div>
  ${RECURSOS[set].map(([k, i, n]) => `<label class="recopt"><input type="checkbox" class="recChk" value="${k}" ${r[k] === false ? '' : 'checked'}><span>${i}</span><b>${n}</b></label>`).join('')}`;
}
const setorTag = e => {
  const g = segInfo(e);
  return `<span class="tag setor ${setorEmp(e)}">${SETORES[setorEmp(e)].ico} ${SETORES[setorEmp(e)].nome}${g ? ' · ' + g.ico + ' ' + esc(g.nome) : ''}</span>`;
};
function setorEscolher(k) {
  if (!$('eSetor')) return;
  $('eSetor').value = k;
  if ($('eRecBox')) {
    const e = root.empresas.find(x => x.id === $('eRecBox').dataset.id);
    $('eRecBox').innerHTML = recursosHtml(k, e && setorEmp(e) === k ? e : null);
  }
  document.querySelectorAll('.setopt').forEach(b => b.classList.toggle('on', b.dataset.k === k));
  const iv = $('eIntBox');
  if (iv) iv.style.display = k === 'servicos' ? '' : 'none';
  segUi();
}
function empCard(e) {
  return `<div class="empcard">${e.logo ? `<div class="elogo" style="background-image:url('${e.logo}')"></div>` : ''}<div class="n">${esc(e.nome || '—')}</div>
   <div class="kv kvcol"><span>Setor de atuação</span><span>${setorTag(e)}</span></div>
   ${docEmp(e) ? `<div class="kv"><span>${docEmp(e).tipo}</span><span>${esc(docEmp(e).num)}</span></div>` : ''}
   ${e.proprietario ? `<div class="kv"><span>Proprietário</span><span>${esc(e.proprietario)}</span></div>` : ''}
   ${enderecoCompleto(e) ? `<div class="kv"><span>Endereço</span><span>${esc(enderecoCompleto(e))}</span></div>` : ''}
   ${e.telefone ? `<div class="kv"><span>Telefone</span><span>${esc(fmtTel(e.telefone))}</span></div>` : ''}
   ${e.email ? `<div class="kv"><span>E-mail</span><span>${esc(e.email)}</span></div>` : ''}
   <div class="kv"><span>Licença</span><span>${licDot(e)}${licTexto(e)}</span></div></div>`;
}
