/* ================= NAVEGAÇÃO ================= */
const VIEWS = [
  ['inicio', 'Início', 'home'],
  ['clientes', 'Clientes', 'users'],
  ['agenda', 'Agenda', 'cal'],
  ['orcamentos', 'Orçam.', 'doc'],
  ['servicos', 'Serviços', 'tool'],
  ['receber', 'Receber', 'money'],
  ['produtos', 'Produtos', 'box'],
  ['manut', 'Manut.', 'bell'],
  ['relatorios', 'Relatórios', 'chart']
];
const viewsServ = () =>
  ehTransporte()
    ? trViews()
    : VIEWS.map(v =>
        v[0] === 'clientes' && ehAcademia()
          ? ['clientes', 'Alunos', 'users']
          : v[0] === 'manut' && ehAcademia()
            ? ['mensal', 'Mensal.', 'money']
            : v[0] === 'orcamentos' && ehAcademia()
              ? ['treinos', 'Treinos', 'gym']
              : v[0] === 'produtos' && !recOn('produtos')
                ? ['produtos', 'Mão obra', 'tool']
                : v
      )
        .filter(v => v[0] !== 'receber' || (!ehAcademia() && (svTemProm() || ehOficina()) && pode('financeiro')))
        .flatMap(v =>
          v[0] === 'relatorios' && typeof nfseOn === 'function' && nfseOn() ? [['fiscal', 'Fiscal', 'nota'], v] : [v]
        );
