/* ================= VENDAS: PRODUTOS, VENDAS, PROMISSÓRIAS E RELATÓRIO ================= */
const nv = x => (typeof x === 'number' ? x : num(x)); // número já gravado ou texto digitado (1.234,56)
const VIEWS_VEN = [
  ['inicio', 'Início', 'home'],
  ['clientes', 'Clientes', 'users'],
  ['produtos', 'Produtos', 'box'],
  ['vendas', 'Vendas', 'tool'],
  ['receber', 'A receber', 'bell'],
  ['relatorios', 'Relatórios', 'chart']
];
const TITLES_VEN = {
  inicio: '',
  clientes: 'Clientes',
  produtos: 'Produtos',
  vendas: 'Vendas',
  receber: 'Promissórias a receber',
  relatorios: 'Relatório de vendas'
};
const FORMAS_VEN = FORMAS_PAG.concat([['promissoria', 'Promissória (crediário)']]);
const formaVenNome = k => (FORMAS_VEN.find(f => f[0] === k) || [])[1] || '';
const VEN_ST = { pedido: ['Em aberto', 'warn'], concluida: ['Concluída', 'ok'], cancelada: ['Cancelada', ''] };
const UNIDADES = ['un', 'cx', 'pct', 'kg', 'g', 'm', 'm²', 'l', 'par', 'kit'];
const prod = id => (db.produtos || []).find(p => p.id === id);
/* código interno do produto: 3 letras + 4 números (ex.: KXT-4821), único na empresa, gerado ao salvar */
function novoCodInt() {
  const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ',
    usados = new Set((db.produtos || []).map(p => p.codInterno).filter(Boolean));
  let c;
  do {
    c =
      Array.from({ length: 3 }, () => L[Math.floor(Math.random() * L.length)]).join('') +
      '-' +
      String(Math.floor(Math.random() * 10000)).padStart(4, '0');
  } while (usados.has(c));
  return c;
}
function garantirCodInt() {
  let n = 0;
  (db.produtos || []).forEach(p => {
    if (!p.codInterno) {
      p.codInterno = novoCodInt();
      n++;
    }
  });
  if (n) setTimeout(save, 0);
  return n;
}
const totalVenda = v => Math.max(0, (v.itens || []).reduce((a, i) => a + nv(i.qtd) * nv(i.valor), 0) - nv(v.desconto));
function renderVendas(M) {
  const VV = viewsOn(VIEWS_VEN);
  if (!VV.some(v => v[0] === st.view)) st.view = 'inicio';
  $('ttl').textContent = st.view === 'inicio' ? emp().nome || 'MEPRO APP' : TITLES_VEN[st.view];
  $('hemp').textContent =
    st.view === 'inicio'
      ? M
        ? root.empresas.length > 1
          ? 'Trocar empresa ▾'
          : 'Empresas ▾'
        : SETORES.vendas.nome
      : emp().nome + (M ? ' ▾' : '');
  const venc = parcelasAbertas().filter(p => p.venc < today()).length;
  $('nav').classList.remove('n8');
  $('nav').style.display = VV.length > 1 ? '' : 'none';
  $('nav').innerHTML = VV.map(
    ([k, l, i]) =>
      `<button class="${st.view === k ? 'on' : ''}" onclick="go('${k}')">${ic(i)}${l}${k === 'receber' && venc ? `<span class="dot">${venc}</span>` : ''}</button>`
  ).join('');
  $('fab').style.display = ['clientes', 'produtos', 'vendas'].includes(st.view) ? 'grid' : 'none';
  if (nuvem.carregando) {
    $('main').innerHTML = carregando('Carregando dados…');
    return;
  }
  $('main').innerHTML = {
    inicio: vVenInicio,
    clientes: vClientes,
    produtos: vProdutos,
    vendas: vVendas,
    receber: vReceber,
    relatorios: vRelVendas
  }[st.view]();
}
function fabVendas() {
  ({ clientes: () => formCliente(), produtos: () => formProduto(), vendas: () => formVenda() })[st.view]?.();
}