const TITLES = {
  fretes: 'Fretes',
  frota: 'Frota',
  motoristas: 'Motoristas',
  receber: 'Promissórias a receber',
  treinos: 'Treinos',
  mensal: 'Mensalidades',
  inicio: 'MEPRO APP',
  clientes: 'Clientes',
  agenda: 'Agenda',
  orcamentos: 'Orçamentos',
  servicos: 'Serviços',
  produtos: 'Produtos',
  manut: 'Próximas manutenções',
  relatorios: 'Relatórios',
  fiscal: 'Fiscal · NFS-e'
};
const st = {
  view: 'inicio',
  q: {},
  f: { agenda: 'proximos', orcamentos: 'todos', manut: 'alerta', servicos: 'todos' }
};
function go(v) {
  if (v !== 'inicio' && empAtual && !viewOn(v)) {
    recGuard(v);
    v = 'inicio';
  }
  st.view = v;
  try {
    history.replaceState(null, '', '#' + v);
  } catch (e) {}
  render();
  window.scrollTo(0, 0);
}
function renderNav() {
  const alert = manutencoes().filter(m => m.status !== 'emdia' && !m.agendado).length,
    vPr = svTemProm() ? parcelasServ().filter(p => p.i >= 0 && p.venc < today()).length : 0;
  const V = viewsOn(viewsServ());
  $('nav').innerHTML = V.map(
    ([k, l, i]) =>
      `<button class="${st.view === k ? 'on' : ''}" onclick="go('${k}')">${ic(i)}${l}${k === 'manut' && alert ? `<span class="dot">${alert}</span>` : ''}${k === 'receber' && vPr ? `<span class="dot">${vPr}</span>` : ''}</button>`
  ).join('');
  $('nav').classList.toggle('n8', V.length > 7);
  $('nav').classList.toggle('n10', V.length > 9);
  $('nav').style.display = V.length > 1 ? '' : 'none';
}
function render() {
  if (typeof checarHist === 'function') checarHist();
  notifDeb();
  if (!st.user) return;
  atualizarFotoTopo();
  if (typeof supIniciar === 'function') supIniciar();
  if (typeof aplicarCorApp === 'function') aplicarCorApp();
  if (!nuvem.baseOk) {
    $('main').innerHTML = carregando('Conectando à nuvem…');
    $('nav').innerHTML = '';
    $('fab').style.display = 'none';
    return;
  }
  if (!st.user.principal) {
    const f = userFromSess({ id: st.user.id });
    if (!f) {
      encerrar('Seu acesso foi removido ou desativado.');
      return;
    }
    st.user = f;
  }
  if (empAtual && !root.empresas.some(e => e.id === empAtual)) escolherEmpresaInicial();
  if (!empAtual && root.empresas.length) escolherEmpresaInicial();
  const M = isMaster();
  $('htt').classList.toggle('sw', M);
  hdrLogo();
  isolarEmpresa();
  sincronizarAcesso();
  if (empAtual && !acessoLiberado()) {
    $('ttl').textContent = emp().nome || 'MEPRO APP';
    $('hemp').textContent = docTxt(emp());
    $('nav').innerHTML = '';
    $('fab').style.display = 'none';
    $('main').innerHTML = vLicencaBloqueada();
    return;
  }
  if (!empAtual) {
    $('ttl').textContent = 'MEPRO APP';
    $('hemp').textContent = '';
    $('nav').innerHTML = '';
    $('fab').style.display = 'none';
    $('main').innerHTML = vSemEmpresa();
    return;
  }
  if (!viewOn(st.view)) st.view = 'inicio';
  if ((st.view === 'mensal' || st.view === 'treinos') && !ehAcademia()) st.view = 'inicio';
  if (['fretes', 'frota', 'motoristas'].includes(st.view) && !ehTransporte()) st.view = 'inicio';
  if (ehTransporte() && ['agenda', 'orcamentos', 'servicos', 'produtos', 'manut', 'receber'].includes(st.view))
    st.view = 'inicio';
  if (st.view === 'receber' && setorEmp(emp()) === 'servicos' && ehAcademia()) st.view = 'inicio';
  if (st.view === 'fiscal' && (ehTransporte() || typeof nfseOn !== 'function' || !nfseOn())) st.view = 'inicio';
  if (setorEmp(emp()) === 'escolar') {
    renderEscolar(M);
    return;
  }
  if (setorEmp(emp()) === 'vendas') {
    renderVendas(M);
    return;
  }
  $('ttl').textContent =
    st.view === 'inicio'
      ? emp().nome || 'MEPRO APP'
      : st.view === 'produtos' && !recOn('produtos')
        ? 'Serviços'
        : st.view === 'clientes' && ehAcademia()
          ? 'Alunos'
          : TITLES[st.view];
  $('hemp').textContent =
    st.view === 'inicio'
      ? M
        ? root.empresas.length > 1
          ? 'Trocar empresa ▾'
          : 'Empresas ▾'
        : docTxt(emp())
      : emp().nome + (M ? ' ▾' : '');
  renderNav();
  $('fab').style.display =
    st.view === 'inicio' ||
    st.view === 'manut' ||
    st.view === 'receber' ||
    st.view === 'relatorios' ||
    st.view === 'fiscal' ||
    !pode(['mensal', 'treinos', 'fretes', 'frota', 'motoristas'].includes(st.view) ? 'servicos' : st.view)
      ? 'none'
      : 'grid';
  if (nuvem.carregando) {
    renderNav();
    $('main').innerHTML = carregando('Carregando dados da empresa…');
    return;
  }
  $('main').innerHTML = {
    inicio: vInicio,
    clientes: vClientes,
    agenda: vAgenda,
    orcamentos: vOrcamentos,
    servicos: vServicos,
    produtos: vProdutos,
    manut: vManut,
    relatorios: vRelatorios,
    mensal: vMensal,
    treinos: vTreinos,
    receber: vReceberSv,
    fiscal: vFiscal,
    fretes: vFretes,
    frota: vFrota,
    motoristas: vMotoristas
  }[st.view]();
}
function fabAction() {
  if (setorEmp(emp()) === 'escolar') return fabEscolar();
  if (setorEmp(emp()) === 'vendas') return fabVendas();
  ({
    clientes: () => formCliente(),
    agenda: () => formAgenda(),
    orcamentos: () => formOrc(),
    servicos: () => formServico(),
    produtos: () =>
      (st.f.catalogo === 'mao' || !recOn('produtos')) && recOn('maoobra') ? formMaoObra() : formProduto(),
    mensal: () => (st.f.mensal === 'planos' ? formPlano() : formMensal()),
    treinos: () => formTreino(),
    fretes: () => formFrete(),
    frota: () => formVeic(),
    motoristas: () => formMot()
  })[st.view]?.();
}
function searchBox(view, ph) {
  return (
    (st.q[view] && typeof histLink === 'function' ? histLink() : '') +
    `<input class="search" placeholder="${ph}" value="${esc(st.q[view] || '')}" oninput="st.q['${view}']=this.value;clearTimeout(window._sq);window._sq=setTimeout(()=>{const p=this.selectionStart;render();const s=document.querySelector('.search');s.focus();s.setSelectionRange(p,p)},250)">`
  );
}
function chips(view, opts) {
  return `<div class="chips">${opts.map(([k, l]) => `<button class="chip ${st.f[view] === k ? 'on' : ''}" onclick="st.f['${view}']='${k}';render()">${l}</button>`).join('')}</div>`;
}
const match = (q, ...f) => !q || f.join(' ').toLowerCase().includes(q.toLowerCase());
const empty = (icon, msg, btn = '') => `<div class="empty">${ic(icon)}<div>${msg}</div>${btn}</div>`;