/* ---- contas a receber (promissórias + vendas não pagas) ---- */
function parcelasAbertas(incluirPagas) {
  const out = [];
  (db.vendas || [])
    .filter(v => v.status === 'concluida')
    .forEach(v => {
      if (v.formaPag === 'promissoria')
        (v.parcelas || []).forEach((p, i) => {
          if (incluirPagas || !p.pago)
            out.push({
              v,
              i,
              n: i + 1,
              tot: v.parcelas.length,
              venc: p.venc,
              valor: nv(p.valor),
              pago: !!p.pago,
              pagoEm: p.pagoEm || ''
            });
        });
      else if (!v.pago || incluirPagas)
        out.push({
          v,
          i: -1,
          n: 1,
          tot: 1,
          venc: v.data,
          valor: totalVenda(v),
          pago: !!v.pago,
          pagoEm: v.pagoEm || ''
        });
    });
  return out.sort((a, b) => a.venc.localeCompare(b.venc));
}
function recebimentos(P) {
  // dinheiro que entrou no período (entradas de promissória, parcelas pagas, vendas pagas)
  const out = [];
  (db.vendas || [])
    .filter(v => v.status === 'concluida')
    .forEach(v => {
      if (v.formaPag === 'promissoria') {
        if (nv(v.entrada) > 0 && inR(v.data, P)) out.push({ d: v.data, v, valor: nv(v.entrada), t: 'Entrada' });
        (v.parcelas || []).forEach((p, i) => {
          if (p.pago && inR(p.pagoEm, P))
            out.push({ d: p.pagoEm, v, valor: nv(p.valor), t: `Parcela ${i + 1}/${v.parcelas.length}` });
        });
      } else if (v.pago && inR(v.pagoEm || v.data, P))
        out.push({ d: v.pagoEm || v.data, v, valor: totalVenda(v), t: formaVenNome(v.formaPag) || 'Pagamento' });
    });
  return out.sort((a, b) => b.d.localeCompare(a.d));
}
const situParc = p =>
  p.pago
    ? ['Recebida', 'ok']
    : p.venc < today()
      ? ['Vencida', 'bad']
      : p.venc === today()
        ? ['Vence hoje', 'warn']
        : ['A vencer', 'pri'];

/* ---- início ---- */
function vVenInicio() {
  const t = today(),
    mes = t.slice(0, 7),
    fin = pode('financeiro') && recOn('relatorios');
  const vs = (db.vendas || []).filter(v => v.status === 'concluida');
  const hoje = vs.filter(v => v.data === t),
    doMes = vs.filter(v => v.data.startsWith(mes));
  const ab = parcelasAbertas(),
    vencidas = ab.filter(p => p.venc < t),
    prox = ab.filter(p => p.venc >= t && diffDays(t, p.venc) <= 7);
  const pedidos = (db.vendas || []).filter(v => v.status === 'pedido');
  const qb = [
    ['vendas', `<button onclick="formVenda()">${ic('plus')}Nova venda</button>`],
    ['clientes', `<button onclick="formCliente()">${ic('users')}Cliente</button>`],
    ['produtos', `<button onclick="formProduto()">${ic('doc')}Produto</button>`]
  ].filter(x => recOn(x[0]));
  let h = qb.length
    ? `<div class="quick" style="grid-template-columns:repeat(${qb.length},1fr)">${qb.map(x => x[1]).join('')}</div>`
    : '';
  if (!(db.produtos || []).length)
    h += `<div class="card"><b>Bem-vindo ao MEPRO APP!</b><div class="hint" style="font-size:14px;margin-top:4px">Cadastre seus produtos e clientes para começar a registrar vendas.</div><div class="btns"><button class="btn" onclick="formProduto()">Cadastrar produto</button>${isMaster() ? '<button class="btn sec" onclick="exemploVendas()">Dados de exemplo</button>' : ''}</div></div>`;
  h += `<div class="stats">${
    fin
      ? `<div class="stat ok" onclick="go('relatorios')"><div class="n" style="font-size:19px;padding:3px 0 2px">${money(soma(hoje, totalVenda))}</div><div class="l">Vendas hoje (${hoje.length})</div></div>
   <div class="stat" onclick="go('relatorios')"><div class="n" style="font-size:19px;padding:3px 0 2px">${money(soma(doMes, totalVenda))}</div><div class="l">Vendas no mês (${doMes.length})</div></div>
   <div class="stat ${vencidas.length ? 'bad' : ''}" onclick="st.f.receber='vencidas';go('receber')"><div class="n">${vencidas.length}</div><div class="l">Promissórias vencidas</div></div>
   <div class="stat" onclick="st.f.receber='abertas';go('receber')"><div class="n" style="font-size:19px;padding:3px 0 2px">${money(soma(ab, p => p.valor))}</div><div class="l">Total a receber</div></div>`
      : `<div class="stat" onclick="go('vendas')"><div class="n">${hoje.length}</div><div class="l">Vendas hoje</div></div><div class="stat" onclick="st.f.vendas='pedido';go('vendas')"><div class="n">${pedidos.length}</div><div class="l">Vendas em aberto</div></div>`
  }</div>`;
  if (pedidos.length) h += `<h2>Vendas em aberto</h2>` + pedidos.slice(0, 5).map(itemVenda).join('');
  if (fin && recOn('receber') && (vencidas.length || prox.length))
    h +=
      `<h2>Promissórias ${vencidas.length ? 'vencidas e ' : ''}vencendo em 7 dias</h2>` +
      [...vencidas, ...prox].slice(0, 8).map(itemParcela).join('');
  const ult = vs
    .slice()
    .sort((a, b) => (b.criado || 0) - (a.criado || 0))
    .slice(0, 5);
  if (ult.length) h += `<h2>Últimas vendas</h2>` + ult.map(itemVenda).join('');
  const est = (db.produtos || []).filter(p => p.estoqueOn && nv(p.estoque) <= nv(p.estoqueMin || 0));
  if (est.length && recOn('produtos')) h += `<h2>Estoque baixo</h2>` + est.slice(0, 6).map(itemProduto).join('');
  return h;
}

/* ---- produtos ---- */
/* ---- situação do estoque ---- */
function estSit(p) {
  if (!p || !p.estoqueOn) return null;
  const e = nv(p.estoque),
    m = nv(p.estoqueMin || 0);
  return e <= 0 ? 'zero' : e <= m ? 'baixo' : 'ok';
}
const EST_TXT = { zero: ['⛔ Sem estoque', 'bad'], baixo: ['⚠️ Estoque baixo', 'warn'], ok: ['Em estoque', 'ok'] };
function estBarra(p) {
  const e = Math.max(0, nv(p.estoque)),
    m = nv(p.estoqueMin || 0),
    ref = Math.max(m * 3, e, 1),
    w = Math.min(100, (e / ref) * 100),
    mk = m > 0 ? Math.min(100, (m / ref) * 100) : null,
    sit = estSit(p);
  return `<div class="estbar ${sit}" title="Estoque ${fmtQtd(e)} · mínimo ${fmtQtd(m)}"><i style="width:${w}%"></i>${mk !== null ? `<b style="left:${mk}%"></b>` : ''}</div>`;
}
function prodAv(p, sit) {
  return `<div class="pav" ${p.foto ? `style="background-image:url('${p.foto}')"` : ''}>${p.foto ? '' : esc(initials(p.nome))}${sit === 'zero' || sit === 'baixo' ? `<span class="pselo ${sit}">${sit === 'zero' ? '⛔' : '⚠️'}</span>` : ''}</div>`;
}
function itemProduto(p) {
  const sit = estSit(p),
    un = esc(p.unidade || 'un'),
    fin = pode('financeiro'),
    temCusto = nv(p.custo) > 0 && fin;
  const meta = [
    p.codInterno ? '<span class="codint">' + esc(p.codInterno) + '</span>' : '',
    p.codigo ? 'Cód. ' + esc(p.codigo) : '',
    p.categoria ? esc(p.categoria) : ''
  ]
    .filter(Boolean)
    .join(' · ');
  const chipsP = [
    p.ativo === false ? '<span class="tag">Inativo</span>' : '',
    typeof catOn === 'function' && catOn() && p.ativo !== false && catMarcado(p)
      ? '<span class="tag">🛍️ Catálogo</span>'
      : '',
    temCusto
      ? `<span class="pchip">Custo <b>${money(p.custo)}</b></span><span class="pchip">Venda <b>${money(p.preco)}</b></span><span class="pchip ok">Margem <b>+${pct((nv(p.preco) / nv(p.custo) - 1) * 100)}%</b></span>`
      : ''
  ]
    .filter(Boolean)
    .join('');
  return `<div class="pcard ${sit === 'zero' || sit === 'baixo' ? 'est' + sit : ''}" onclick="formProduto('${p.id}')">
   <div class="ptop">${prodAv(p, sit)}<div class="pinfo"><div class="pnome">${esc(p.nome)}</div>${meta ? `<div class="pmeta">${meta}</div>` : ''}</div>
    <div class="ppreco"><b>${money(p.preco)}</b><small>venda · por ${un}</small></div></div>
   ${p.estoqueOn || chipsP ? `<div class="pbot">${p.estoqueOn ? `<div class="pestl"><span>Estoque: <b class="${sit}">${fmtQtd(p.estoque)} ${un}</b>${sit && sit !== 'ok' ? ` <span class="tag ${EST_TXT[sit][1]}" style="margin-left:4px">${EST_TXT[sit][0]}</span>` : ''}</span>${nv(p.estoqueMin) > 0 ? `<span class="pmin">mínimo ${fmtQtd(p.estoqueMin)} ${un}</span>` : ''}</div>${estBarra(p)}` : ''}${chipsP ? `<div class="pchips">${chipsP}</div>` : ''}</div>` : ''}
  </div>`;
}
function vProdutos() {
  const servs = setorEmp(emp()) === 'servicos';
  const seg =
    servs && recOn('maoobra') && recOn('produtos')
      ? `<div class="segcat"><button class="${st.f.catalogo !== 'mao' ? 'on' : ''}" onclick="st.f.catalogo='prod';render()">📦 Produtos (${(db.produtos || []).length})</button><button class="${st.f.catalogo === 'mao' ? 'on' : ''}" onclick="st.f.catalogo='mao';render()">🛠️ Serviços (${(db.maoobra || []).length})</button></div>`
      : '';
  if (servs && !recOn('produtos')) return vMaoObra();
  if (servs && st.f.catalogo === 'mao' && recOn('maoobra')) return seg + vMaoObra();
  return seg + vProdutosLista();
}
function vProdutosLista() {
  garantirCodInt();
  const q = st.q.produtos || '',
    f = st.f.produtos || 'todos';
  const base = (db.produtos || []).filter(p => match(q, p.nome, p.codigo, p.codInterno, p.categoria));
  const zero = base.filter(p => estSit(p) === 'zero'),
    baixo = base.filter(p => estSit(p) === 'baixo');
  let h =
    (typeof catCardHtml === 'function' ? catCardHtml() : '') +
    searchBox('produtos', 'Buscar por nome, código, código interno ou categoria');
  if (ehOficina() && pode('produtos'))
    h += `<button class="btn sec w" style="margin:0 0 10px" onclick="importarRetifica()">📋 Importar produtos de retífica de cabeçote (preços de exemplo)</button>`;
  if (zero.length || baixo.length)
    h += `<div class="estalerta" onclick="st.f.produtos='alerta';render()"><div class="ei">📦</div><div class="b"><b>${zero.length + baixo.length} produto${zero.length + baixo.length === 1 ? ' precisa' : 's precisam'} de reposição</b><div>${[zero.length ? `<span class="tag bad">⛔ ${zero.length} sem estoque</span>` : '', baixo.length ? `<span class="tag warn">⚠️ ${baixo.length} com estoque baixo</span>` : ''].filter(Boolean).join(' ')}</div></div><span class="ev">ver ›</span></div>`;
  const disp = base.filter(p => estSit(p) !== 'zero');
  h += chips('produtos', [
    ['todos', `Produtos disponíveis (${disp.length})`],
    ['alerta', `Repor estoque (${zero.length + baixo.length})`],
    ['zero', `Sem estoque (${zero.length})`]
  ]);
  const ord = (a, b) => a.nome.localeCompare(b.nome);
  if (!base.length)
    return (
      h +
      empty(
        'doc',
        q ? 'Nenhum produto encontrado.' : 'Nenhum produto cadastrado.',
        q ? '' : `<br><button class="btn" onclick="formProduto()">Cadastrar produto</button>`
      )
    );
  if (f === 'zero')
    return (
      h + (zero.length ? zero.sort(ord).map(itemProduto).join('') : empty('doc', 'Nenhum produto sem estoque. 👍'))
    );
  if (f === 'alerta')
    return (
      h +
      (zero.length + baixo.length
        ? [...zero.sort(ord), ...baixo.sort(ord)].map(itemProduto).join('')
        : empty('doc', 'Nenhum produto precisa de reposição. 👍'))
    );
  // "Produtos disponíveis": só quem tem estoque (> 0) ou não controla estoque; os de estoque baixo vêm primeiro
  if (!disp.length) return h + empty('doc', 'Nenhum produto com estoque disponível.');
  const resto = disp.filter(p => estSit(p) !== 'baixo').sort(ord);
  if (baixo.length)
    h +=
      `<div class="dgroup" style="color:#b26a00">Estoque baixo · ${baixo.length}</div>` +
      baixo.sort(ord).map(itemProduto).join('') +
      (resto.length ? `<div class="dgroup">Demais produtos · ${resto.length}</div>` : '');
  return h + resto.map(itemProduto).join('');
}
function formProduto(id) {
  if (!recGuard('produtos')) return;
  const p = id ? prod(id) : { unidade: 'un', ativo: true };
  const cats = [...new Set((db.produtos || []).map(x => x.categoria).filter(Boolean))];
  prFoto = p.foto || '';
  openSheet(
    id ? 'Editar produto' : 'Novo produto',
    `
  <div class="pfoto"><button type="button" class="pfbox" id="prFotoBox" onclick="$('prodFotoIn').click()" aria-label="Escolher foto do produto"></button>
   <div><b style="font-size:14px">Foto do produto</b><div class="hint" style="margin:2px 0 6px">Aparece na lista de produtos e na tela de venda.</div>
   <button type="button" class="btn sec" style="padding:7px 12px;font-size:13px" onclick="$('prodFotoIn').click()">📷 ${p.foto ? 'Trocar foto' : 'Adicionar foto'}</button> <button type="button" class="mutlink" id="prFotoDel" style="display:${p.foto ? '' : 'none'}" onclick="prFoto='';prFotoUi()">Remover</button></div></div>
  <div class="codintbox">🔖 Código interno: ${p.codInterno ? `<b>${esc(p.codInterno)}</b>` : '<span style="color:var(--mut)">gerado automaticamente ao salvar</span>'}</div>
  <label>Nome do produto *</label><input class="in" id="prNome" value="${esc(p.nome)}" placeholder="Ex: Ventilador de teto 3 pás">
  <div class="row"><div><label>Código</label><input class="in" id="prCod" value="${esc(p.codigo)}" placeholder="SKU / código de barras"></div>
  <div><label>Unidade</label><select class="in" id="prUn">${UNIDADES.map(u => `<option ${u === (p.unidade || 'un') ? 'selected' : ''}>${u}</option>`).join('')}</select></div></div>
  <label>Categoria</label><input class="in" id="prCat" list="prCats" value="${esc(p.categoria)}" placeholder="Ex: Eletrônicos"><datalist id="prCats">${cats.map(c => `<option value="${esc(c)}">`).join('')}</datalist>
  <div class="card precos">
   <label class="check" style="margin-top:0"><input type="checkbox" id="prMargOn" ${(id ? p.margemAuto !== false : margemAutoPadrao()) ? 'checked' : ''} onchange="prMgUi();prCalc('preco')"> Calcular o preço de venda pela margem</label>
   <div class="row"><div><label>Preço de custo (R$)</label><input class="in" id="prCusto" inputmode="decimal" value="${p.custo ? moneyIn(p.custo) : ''}" placeholder="0,00" oninput="prCalc('custo')"></div>
   <div><label id="prMargLb">Margem de lucro (%)</label><input class="in" id="prMarg" inputmode="decimal" value="${String(id && p.margem !== undefined ? p.margem : margemPadrao()).replace('.', ',')}" oninput="prCalc('margem')"></div></div>
   <label>Preço de venda (R$) *</label><input class="in pvenda" id="prPreco" inputmode="decimal" value="${p.preco !== undefined ? moneyIn(p.preco) : ''}" placeholder="0,00" oninput="prCalc('preco')">
   <div class="hint" id="prInfo" style="margin:6px 0 0"></div>
  </div>
  <label class="check"><input type="checkbox" id="prEstOn" ${p.estoqueOn ? 'checked' : ''} onchange="$('prEstBox').style.display=this.checked?'':'none'"> Controlar estoque</label>
  <div id="prEstBox" class="row" style="display:${p.estoqueOn ? '' : 'none'}"><div><label>Estoque atual</label><input class="in" id="prEst" inputmode="decimal" value="${p.estoque ?? ''}"></div><div><label>Estoque mínimo</label><input class="in" id="prEstMin" inputmode="decimal" value="${p.estoqueMin ?? ''}"></div></div>
 ${
   typeof catOn === 'function' && catOn()
     ? `<label>Descrição para o catálogo online</label><textarea class="in" id="prDesc" rows="2" maxlength="400" placeholder="Ex: 110V, 3 velocidades, garantia de 1 ano">${esc(p.descricao || '')}</textarea>
  <label class="check"><input type="checkbox" id="prCatOn" ${catMarcado(p) ? 'checked' : ''}> 🛍️ Mostrar no catálogo online</label>`
     : ''
 }
 ${id ? `<label class="check"><input type="checkbox" id="prAtivo" ${p.ativo !== false ? 'checked' : ''}> Produto ativo (aparece nas vendas)</label>` : ''}
  <div class="btns"><button class="btn full" onclick="saveProduto('${id || ''}')">${ic('check')}Salvar produto</button>
  ${id && pode('excluir') ? `<button class="btn ghost full" onclick="delProduto('${id}')">${ic('trash')}Excluir produto</button>` : ''}</div>`
  );
  prMgUi();
  prCalc('preco');
  prFotoUi();
}
let prFoto = '';
function prFotoUi() {
  const b = $('prFotoBox');
  if (!b) return;
  b.style.backgroundImage = prFoto ? `url('${prFoto}')` : '';
  b.innerHTML = prFoto ? '' : '<span>📷</span>';
  $('prFotoDel').style.display = prFoto ? '' : 'none';
}
function prodFotoSel(inp) {
  const f = inp.files && inp.files[0];
  inp.value = '';
  if (!f) return;
  if (!/^image\//.test(f.type)) {
    toast('Escolha uma imagem (foto)');
    return;
  }
  const url = URL.createObjectURL(f),
    img = new Image();
  img.onload = () => {
    const S = 240,
      c = document.createElement('canvas');
    c.width = c.height = S;
    const k = Math.min(img.width, img.height),
      g = c.getContext('2d');
    g.fillStyle = '#fff';
    g.fillRect(0, 0, S, S);
    g.drawImage(img, (img.width - k) / 2, (img.height - k) / 2, k, k, 0, 0, S, S);
    URL.revokeObjectURL(url);
    prFoto = c.toDataURL('image/jpeg', 0.8);
    prFotoUi();
    toast('Foto pronta – salve o produto');
  };
  img.onerror = () => {
    URL.revokeObjectURL(url);
    toast('Não foi possível abrir esta imagem');
  };
  img.src = url;
}
/* ---- margem de lucro (markup sobre o custo): venda = custo × (1 + margem/100) ---- */
const margemPadrao = () => (db.config.margemPadrao !== undefined ? +db.config.margemPadrao : 30);
const moneyIn = v => (Math.round(nv(v) * 100) / 100).toFixed(2).replace('.', ',');
const pct = v => (Math.round(v * 10) / 10).toString().replace('.', ',');
const margemAutoPadrao = () => db.config.margemAuto !== false;
const prMargAuto = () => !$('prMargOn') || $('prMargOn').checked;
function prMgUi() {
  const on = prMargAuto(),
    m = $('prMarg');
  if (!m) return;
  m.readOnly = !on;
  m.style.background = on ? '' : 'var(--bg2,#f1f3f8)';
  $('prMargLb').textContent = on ? 'Margem de lucro (%)' : 'Margem calculada (%)';
}
function prCalc(origem) {
  const c = nv(val('prCusto')),
    m = nv(val('prMarg')),
    pv = nv(val('prPreco'));
  if (!prMargAuto()) {
    $('prMarg').value = c > 0 && pv > 0 ? pct((pv / c - 1) * 100) : '';
    prInfo();
    return;
  }
  if ((origem === 'custo' || origem === 'margem') && c > 0) $('prPreco').value = moneyIn(c * (1 + m / 100));
  else if (origem === 'preco' && c > 0 && pv > 0) $('prMarg').value = pct((pv / c - 1) * 100);
  prInfo();
}
function prInfo() {
  const el = $('prInfo');
  if (!el) return;
  const c = nv(val('prCusto')),
    pv = nv(val('prPreco'));
  if (!(c > 0) || !(pv > 0)) {
    el.innerHTML =
      c > 0
        ? ''
        : prMargAuto()
          ? 'Informe o preço de custo para o app calcular o preço de venda com a margem.'
          : 'Informe o preço de custo e o preço de venda para ver a margem de lucro.';
    return;
  }
  const luc = pv - c;
  el.innerHTML =
    (prMargAuto()
      ? ''
      : `Margem de lucro: <b style="color:var(--${luc < 0 ? 'bad' : 'ok'})">${luc < 0 ? '' : '+'}${pct((pv / c - 1) * 100)}%</b> sobre o custo<br>`) +
    `Custo <b>${money(c)}</b> → Venda <b>${money(pv)}</b> · lucro de <b style="color:var(--${luc < 0 ? 'bad' : 'ok'})">${money(luc)}</b> por unidade (${pct((luc / pv) * 100)}% do preço de venda)`;
}
function abrirMargem() {
  if (!soGestor()) return;
  const com = (db.produtos || []).filter(p => nv(p.custo) > 0).length;
  openSheet(
    '💲 Margem de lucro dos produtos',
    `
  <div class="hint" style="margin:-4px 2px 10px">A margem é aplicada sobre o preço de custo: <b>preço de venda = custo + margem%</b>. Ex.: custo R$ 100,00 com 30% → venda R$ 130,00.</div>
  <label>Margem de lucro padrão (%)</label><input class="in" id="mgPad" inputmode="decimal" value="${pct(margemPadrao())}" oninput="mgEx()">
  <div class="card" id="mgEx" style="margin-top:8px;font-size:14px"></div>
  <div class="hint">Novos produtos já vêm com esta margem. No cadastro de cada produto você pode usar uma margem diferente.</div>
  <label class="check"><input type="checkbox" id="mgAuto" ${margemAutoPadrao() ? 'checked' : ''}> Cálculo automático do preço de venda ativado (novos produtos)</label>
  <div class="hint">Desativado: você digita custo e venda e o app mostra a margem obtida.</div>
  ${com ? `<label class="check"><input type="checkbox" id="mgAplicar"> Recalcular o preço de venda dos ${com} produto${com === 1 ? '' : 's'} que têm preço de custo</label>` : ''}
  <div class="btns"><button class="btn full" onclick="salvarMargem()">${ic('check')}Salvar</button></div>`
  );
  mgEx();
}
function mgEx() {
  const m = nv(val('mgPad'));
  $('mgEx').innerHTML = [50, 100, 250]
    .map(c => `<div class="rowl"><span>Custo ${money(c)}</span><b>Venda ${money(c * (1 + m / 100))}</b></div>`)
    .join('');
}
function salvarMargem() {
  if (!soGestor()) return;
  const m = nv(val('mgPad'));
  if (m < 0 || m > 1000) {
    toast('Informe uma margem entre 0 e 1000%');
    return;
  }
  db.config.margemPadrao = m;
  db.config.margemAuto = $('mgAuto').checked;
  let n = 0;
  if ($('mgAplicar') && $('mgAplicar').checked)
    (db.produtos || []).forEach(p => {
      if (nv(p.custo) > 0) {
        p.margem = m;
        p.preco = Math.round(nv(p.custo) * (1 + m / 100) * 100) / 100;
        n++;
      }
    });
  save();
  closeSheet();
  render();
  toast(`Margem padrão: ${pct(m)}%` + (n ? ` · ${n} preço${n === 1 ? '' : 's'} recalculado${n === 1 ? '' : 's'}` : ''));
}
function saveProduto(id) {
  if (!formEmpOk()) return;
  const d = {
    nome: val('prNome'),
    codigo: val('prCod'),
    unidade: val('prUn'),
    categoria: val('prCat'),
    preco: nv(val('prPreco')),
    custo: nv(val('prCusto')),
    margem: nv(val('prCusto')) > 0 && val('prMarg') !== '' ? nv(val('prMarg')) : undefined,
    margemAuto: prMargAuto(),
    estoqueOn: $('prEstOn').checked,
    estoque: nv(val('prEst')),
    estoqueMin: nv(val('prEstMin')),
    ativo: $('prAtivo') ? $('prAtivo').checked : true,
    foto: prFoto || ''
  };
  if ($('prDesc')) {
    d.descricao = val('prDesc');
    d.catalogo = $('prCatOn').checked;
  }
  if (!d.nome) {
    toast('Informe o nome do produto');
    return;
  }
  if (!(d.preco > 0)) {
    toast(
      d.custo > 0 && d.margemAuto
        ? 'Confira a margem de lucro'
        : d.custo > 0
          ? 'Informe o preço de venda'
          : 'Informe o preço de custo ou o preço de venda'
    );
    return;
  }
  if (d.margem === undefined) delete d.margem;
  if (
    d.codigo &&
    (db.produtos || []).some(p => p.id !== id && p.codigo && semAcento(p.codigo) === semAcento(d.codigo))
  ) {
    toast('Já existe um produto com este código');
    return;
  }
  if (d.custo > 0 && d.preco < d.custo && !saveProduto._ok) {
    askConfirm(
      'O preço de venda está abaixo do custo. Salvar assim mesmo?',
      () => {
        saveProduto._ok = true;
        saveProduto(id);
      },
      'Salvar'
    );
    return;
  }
  saveProduto._ok = false;
  db.produtos = db.produtos || [];
  let pr;
  if (id) {
    pr = prod(id);
    Object.assign(pr, d);
  } else {
    pr = Object.assign({ id: uid(), criado: Date.now() }, d);
    db.produtos.push(pr);
  }
  if (!pr.codInterno || (db.produtos || []).some(x => x !== pr && x.codInterno === pr.codInterno))
    pr.codInterno = novoCodInt();
  save();
  closeSheet();
  render();
  toast('Produto salvo · código ' + pr.codInterno);
}
/* oficina/retífica: 20 produtos de retífica de cabeçote [nome, unidade, custo, preço] */
const RET_PRODS = [
  ['Junta do cabeçote', 'un', 45, 85],
  ['Jogo de juntas do cabeçote (kit superior)', 'kit', 120, 210],
  ['Junta da tampa de válvulas', 'un', 18, 35],
  ['Retentor de válvula (jogo)', 'kit', 25, 50],
  ['Válvula de admissão', 'un', 35, 65],
  ['Válvula de escape', 'un', 40, 75],
  ['Guia de válvula', 'un', 12, 25],
  ['Sede de válvula', 'un', 18, 35],
  ['Mola de válvula', 'un', 10, 20],
  ['Prato da mola de válvula', 'un', 6, 12],
  ['Trava de válvula', 'par', 2, 5],
  ['Tucho hidráulico', 'un', 30, 60],
  ['Balancim', 'un', 28, 55],
  ['Eixo comando de válvulas', 'un', 380, 620],
  ['Retentor do comando de válvulas', 'un', 12, 25],
  ['Parafusos do cabeçote (jogo)', 'kit', 60, 110],
  ['Pasta de esmerilhar válvulas', 'un', 25, 45],
  ['Vela de ignição', 'un', 18, 35],
  ['Selos / bujões do cabeçote (jogo)', 'kit', 15, 30],
  ['Silicone de alta temperatura', 'un', 22, 40]
];
function importarRetifica() {
  askConfirm(
    'Cadastrar 20 produtos de retífica de cabeçote com preços de exemplo? Os que já existem (mesmo nome) não são alterados. Depois ajuste custo, preço e estoque em cada produto.',
    () => {
      db.produtos = db.produtos || [];
      let n = 0;
      RET_PRODS.forEach(([nome, unidade, custo, preco]) => {
        if (db.produtos.some(p => semAcento(p.nome) === semAcento(nome))) return;
        db.produtos.push({
          id: uid(),
          criado: Date.now(),
          nome,
          codigo: '',
          unidade,
          categoria: 'Retífica de cabeçote',
          preco,
          custo,
          margemAuto: false,
          estoqueOn: false,
          estoque: 0,
          estoqueMin: 0,
          ativo: true,
          foto: '',
          codInterno: novoCodInt()
        });
        n++;
      });
      save();
      st.f.catalogo = 'prod';
      render();
      toast(
        n
          ? `${n} produto${n === 1 ? '' : 's'} importado${n === 1 ? '' : 's'} · ajuste os preços`
          : 'Todos os produtos já estavam cadastrados'
      );
    },
    'Importar'
  );
}
function delProduto(id) {
  const n = (db.vendas || []).filter(v => (v.itens || []).some(i => i.produtoId === id)).length;
  askConfirm(
    n
      ? `Este produto aparece em ${n} venda(s). Excluir mesmo assim? As vendas mantêm a descrição.`
      : 'Excluir este produto?',
    () => {
      db.produtos = db.produtos.filter(p => p.id !== id);
      save();
      closeSheet();
      render();
    },
    'Excluir'
  );
}
