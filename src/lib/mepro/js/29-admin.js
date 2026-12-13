/* ================= PAINEL ADMINISTRATIVO (somente master) ================= */
const CICLOS = [
  [1, 'Mensal'],
  [3, 'Trimestral'],
  [6, 'Semestral'],
  [12, 'Anual']
];
const FORMAS_ASS = ['Pix', 'Dinheiro', 'Cartão de crédito', 'Cartão de débito', 'Boleto', 'Transferência'];
const cicloNome = m => (CICLOS.find(c => c[0] == m) || [0, m ? m + ' meses' : '—'])[1];
const admSt = { aba: 'empresas', f: 'todas', jan: 15, per: 'mes', q: '' };
function pagsEmp(e) {
  return ((e.licenca || {}).pagamentos || [])
    .slice()
    .sort((a, b) => (b.data || '').localeCompare(a.data || '') || (b.em || 0) - (a.em || 0));
}
function admSit(e) {
  const i = licInfo(e);
  if (i.status === 'ativa') return Object.assign(i, { k: i.dias <= admSt.jan ? 'avencer' : 'emdia' });
  if (i.status === 'vencida') return Object.assign(i, { k: 'vencida', atraso: -i.dias });
  return Object.assign(i, { k: i.status === 'suspensa' ? 'suspensa' : 'sem' });
}
const ADM_SIT = {
  emdia: ['Em dia', 'ok'],
  avencer: ['A vencer', 'warn'],
  vencida: ['Vencida', 'bad'],
  suspensa: ['Suspensa', 'bad'],
  sem: ['Sem licença', '']
};
function admPeriodo() {
  const t = today(),
    y = t.slice(0, 4),
    m = t.slice(0, 7);
  if (admSt.per === 'mes') return [m + '-01', t.slice(0, 8) + '31', 'este mês'];
  if (admSt.per === 'ant') {
    const a = addMonths(m + '-01', -1);
    return [a, a.slice(0, 8) + '31', 'mês passado'];
  }
  if (admSt.per === 'ano') return [y + '-01-01', y + '-12-31', 'este ano'];
  return ['0000', '9999', 'todo o período'];
}
function admPagamentos() {
  const [a, b] = admPeriodo();
  return root.empresas
    .flatMap(e => pagsEmp(e).map(p => Object.assign({}, p, { e })))
    .filter(p => p.data >= a && p.data <= b)
    .sort((x, y) => y.data.localeCompare(x.data));
}
function admDados() {
  const es = root.empresas.map(e => ({ e, s: admSit(e), pg: pagsEmp(e) }));
  const cnt = k => es.filter(x => x.s.k === k).length,
    ativas = es.filter(x => ['emdia', 'avencer'].includes(x.s.k));
  const mrr = soma(ativas, x => {
    const P = (x.e.licenca || {}).plano || {};
    return P.ciclo ? nv(P.valor) / P.ciclo : 0;
  });
  const aVencerV = soma(
    es.filter(x => x.s.k === 'avencer'),
    x => nv(((x.e.licenca || {}).plano || {}).valor)
  );
  const vencidoV = soma(
    es.filter(x => x.s.k === 'vencida'),
    x => nv(((x.e.licenca || {}).plano || {}).valor)
  );
  return { es, cnt, mrr, aVencerV, vencidoV, pags: admPagamentos() };
}
function abrirAdmin() {
  if (!soMaster()) return;
  openSheet(
    '📊 Painel administrativo',
    `<div class="hint" style="margin:-4px 2px 10px">Licenças e assinaturas de todas as empresas. Somente o administrador acessa esta tela.</div><div id="admBody"></div>`
  );
  admRender();
}
function admSet(k, v) {
  admSt[k] = v;
  admRender();
}
function admRender() {
  const b = $('admBody');
  if (!b || !isMaster()) return;
  const D = admDados(),
    [, , perL] = admPeriodo(),
    recebido = soma(D.pags, p => nv(p.valor));
  const ch = (k, opts) =>
    `<div class="chips" style="flex-wrap:wrap">${opts.map(([v, l]) => `<button class="chip ${admSt[k] == v ? 'on' : ''}" onclick="admSet('${k}',${typeof v === 'number' ? v : `'${v}'`})">${l}</button>`).join('')}</div>`;
  const nSup = typeof supNaoLidos === 'function' ? supNaoLidos() : 0;
  const kb = (l, v, cls, f) =>
    `<button class="kpi kpib${admSt.aba === 'empresas' && admSt.f === f ? ' on' : ''}" onclick="admSt.aba='empresas';admSet('f','${f}')"><div class="v ${cls}">${v}</div><div class="l">${l}</div></button>`;
  const tab = (k, l) => `<button class="${admSt.aba === k ? 'on' : ''}" onclick="admSet('aba','${k}')">${l}</button>`;
  let h = `<div class="admacts"><button class="btn sec" onclick="formEmpresa()">${ic('plus')}Nova empresa</button><button class="btn sec" onclick="abrirHelpdesk()">🎧 Suporte${nSup ? ` <span class="mbdg">${nSup}</span>` : ''}</button><button class="btn sec" onclick="exportarAdmin()">📊 Excel</button></div>
  <div class="mnut">Empresas <span>· toque para filtrar</span></div>
  <div class="kpis k4">${kb('Total', root.empresas.length, '', 'todas')}${kb('Em dia (pagas)', D.cnt('emdia'), 'pos', 'emdia')}${kb(`A vencer (${admSt.jan} dias)`, D.cnt('avencer'), D.cnt('avencer') ? 'warn' : '', 'avencer')}${kb('Vencidas', D.cnt('vencida'), D.cnt('vencida') ? 'neg' : '', 'vencida')}</div>
  ${D.cnt('suspensa') + D.cnt('sem') ? `<button class="mutlink" style="margin:-2px 2px 4px;font-weight:500" onclick="admSt.aba='empresas';admSet('f','inativas')">${D.cnt('suspensa')} suspensa${D.cnt('suspensa') === 1 ? '' : 's'} · ${D.cnt('sem')} sem licença ›</button>` : ''}
  <div class="mnut">Financeiro</div>
  <div class="kpis k4">${kpi('Recebido ' + perL, money(recebido), 'pos')}${kpi('Receita mensal recorrente', money(D.mrr))}${kpi('A receber (a vencer)', money(D.aVencerV))}${kpi('Em atraso (vencidas)', money(D.vencidoV), D.vencidoV ? 'neg' : '')}</div>
  ${typeof usoResumoHtml === 'function' ? usoResumoHtml() : ''}
  <div class="segc">${tab('empresas', 'Assinaturas')}${tab('pags', 'Pagamentos')}${tab('planos', '📋 Planos')}</div>`;
  if (admSt.aba === 'empresas') {
    h +=
      ch('f', [
        ['todas', 'Todas'],
        ['emdia', 'Em dia'],
        ['avencer', 'A vencer'],
        ['vencida', 'Vencidas'],
        ['inativas', 'Suspensas / sem licença']
      ]) +
      `<div class="admfil"><span>Avisar “a vencer” com</span><div class="chips">${[7, 15, 30].map(v => `<button class="chip ${admSt.jan == v ? 'on' : ''}" onclick="admSet('jan',${v})">${v} dias</button>`).join('')}</div></div>`;
    h += `<input class="in" placeholder="🔎 Buscar empresa ou proprietário" value="${esc(admSt.q)}" oninput="admSt.q=this.value;admLista()" style="margin-bottom:10px"><div id="admLista"></div>`;
  } else if (admSt.aba === 'planos') {
    h += admPlanosHtml();
  } else {
    h += ch('per', [
      ['mes', 'Este mês'],
      ['ant', 'Mês passado'],
      ['ano', 'Este ano'],
      ['tudo', 'Tudo']
    ]);
    h += `<div class="card" style="margin-top:0"><div style="display:flex;justify-content:space-between"><b>${D.pags.length} pagamento${D.pags.length === 1 ? '' : 's'} – ${perL}</b><b style="color:var(--ok)">${money(recebido)}</b></div></div>`;
    h +=
      D.pags
        .map(
          p =>
            `<div class="item" onclick="formEmpresa('${p.e.id}')"><div class="b"><div class="t">${esc(p.e.nome)}</div><div class="s">${fdate(p.data)} · ${esc(p.forma || '')} · ${p.meses} ${p.meses > 1 ? 'meses' : 'mês'}${p.ate ? ` · até ${fdate(p.ate)}` : ''}</div>${p.obs ? `<div class="s">${esc(p.obs)}</div>` : ''}</div><b style="white-space:nowrap">${money(p.valor)}</b></div>`
        )
        .join('') || '<div class="hint">Nenhum pagamento registrado neste período.</div>';
  }
  b.innerHTML = h;
  if (admSt.aba === 'empresas') admLista();
}
function admLista() {
  const box = $('admLista');
  if (!box) return;
  const D = admDados(),
    q = semAcento(admSt.q);
  const ord = { vencida: 0, avencer: 1, suspensa: 2, sem: 3, emdia: 4 };
  const l = D.es
    .filter(
      x => admSt.f === 'todas' || (admSt.f === 'inativas' ? ['suspensa', 'sem'].includes(x.s.k) : x.s.k === admSt.f)
    )
    .filter(
      x =>
        !q || semAcento(x.e.nome + ' ' + (x.e.proprietario || '') + ' ' + ((segInfo(x.e) || {}).nome || '')).includes(q)
    )
    .sort(
      (a, b) =>
        ord[a.s.k] - ord[b.s.k] || (a.s.ate || '9').localeCompare(b.s.ate || '9') || a.e.nome.localeCompare(b.e.nome)
    );
  box.innerHTML =
    l
      .map(({ e, s, pg }) => {
        const P = (e.licenca || {}).plano || {},
          u = pg[0],
          [sl, sc] = ADM_SIT[s.k];
        const venc =
          s.k === 'vencida'
            ? `Venceu em ${fdate(s.ate)} · <b style="color:var(--bad)">${s.atraso} dia${s.atraso === 1 ? '' : 's'} em atraso</b>`
            : s.ate
              ? `Vence em ${fdate(s.ate)}${s.k !== 'suspensa' ? ` · ${s.dias === 0 ? '<b>hoje</b>' : `faltam ${s.dias} dia${s.dias === 1 ? '' : 's'}`}` : ''}`
              : 'Sem data de validade';
        const cobrar =
          e.telefone && ['vencida', 'avencer'].includes(s.k)
            ? `<a class="btn sec" style="padding:8px 10px;font-size:13px;flex:1" target="_blank" href="${waLink(e.telefone, `Olá ${e.proprietario || ''}! A assinatura do MEPRO APP da empresa ${e.nome} ${s.k === 'vencida' ? 'venceu em ' + fdate(s.ate) : 'vence em ' + fdate(s.ate)}${P.valor ? ` (valor ${money(P.valor)})` : ''}. Podemos renovar?`)}" onclick="event.stopPropagation()">💬 Cobrar</a>`
            : '';
        return `<div class="card adm ${s.k}" style="margin-top:0;margin-bottom:10px">
     <div style="display:flex;gap:10px;align-items:flex-start"><div class="av" style="border-radius:12px;flex:none;${e.logo ? `background:#fff center/contain no-repeat url('${e.logo}');border:1px solid var(--ln)` : ''}">${e.logo ? '' : esc(initials(e.nome))}</div>
     <div style="flex:1;min-width:0"><div style="display:flex;justify-content:space-between;gap:8px"><b>${esc(e.nome)}</b><span>${e.ativa === false ? '<span class="tag bad">Desativada</span> ' : ''}<span class="tag ${sc}">${sl}</span></span></div>
     <div class="hint" style="margin:2px 0 0">${e.proprietario ? esc(e.proprietario) + ' · ' : ''}${setorTag(e)}</div>
     <div style="font-size:13px;margin-top:6px">${venc}</div>
     <div style="font-size:13px;color:var(--mut)">Plano: <b style="color:var(--tx)">${P.ciclo ? (P.nome ? esc(P.nome) + ' · ' : '') + cicloNome(P.ciclo) + ' · ' + money(P.valor) : 'não definido'}</b>${P.maxU ? ` · ${usuariosAtivosEmp(e.id)}/${P.maxU} usuários` : ''}</div>
     <div style="font-size:13px;color:var(--mut)">${u ? `Último pagamento: <b style="color:var(--tx)">${fdate(u.data)} · ${money(u.valor)}</b>${u.forma ? ' (' + esc(u.forma) + ')' : ''} · ${pg.length} no total` : 'Nenhum pagamento registrado'}</div></div></div>
     <div style="display:flex;gap:6px;margin-top:10px;flex-wrap:wrap"><button class="btn ok" style="padding:8px 10px;font-size:13px;flex:1 1 100%" onclick="regPagamento('${e.id}')">💲 Registrar pagamento</button>${cobrar}<button class="btn sec" style="padding:8px 10px;font-size:13px;flex:1" onclick="formEmpresa('${e.id}')">${ic('edit')}Editar</button></div></div>`;
      })
      .join('') || '<div class="hint">Nenhuma empresa neste filtro.</div>';
}
let _regVolta = null;
function regPagamento(id) {
  if (!soMaster()) return;
  const e = root.empresas.find(x => x.id === id);
  if (!e) return;
  const L = e.licenca || {},
    P = L.plano || {},
    m = P.ciclo || 1;
  _regVolta = $('admBody') ? 'admin' : 'empresa';
  openSheet(
    '💲 Registrar pagamento',
    `<div class="card" style="margin-top:0"><b>${esc(e.nome)}</b><div class="hint" style="margin:2px 0 0">Licença atual: ${licTexto(e)}</div>${planoGratis(planoCat(P.id)) ? `<div class="hint" style="margin:6px 0 0;color:var(--bad)">Empresa no teste grátis: troque o plano no cadastro da empresa antes de registrar o pagamento, para o valor e o limite de usuários ficarem certos.</div>` : ''}</div>
  <label>Data do pagamento</label><input class="in" type="date" id="rgData" value="${today()}">
  <label>Período pago</label><div class="chips" style="flex-wrap:wrap">${CICLOS.map(([v, l]) => `<button type="button" class="chip rgM ${v == m ? 'on' : ''}" data-m="${v}" onclick="rgMeses(${v})">${l} (${v} ${v > 1 ? 'meses' : 'mês'})</button>`).join('')}</div>
  <label>Valor pago (R$)</label><input class="in" id="rgValor" inputmode="decimal" oninput="this.dataset.mexeu=1" value="${P.valor ? moneyIn(P.valor) : ''}" placeholder="0,00">
  <label>Forma de pagamento</label><select class="in" id="rgForma">${FORMAS_ASS.map(f => `<option>${f}</option>`).join('')}</select>
  <label class="check"><input type="checkbox" id="rgRenova" checked onchange="rgInfo()"> Renovar a licença automaticamente</label>
  <label class="check"><input type="checkbox" id="rgPlano" ${P.ciclo ? '' : 'checked'}> Salvar como plano da empresa (período e valor)</label>
  <div class="card" id="rgInfo" style="font-size:14px"></div>
  <label>Observação</label><input class="in" id="rgObs" placeholder="Ex: comprovante enviado no WhatsApp">
  <div class="btns"><button class="btn ok full" onclick="salvarPagamento('${id}')">${ic('check')}Confirmar pagamento</button><button class="btn sec full" onclick="${_regVolta === 'admin' ? 'abrirAdmin()' : `formEmpresa('${id}')`}">Voltar</button></div>`
  );
  $('sheet').dataset.rgm = m;
  $('sheet').dataset.rge = id;
  rgInfo();
}
function rgMeses(v) {
  $('sheet').dataset.rgm = v;
  document.querySelectorAll('.rgM').forEach(c => c.classList.toggle('on', c.dataset.m == v));
  const e = root.empresas.find(x => x.id === $('sheet').dataset.rge),
    P = ((e || {}).licenca || {}).plano || {};
  const pc = !P.personalizado && planoCat(P.id);
  if (!$('rgValor').dataset.mexeu && (pc || (P.ciclo && P.valor)))
    $('rgValor').value = moneyIn(pc ? planoValorCiclo(pc, v, P.maxU, P.robo) : (nv(P.valor) / P.ciclo) * v);
  rgInfo();
}
function rgNovaValidade(e, m) {
  const L = e.licenca || {},
    base = L.ate && L.ate >= today() && L.ativa !== false ? L.ate : today();
  return addMonths(base, m);
}
function rgInfo() {
  const e = root.empresas.find(x => x.id === $('sheet').dataset.rge);
  if (!e || !$('rgInfo')) return;
  const m = Number($('sheet').dataset.rgm);
  $('rgInfo').innerHTML = $('rgRenova').checked
    ? `Nova validade da licença: <b>${fdate(rgNovaValidade(e, m))}</b><div class="hint" style="margin:2px 0 0">${(e.licenca || {}).ate && e.licenca.ate >= today() ? 'Somado à validade atual (renovação antecipada).' : 'Contado a partir de hoje.'}</div>`
    : 'A validade da licença não será alterada.';
}
function salvarPagamento(id) {
  if (!isMaster()) return;
  const e = root.empresas.find(x => x.id === id);
  if (!e) return;
  const v = num(val('rgValor')),
    d = val('rgData'),
    m = Number($('sheet').dataset.rgm),
    ren = $('rgRenova').checked;
  if (!d) {
    toast('Informe a data do pagamento');
    return;
  }
  if (!(v > 0)) {
    toast('Informe o valor pago');
    return;
  }
  const L = Object.assign({ ativa: true }, e.licenca || {}),
    antes = L.ate || '',
    ate = ren ? rgNovaValidade(e, m) : L.ate;
  const pg = {
    id: uid(),
    nRec: d.replace(/-/g, '').slice(2) + '-' + String((L.pagamentos || []).length + 1).padStart(3, '0'),
    data: d,
    valor: v,
    forma: val('rgForma'),
    meses: m,
    obs: val('rgObs'),
    renovou: ren,
    antes,
    ate: ren ? ate : '',
    ativaAntes: L.ativa !== false,
    em: Date.now(),
    por: st.user.nome
  };
  L.pagamentos = (L.pagamentos || []).concat(pg);
  if (ren) {
    L.ativa = true;
    L.ate = ate;
    L.ateMs = fimDoDiaMs(ate);
  }
  if ($('rgPlano').checked) {
    L.plano = Object.assign({}, L.plano || {}, { ciclo: m, valor: v });
    const pc = planoCat(L.plano.id);
    if (pc) {
      L.plano.tabela = planoValorCiclo(pc, m, L.plano.maxU, L.plano.robo);
      L.plano.personalizado = Math.abs(v - L.plano.tabela) > 0.004;
    }
  }
  L.atualizadoEm = Date.now();
  L.atualizadoPor = st.user.nome;
  e.licenca = L;
  save();
  render();
  toast(`Pagamento de ${money(v)} registrado${ren ? ' · licença até ' + fdate(ate) : ''}`);
  reciboPlanoOpcoes(id, pg.id, true);
}
function excluirPagamento(eid, pid) {
  if (!soMaster()) return;
  const e = root.empresas.find(x => x.id === eid),
    L = e && e.licenca;
  const p = L && (L.pagamentos || []).find(x => x.id === pid);
  if (!p) return;
  const reverte = p.renovou && p.ate === L.ate;
  askConfirm(
    `Excluir o pagamento de ${money(p.valor)} de ${fdate(p.data)}?${reverte ? ` A validade da licença volta para ${p.antes ? fdate(p.antes) : 'sem data'}.` : ''}`,
    () => {
      L.pagamentos = L.pagamentos.filter(x => x.id !== pid);
      if (reverte) {
        L.ate = p.antes || '';
        L.ateMs = p.antes ? fimDoDiaMs(p.antes) : 0;
        if (!p.ativaAntes) L.ativa = false;
      }
      L.atualizadoEm = Date.now();
      L.atualizadoPor = st.user.nome;
      save();
      render();
      formEmpresa(eid);
      toast('Pagamento excluído');
    },
    'Excluir'
  );
}
function histPagamentosHtml(e) {
  const pg = pagsEmp(e);
  return `<label>Pagamentos da assinatura (${pg.length})</label>${
    pg
      .slice(0, 12)
      .map(
        p =>
          `<div style="display:flex;align-items:center;gap:8px;padding:6px 0;border-top:1px solid var(--ln);font-size:13.5px"><div style="flex:1"><b>${fdate(p.data)}</b> · ${money(p.valor)}<div class="hint" style="margin:0">${esc(p.forma || '')} · ${p.meses} ${p.meses > 1 ? 'meses' : 'mês'}${p.ate ? ' · até ' + fdate(p.ate) : ''}${p.obs ? ' · ' + esc(p.obs) : ''}</div></div><button type="button" class="mutlink" onclick="reciboPlanoOpcoes('${e.id}','${p.id}')">🧾 Recibo</button><button type="button" class="mutlink" style="color:var(--bad)" onclick="excluirPagamento('${e.id}','${p.id}')">Excluir</button></div>`
      )
      .join('') || '<div class="hint">Nenhum pagamento registrado.</div>'
  }
  <button type="button" class="btn ok w" style="margin-top:8px" onclick="regPagamento('${e.id}')">💲 Registrar pagamento</button>`;
}
function exportarAdmin() {
  if (!soMaster()) return;
  try {
    const D = admDados(),
      cab = t => t.map(v => ({ v, s: 1 })),
      Rv = v => ({ v: Math.round((Number(v) || 0) * 100) / 100, s: 2 });
    const topo = [
      [{ v: 'MEPRO APP – Licenças e assinaturas', s: 5 }],
      [`Gerado em ${new Date().toLocaleString('pt-BR')} por ${st.user.nome}`],
      []
    ];
    const linha = ({ e, s, pg }) => {
      const P = (e.licenca || {}).plano || {};
      return [
        e.nome,
        e.proprietario || '',
        docEmp(e) ? docTxt(e) : '',
        (SETORES[setorEmp(e)] || {}).nome || setorEmp(e),
        ADM_SIT[s.k][0],
        s.ate ? dataExcel(s.ate) : '',
        s.k === 'vencida' ? -s.atraso : (s.dias ?? ''),
        P.ciclo ? cicloNome(P.ciclo) : '',
        Rv(P.valor),
        pg[0] ? dataExcel(pg[0].data) : '',
        Rv(soma(pg, p => nv(p.valor)))
      ];
    };
    const hdr = cab([
        'Empresa',
        'Proprietário',
        'CNPJ/CPF',
        'Setor',
        'Situação',
        'Validade',
        'Dias p/ vencer',
        'Plano',
        'Valor do plano',
        'Último pagamento',
        'Total pago'
      ]),
      larg = [30, 22, 20, 14, 12, 12, 10, 12, 14, 14, 14];
    const todos = D.es,
      pags = root.empresas
        .flatMap(e => pagsEmp(e).map(p => Object.assign({}, p, { e })))
        .sort((a, b) => b.data.localeCompare(a.data))
        .map(p =>
          (e => [
            dataExcel(p.data),
            e.nome,
            p.forma || '',
            p.meses,
            p.ate ? dataExcel(p.ate) : '',
            p.obs || '',
            p.por || '',
            Rv(p.valor)
          ])(p.e)
        );
    const abas = [
      {
        nome: 'Resumo',
        larg: [36, 18],
        linhas: topo.concat([
          cab(['Indicador', 'Valor']),
          ['Empresas', root.empresas.length],
          ['Em dia (pagas)', D.cnt('emdia')],
          [`A vencer (${admSt.jan} dias)`, D.cnt('avencer')],
          ['Vencidas', D.cnt('vencida')],
          ['Suspensas', D.cnt('suspensa')],
          ['Sem licença', D.cnt('sem')],
          ['Receita mensal recorrente', Rv(D.mrr)],
          ['A receber (a vencer)', Rv(D.aVencerV)],
          ['Em atraso (vencidas)', Rv(D.vencidoV)],
          ['Total recebido (histórico)', Rv(soma(root.empresas.flatMap(pagsEmp), p => nv(p.valor)))]
        ])
      },
      { nome: 'Todas as empresas', larg, linhas: [hdr, ...todos.map(linha)] },
      { nome: 'Pagas (em dia)', larg, linhas: [hdr, ...todos.filter(x => x.s.k === 'emdia').map(linha)] },
      { nome: 'A vencer', larg, linhas: [hdr, ...todos.filter(x => x.s.k === 'avencer').map(linha)] },
      {
        nome: 'Vencidas',
        larg,
        linhas: [hdr, ...todos.filter(x => ['vencida', 'suspensa', 'sem'].includes(x.s.k)).map(linha)]
      },
      {
        nome: 'Pagamentos',
        larg: [12, 30, 18, 8, 12, 30, 18, 14],
        linhas: [
          cab(['Data', 'Empresa', 'Forma', 'Meses', 'Licença até', 'Observação', 'Registrado por', 'Valor']),
          ...pags
        ]
      }
    ];
    entregarArquivo(
      `mepro-assinaturas-${today()}.xlsx`,
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      montarXLSX(abas)
    );
  } catch (err) {
    console.error(err);
    toast('Erro ao gerar a planilha');
  }
}
function abrirEmpresas() {
  if (!soMaster()) return;
  const l = root.empresas.slice().sort((a, b) => a.nome.localeCompare(b.nome));
  openSheet(
    'Empresas',
    `
  <button class="btn sec w" style="margin:-2px 0 10px" onclick="abrirAdmin()">📊 Painel administrativo · licenças e assinaturas</button>
  <div class="hint" style="margin:-4px 2px 10px">Toque numa empresa para trabalhar com ela. Cada empresa tem seus próprios clientes, orçamentos, serviços e agenda.</div>
  ${cardLicencasMaster()}${cardLicencasMaster() ? '<h2>Todas as empresas</h2>' : ''}
  ${
    l
      .map(e => {
        const d = root.dados[e.id] || emptyEmpData();
        const nu = root.usuarios.filter(u => u.empresaId === e.id).length;
        return `<div class="item" onclick="trocarEmpresa('${e.id}')"><div class="av" style="border-radius:12px;${e.logo ? `background:#fff center/contain no-repeat url('${e.logo}');border:1px solid var(--ln)` : ''}">${e.logo ? '' : esc(initials(e.nome))}</div><div class="b"><div class="t">${esc(e.nome)}</div><div class="s">${docEmp(e) ? esc(docTxt(e)) : 'Sem CNPJ/CPF'}</div>${e.proprietario ? `<div class="s">Proprietário: <b style="color:var(--tx);font-weight:600">${esc(e.proprietario)}</b></div>` : ''}<div class="s">${setorEmp(e) === 'servicos' ? `${d.clientes.length} cliente${d.clientes.length === 1 ? '' : 's'} · ` : ''}${nu} usuário${nu === 1 ? '' : 's'}</div><div class="etags">${setorTag(e)}${e.id === empAtual ? '<span class="tag pri">Atual</span>' : ''}${e.ativa === false ? '<span class="tag bad">Desativada</span>' : ''}${licTag(e)}</div></div><button class="ebtn" aria-label="Editar empresa" onclick="event.stopPropagation();formEmpresa('${e.id}')">${ic('edit')}</button></div>`;
      })
      .join('') || '<div class="hint">Nenhuma empresa cadastrada.</div>'
  }
  <button class="btn w" style="margin-top:6px" onclick="formEmpresa()">${ic('plus')}Nova empresa</button>`
  );
}
function trocarEmpresa(id) {
  setEmpresa(id);
  closeSheet();
  st.view = 'inicio';
  render();
  window.scrollTo(0, 0);
  toast('Empresa: ' + emp().nome);
}
function podeEditarEmpresa(id) {
  return isMaster() || (isProp() && id && id === st.user.empresaId);
}
function formEmpresa(id) {
  if (!podeEditarEmpresa(id)) {
    toast('Você não tem permissão para isso');
    return;
  }
  const e = id ? root.empresas.find(x => x.id === id) : {};
  _cepUlt.e = String(e.cep || '').replace(/\D/g, '');
  const iv = id && root.dados[id] ? root.dados[id].config.intervaloPadrao : 6;
  const set = setorEmp(e);
  empLogo = e.logo ? { src: e.logo, w: e.logoW, h: e.logoH } : null;
  openSheet(
    id ? 'Editar empresa' : 'Nova empresa',
    `
  <div class="pfoto"><button type="button" class="pfbox lgbox" id="eLogoBox" onclick="$('logoIn').click()" aria-label="Escolher logo da empresa"></button>
   <div><b style="font-size:14px">Logo da empresa</b><div class="hint" style="margin:2px 0 6px">Aparece na lista de empresas e no cabeçalho dos PDFs (orçamentos, vendas, provas e relatórios).</div>
   <button type="button" class="btn sec" style="padding:7px 12px;font-size:13px" onclick="$('logoIn').click()" id="eLogoBtn">🖼️ Adicionar logo</button> <button type="button" class="mutlink" id="eLogoDel" onclick="empLogo=null;logoUi()">Remover</button></div></div>
  <label>Setor de atuação *</label>
  ${
    isMaster()
      ? `<input type="hidden" id="eSetor" value="${set}"><div class="setsel">${Object.entries(SETORES)
          .map(
            ([k, v]) =>
              `<button type="button" class="setopt ${k === set ? 'on' : ''}" data-k="${k}" onclick="setorEscolher('${k}')"><span class="si">${v.ico}</span><span><b>${v.nome}</b><small>${v.desc}</small></span></button>`
          )
          .join('')}</div>
  ${id ? '<div class="hint" style="margin:4px 2px 0">Trocar o setor muda as telas do aplicativo para esta empresa. Os dados já cadastrados continuam guardados.</div>' : ''}
  <div id="eSegBox" style="display:${SEGMENTOS[set] ? '' : 'none'}"><label>Subgrupo (ramo de atividade)</label><select class="in" id="eSeg" onchange="segUi()">${segOpts('servicos', e.segmento)}</select>
   <input class="in" id="eSegOutro" style="display:${e.segmento === 'outro' ? '' : 'none'};margin-top:6px" value="${esc(e.segmentoOutro || '')}" placeholder="Qual? Ex: Lava-jato, Chaveiro, Gráfica…">
   <div class="hint" style="margin:4px 2px 0">Usado para identificar o ramo da empresa e sugerir motivos de atendimento prontos.</div></div>
  <label>Funcionalidades habilitadas <span style="font-weight:400;color:var(--mut)">(somente o administrador)</span></label>
  <div class="card" style="margin-top:0" id="eRecBox" data-id="${id || ''}">${recursosHtml(set, e)}</div>`
      : `<div class="card" style="padding:10px 14px;margin:0">${setorTag(e)}<div class="hint" style="margin:6px 0 0">O setor de atuação é definido pelo suporte do aplicativo.</div></div>`
  }
  <label>Nome da empresa *</label><input class="in" id="eNome" value="${esc(e.nome)}" placeholder="Razão social ou nome fantasia">
  <label>Documento da empresa</label>
  <div class="chips" style="padding-bottom:6px"><button type="button" class="chip" id="eTipoCnpj" onclick="setTipoDoc('cnpj',true)">CNPJ</button><button type="button" class="chip" id="eTipoCpf" onclick="setTipoDoc('cpf',true)">CPF (ainda sem CNPJ)</button></div>
  <input type="hidden" id="eTipo" value="${e.tipoDoc === 'cpf' ? 'cpf' : 'cnpj'}">
  <input class="in" id="eDoc" inputmode="numeric" value="${esc(e.tipoDoc === 'cpf' ? e.cpf : e.cnpj)}" oninput="checkDoc()">
  <div class="hint" id="eDocOk"></div>
  <label>Proprietário *</label><input class="in" id="eProp" value="${esc(e.proprietario)}" placeholder="Nome do dono / responsável">
  <label>Telefone</label><input class="in" id="eTel" type="tel" inputmode="tel" data-mask="tel" value="${esc(fmtTel(e.telefone))}" placeholder="(92) 99999-9999">
  <h2 style="margin-top:16px;font-size:15px">Endereço da empresa</h2>
  ${camposEndereco('e', e)}
  <label>E-mail</label><input class="in" id="eMail" type="email" value="${esc(e.email)}">
  <div id="eIntBox" style="display:${set === 'servicos' ? '' : 'none'}"><label>Intervalo padrão da próxima manutenção</label><select class="in" id="eInt">${[1, 2, 3, 4, 6, 12].map(v => `<option value="${v}" ${iv == v ? 'selected' : ''}>${v} ${v > 1 ? 'meses' : 'mês'}</option>`).join('')}</select></div>
  ${
    isMaster()
      ? (() => {
          const L = e.licenca || { ativa: true, ate: addMonths(today(), 1) };
          return `${
            id
              ? `<h2 style="margin-top:18px">⏻ Situação da empresa</h2>
  <div class="card" style="padding:10px 14px"><label class="check" style="margin-top:4px"><input type="checkbox" id="eAtiva" ${e.ativa !== false ? 'checked' : ''}> Empresa ativa</label>
   <div class="hint">Desmarque para desabilitar a empresa: os usuários dela saem do app e, ao entrar, veem a mensagem “Empresa desabilitada pelo administrador do sistema”. Os dados ficam guardados.${e.ativaEm ? `<br>Última alteração: ${new Date(e.ativaEm).toLocaleDateString('pt-BR')}${e.ativaPor ? ' por ' + esc(e.ativaPor) : ''}` : ''}</div></div>`
              : ''
          }
  <h2 style="margin-top:18px">🔑 Licença de uso</h2>
  <div class="card" style="padding:10px 14px">
   <label class="check" style="margin-top:4px"><input type="checkbox" id="eLicAtiva" ${L.ativa !== false ? 'checked' : ''} onchange="infoLic()"> Licença ativa</label>
   <label>Válida até</label><input class="in" type="date" id="eLicAte" value="${L.ate || ''}" onchange="infoLic()">
   <div class="chips" style="flex-wrap:wrap;margin-top:8px;padding-bottom:2px">${[1, 3, 6, 12].map(m => `<button type="button" class="chip" onclick="estenderLic(${m})">+ ${m} ${m > 1 ? 'meses' : 'mês'}</button>`).join('')}</div>
   <div class="hint" id="eLicInfo"></div>
   ${planoCamposHtml(L, id)}
   <label>Observação</label><input class="in" id="eLicObs" value="${esc(L.obs)}" placeholder="Ex: cliente desde 2025, paga via Pix">
   ${id ? histPagamentosHtml(e) : ''}
   ${L.atualizadoEm ? `<div class="hint">Última alteração: ${new Date(L.atualizadoEm).toLocaleDateString('pt-BR')}</div>` : ''}
  </div>`;
        })()
      : id
        ? `<h2 style="margin-top:18px">Licença de uso</h2><div class="card" style="font-size:14px">${licTexto(e)}<div class="hint">A licença é gerenciada pelo suporte do aplicativo.</div></div>`
        : ''
  }
  <div class="btns"><button class="btn full" onclick="saveEmpresa('${id || ''}')">${ic('check')}Salvar empresa</button>
  ${id && isMaster() ? `<button class="btn sec full" onclick="closeSheet();setTimeout(()=>abrirZerar('${id}'),120)">🗑️ Zerar registros desta empresa</button><button class="btn ghost full" onclick="delEmpresa('${id}')">${ic('trash')}Excluir empresa</button>` : ''}
  ${root.empresas.length ? `<button class="btn sec full" onclick="${isMaster() ? 'abrirEmpresas()' : 'openSettings()'}">Voltar</button>` : ''}</div>`
  );
  setTipoDoc($('eTipo').value, false);
  if ($('eLicAte')) infoLic();
  if ($('ePlanoInfo')) planoInfo();
  logoUi();
}
function setTipoDoc(t, limpar) {
  $('eTipo').value = t;
  $('eTipoCnpj').classList.toggle('on', t === 'cnpj');
  $('eTipoCpf').classList.toggle('on', t === 'cpf');
  const i = $('eDoc');
  if (limpar) i.value = '';
  i.placeholder = t === 'cpf' ? '000.000.000-00' : '00.000.000/0000-00';
  checkDoc();
}
function checkDoc() {
  const t = $('eTipo').value,
    i = $('eDoc'),
    h = $('eDocOk');
  i.value = t === 'cpf' ? fmtCpf(i.value) : fmtCnpj(i.value);
  const n = i.value.replace(/\D/g, '').length,
    ok = t === 'cpf' ? cpfValido(i.value) : cnpjValido(i.value);
  h.textContent =
    n === (t === 'cpf' ? 11 : 14)
      ? ok
        ? '✓ ' + (t === 'cpf' ? 'CPF' : 'CNPJ') + ' válido'
        : '✗ ' + (t === 'cpf' ? 'CPF' : 'CNPJ') + ' inválido'
      : t === 'cpf'
        ? 'Use o CPF do proprietário até a empresa ter CNPJ. Depois é só trocar para CNPJ.'
        : '';
  h.style.color = n && n === (t === 'cpf' ? 11 : 14) ? (ok ? 'var(--ok)' : 'var(--bad)') : 'var(--mut)';
}
let empLogo = null;
function logoUi() {
  const b = $('eLogoBox');
  if (!b) return;
  b.style.backgroundImage = empLogo ? `url('${empLogo.src}')` : '';
  b.innerHTML = empLogo ? '' : '<span>🖼️</span>';
  $('eLogoDel').style.display = empLogo ? '' : 'none';
  $('eLogoBtn').textContent = empLogo ? '🖼️ Trocar logo' : '🖼️ Adicionar logo';
}
function logoSel(inp) {
  const f = inp.files && inp.files[0];
  inp.value = '';
  if (!f) return;
  if (!/^image\//.test(f.type)) {
    toast('Escolha uma imagem');
    return;
  }
  const url = URL.createObjectURL(f),
    img = new Image();
  img.onload = () => {
    const MX = 360,
      k = Math.min(1, MX / Math.max(img.width, img.height)),
      w = Math.max(1, Math.round(img.width * k)),
      h = Math.max(1, Math.round(img.height * k));
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    g.fillStyle = '#fff';
    g.fillRect(0, 0, w, h);
    g.drawImage(img, 0, 0, w, h);
    URL.revokeObjectURL(url);
    empLogo = { src: c.toDataURL('image/jpeg', 0.88), w, h };
    logoUi();
    toast('Logo pronto – salve a empresa');
  };
  img.onerror = () => {
    URL.revokeObjectURL(url);
    toast('Não foi possível abrir esta imagem');
  };
  img.src = url;
}
function saveEmpresa(id) {
  if (!podeEditarEmpresa(id || null)) {
    toast('Você não tem permissão para isso');
    return;
  }
  const tipo = val('eTipo'),
    doc = val('eDoc');
  const endE = lerEndereco('e');
  if (!endE) return;
  const d = Object.assign(
    {
      setor: isMaster() && $('eSetor') ? val('eSetor') : setorEmp(id ? root.empresas.find(x => x.id === id) : null),
      nome: val('eNome'),
      tipoDoc: tipo,
      cnpj: tipo === 'cnpj' ? doc : '',
      cpf: tipo === 'cpf' ? doc : '',
      proprietario: val('eProp'),
      telefone: fmtTel(val('eTel')),
      email: val('eMail'),
      logo: empLogo ? empLogo.src : '',
      logoW: empLogo ? empLogo.w : 0,
      logoH: empLogo ? empLogo.h : 0
    },
    endE
  );
  if (isMaster() && $('eSeg')) {
    if (SEGMENTOS[d.setor]) {
      d.segmento = val('eSeg');
      d.segmentoOutro = d.segmento === 'outro' ? val('eSegOutro') : '';
      if (d.segmento === 'outro' && !d.segmentoOutro) {
        toast('Informe qual é o subgrupo');
        $('eSegOutro').focus();
        return;
      }
    } else {
      d.segmento = '';
      d.segmentoOutro = '';
    }
  }
  if (isMaster() && $('eRecBox')) {
    const r = {};
    document.querySelectorAll('#eRecBox .recChk').forEach(c => {
      if (!c.checked) r[c.value] = false;
    });
    if (Object.keys(r).length === RECURSOS[d.setor].length) {
      toast('Deixe pelo menos uma funcionalidade habilitada');
      return;
    }
    d.recursos = r;
  }
  if (!telValido(val('eTel'))) {
    toast('Telefone incompleto: use DDD + número');
    return;
  }
  if (!d.nome) {
    toast('Informe o nome da empresa');
    return;
  }
  if (!d.proprietario) {
    toast('Informe o proprietário');
    return;
  }
  if (d.cnpj && !cnpjValido(d.cnpj)) {
    toast('CNPJ inválido – confira os números');
    return;
  }
  if (d.cpf && !cpfValido(d.cpf)) {
    toast('CPF inválido – confira os números');
    return;
  }
  const so = x => (x || '').replace(/\D/g, '');
  if (d.cnpj && root.empresas.some(x => x.id !== id && so(x.cnpj) === so(d.cnpj))) {
    toast('Já existe uma empresa com este CNPJ');
    return;
  }
  if (d.cpf && root.empresas.some(x => x.id !== id && so(x.cpf) === so(d.cpf))) {
    toast('Já existe uma empresa com este CPF');
    return;
  }
  let e = id ? root.empresas.find(x => x.id === id) : null;
  if (isMaster() && e && $('eAtiva')) {
    const at = $('eAtiva').checked;
    if ((e.ativa !== false) !== at) {
      d.ativa = at;
      d.ativaEm = Date.now();
      d.ativaPor = st.user.nome;
    }
  }
  if (isMaster() && $('eLicAte')) {
    const ate = val('eLicAte'),
      ativa = $('eLicAtiva').checked;
    if (ativa && !ate) {
      toast('Informe a data de validade da licença');
      return;
    }
    const ant = e && e.licenca,
      cic = Number(val('eLicCiclo')) || 0,
      pv = num(val('eLicValor'));
    const pid = val('eLicPlano'),
      pc = planoCat(pid),
      mxU = Math.max(0, parseInt(val('eLicMaxU')) || 0),
      rb = !!($('eLicRobo') && $('eLicRobo').checked);
    if (pid && !mxU) {
      toast('Informe o máximo de usuários do plano');
      return;
    }
    if (planoGratis(pc) && ant && ant.usouGratis && (ant.plano || {}).id !== pid) {
      toast('Esta empresa já usou o teste grátis. Escolha um plano pago.');
      return;
    }
    d.licenca = Object.assign({}, ant || {}, {
      ativa,
      ate: ate || '',
      ateMs: ate ? fimDoDiaMs(ate) : 0,
      obs: val('eLicObs'),
      atualizadoEm: Date.now(),
      atualizadoPor: st.user.nome
    });
    if (pid || cic || pv) {
      const c = cic || 1,
        tab = pc ? planoValorCiclo(pc, c, mxU, rb) : 0,
        ap = (ant && ant.plano) || {};
      d.licenca.plano = { ciclo: c, valor: pv || tab };
      if (rb) {
        d.licenca.plano.robo = true;
        d.licenca.plano.roboValor = roboAdic();
      }
      if (planoGratis(pc)) {
        d.licenca.plano.valor = 0;
        d.licenca.usouGratis = true;
        if (!(ant && ant.usouGratis)) d.licenca.gratisEm = today();
      }
      if (pid)
        Object.assign(d.licenca.plano, {
          id: pid,
          nome: pc ? pc.nome : ap.nome || pid,
          maxU: mxU,
          tabela: tab,
          personalizado: !!(tab && pv && Math.abs(pv - tab) > 0.004)
        });
      if (id && mxU && usuariosAtivosEmp(id) > mxU)
        setTimeout(
          () =>
            toast(
              `Atenção: a empresa tem ${usuariosAtivosEmp(id)} usuários ativos e o plano permite ${mxU}. Novos cadastros ficam bloqueados.`
            ),
          1800
        );
    } else delete d.licenca.plano;
    if (ant && ant.ativa === d.licenca.ativa && ant.ate === d.licenca.ate && (ant.obs || '') === d.licenca.obs) {
      d.licenca.atualizadoEm = ant.atualizadoEm || d.licenca.atualizadoEm;
      d.licenca.atualizadoPor = ant.atualizadoPor || d.licenca.atualizadoPor;
    }
  }
  if (!e) {
    e = { id: uid(), criado: Date.now() };
    root.empresas.push(e);
    root.dados[e.id] = emptyEmpData();
  }
  Object.assign(e, d);
  root.dados[e.id].config.intervaloPadrao = Number(val('eInt'));
  const nova = !id;
  save();
  if (e.id !== empAtual && FS)
    FBM.setDoc(dref(`empresas/${e.id}/meta/config`), { intervaloPadrao: Number(val('eInt')) }, { merge: true }).catch(
      err => toast(msgErro(err))
    );
  if (nova || !empAtual) {
    trocarEmpresa(e.id);
    toast(nova ? 'Empresa cadastrada' : 'Empresa salva');
  } else {
    render();
    isMaster() ? abrirEmpresas() : openSettings();
    toast('Empresa salva');
  }
}
function delEmpresa(id) {
  if (!soMaster()) return;
  const e = root.empresas.find(x => x.id === id),
    d = root.dados[id] || emptyEmpData(),
    nu = root.usuarios.filter(u => u.empresaId === id).length;
  askConfirm(
    `Excluir a empresa "${e.nome}"? Serão apagados ${d.clientes.length} clientes, ${d.servicos.length} serviços, ${d.orcamentos.length} orçamentos, ${d.agendamentos.length} agendamentos e ${nu} usuário(s) dela. Isso não pode ser desfeito.`,
    () => {
      apagarDadosEmpresaNuvem(id);
      root.empresas = root.empresas.filter(x => x.id !== id);
      delete root.dados[id];
      root.usuarios = root.usuarios.filter(u => u.empresaId !== id);
      save();
      if (empAtual === id) {
        empAtual = null;
        db = emptyEmpData();
        escolherEmpresaInicial();
      }
      closeSheet();
      render();
      if (root.empresas.length) abrirEmpresas();
      toast('Empresa excluída');
    },
    'Excluir empresa'
  );
}
/* ---- plano da empresa no cadastro (tabela em 16: planosLista/planoCat/planoValorCiclo) ---- */
function planoCamposHtml(L, id) {
  const g = planosLista().find(p => planoGratis(p) && p.ativo !== false),
    P = L.plano || (!id && g ? { id: g.id, maxU: g.maxU, ciclo: 1, valor: 0 } : {});
  return `<label>Plano</label><select class="in" id="eLicPlano" data-emp="${id || ''}" onchange="planoSel('plano')"><option value="">— Sem plano (sem limite de usuários) —</option>${planosLista()
    .filter(p => p.ativo !== false || p.id === P.id)
    .map(
      p =>
        `<option value="${p.id}" ${P.id === p.id ? 'selected' : ''} ${planoGratis(p) && L.usouGratis && P.id !== p.id ? 'disabled' : ''}>${esc(p.nome)} · até ${p.maxU} usuários · ${planoGratis(p) ? 'grátis por ' + (p.meses || 1) + ' ' + ((p.meses || 1) > 1 ? 'meses' : 'mês') + (L.usouGratis && P.id !== p.id ? ' (já usado)' : '') : p.porUsuario ? money(p.porUsuario) + '/usuário' : money(p.mensal) + '/mês'}</option>`
    )
    .join(
      ''
    )}${P.id && !planoCat(P.id) ? `<option value="${esc(P.id)}" selected>${esc(P.nome || P.id)} (fora da tabela)</option>` : ''}</select>
   <div style="display:flex;gap:8px"><div style="flex:1"><label>Cobrança</label><select class="in" id="eLicCiclo" onchange="planoSel('ciclo')"><option value="">—</option>${CICLOS.map(([v, l]) => `<option value="${v}" ${P.ciclo == v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
   <div style="flex:1"><label>Máx. usuários</label><input class="in" id="eLicMaxU" inputmode="numeric" value="${P.maxU || ''}" oninput="planoSel('max')" placeholder="—"></div></div>
   <label class="check"><input type="checkbox" id="eLicRobo" ${P.robo ? 'checked' : ''} onchange="planoSel('robo')"> 🤖 Robô de atendimento (adicional de ${money(roboAdic())}/mês)</label>
   <label>Valor da cobrança (R$)</label><input class="in" id="eLicValor" inputmode="decimal" value="${P.valor ? moneyIn(P.valor) : ''}" ${P.personalizado ? 'data-mexeu="1"' : ''} oninput="this.dataset.mexeu=1;planoInfo()" placeholder="0,00">
   <div class="hint" id="ePlanoInfo"></div>`;
}
function planoSel(orig) {
  const p = planoCat(val('eLicPlano')),
    mx = $('eLicMaxU'),
    vl = $('eLicValor'),
    cs = $('eLicCiclo');
  if (!mx) return;
  if (orig === 'plano') {
    mx.value = p ? p.maxU : '';
    if (p && !cs.value) cs.value = '1';
    delete vl.dataset.mexeu;
    if (planoGratis(p)) {
      cs.value = '1';
      const a = $('eLicAte'),
        fim = addMonths(today(), p.meses || 1);
      if (a && (!a.value || a.value < fim)) {
        a.value = fim;
        $('eLicAtiva').checked = true;
        infoLic();
      }
    }
  }
  if (p && !vl.dataset.mexeu)
    vl.value = moneyIn(planoValorCiclo(p, cs.value || 1, mx.value, $('eLicRobo') && $('eLicRobo').checked));
  planoInfo();
}
function planoInfo() {
  const h = $('ePlanoInfo');
  if (!h) return;
  const p = planoCat(val('eLicPlano')),
    c = Number(val('eLicCiclo')) || 1,
    mx = parseInt(val('eLicMaxU')) || 0,
    v = num(val('eLicValor')),
    eid = $('eLicPlano').dataset.emp;
  const rb = $('eLicRobo') && $('eLicRobo').checked,
    tab = p ? planoValorCiclo(p, c, mx, rb) : 0,
    us = eid ? usuariosAtivosEmp(eid) : 0;
  if (planoGratis(p)) {
    h.innerHTML = `🎁 Teste grátis de ${p.meses || 1} ${(p.meses || 1) > 1 ? 'meses' : 'mês'} (uma vez por empresa). A licença vale até <b>${val('eLicAte') ? fdate(val('eLicAte')) : '—'}</b>; depois vence e a empresa fica bloqueada até você trocar o plano e registrar o pagamento.${eid && mx ? `<br>Usuários ativos: <b>${us} de ${mx}</b>` : ''}`;
    return;
  }
  h.innerHTML = [
    p
      ? `Valor de tabela: <b>${money(tab)}</b> (${money(planoMensal(p, mx))}/mês${rb ? ' + robô ' + money(roboAdic()) + '/mês' : ''}${c === 12 ? '; anual = ' + PLANO_MESES_ANUAL + ' meses' : ''})${tab && v && Math.abs(v - tab) > 0.004 ? ' · <b style="color:var(--bad)">preço personalizado</b>' : ''}`
      : 'Sem plano: a empresa não tem limite de usuários.',
    eid && mx
      ? `Usuários ativos: <b${us > mx ? ' style="color:var(--bad)"' : ''}>${us} de ${mx}</b>${us > mx ? ' – acima do limite (novos cadastros ficam bloqueados)' : ''}`
      : '',
    p && mx ? '💰 ' + custoPlanoHtml(p, mx) : ''
  ]
    .filter(Boolean)
    .join('<br>');
}
/* ---- planos (master): aba "📋 Planos" do Painel administrativo; tabela em sistema/planos ---- */
function abrirTabelaPlanos() {
  voltarPlanos();
}
function voltarPlanos() {
  if (!soMaster()) return;
  admSt.aba = 'planos';
  abrirAdmin();
}
function gravarTabelaPlanos(lista, msg) {
  const ra = root.planos && root.planos.roboAdic;
  root.planos = { lista, atualizadoEm: Date.now(), por: st.user.nome };
  if (ra != null) root.planos.roboAdic = ra;
  FBM.setDoc(dref('sistema/planos'), root.planos)
    .then(() => toast(msg || 'Planos salvos'))
    .catch(e => toast(msgErro(e)));
}
const empsDoPlano = id => root.empresas.filter(e => planoEmp(e).id === id);
function admPlanosHtml() {
  const l = planosLista(),
    sem = root.empresas.filter(e => !planoEmp(e).id).length;
  return `<div class="hint" style="margin:0 2px 8px">Planos usados no cadastro da empresa. Anual = ${PLANO_MESES_ANUAL} meses; trimestral e semestral = mensal × meses.${sem ? ` <b>${sem}</b> empresa${sem === 1 ? '' : 's'} sem plano vinculado.` : ''}</div>
  ${l
    .map(p => {
      const v = empsDoPlano(p.id),
        mrr = soma(v, e => {
          const P = planoEmp(e);
          return P.ciclo ? nv(P.valor) / P.ciclo : 0;
        });
      return `<div class="item" onclick="formPlano('${p.id}')"><div class="av" style="border-radius:12px">${esc(initials(p.nome))}</div><div class="b"><div class="t">${esc(p.nome)}${p.ativo === false ? ' <span class="tag">Inativo</span>' : ''}</div>
     <div class="s">Até ${p.maxU} usuários · ${planoGratis(p) ? '🎁 grátis por ' + (p.meses || 1) + ' ' + ((p.meses || 1) > 1 ? 'meses' : 'mês') + ' (1 vez por empresa)' : p.porUsuario ? money(p.porUsuario) + ' por usuário/mês' : money(p.mensal) + '/mês · anual ' + money(nv(p.mensal) * PLANO_MESES_ANUAL)}</div>
     <div class="s">${v.length} empresa${v.length === 1 ? '' : 's'}${v.length && !planoGratis(p) ? ' · ' + money(mrr) + '/mês' : ''}${p.desc ? ' · ' + esc(p.desc) : ''}</div>
     <div class="s">💰 ${custoPlanoHtml(p)}</div></div></div>`;
    })
    .join('')}
  ${(() => {
    const r = root.empresas.filter(e => planoEmp(e).robo);
    return `<div class="item" onclick="formRoboAdic()"><div class="av" style="border-radius:12px">🤖</div><div class="b"><div class="t">Adicional: Robô de atendimento</div>
     <div class="s">${money(roboAdic())}/mês · cobrado só das empresas marcadas no cadastro (Plano › 🤖 Robô de atendimento)</div>
     <div class="s">${r.length} empresa${r.length === 1 ? '' : 's'}${r.length ? ' · ' + money(r.length * roboAdic()) + '/mês' : ''} · cobre o Cloudflare (grátis até ~20 empresas com robô; depois US$ 5/mês)</div></div></div>`;
  })()}
  <div class="btns"><button class="btn full" onclick="formPlano()">${ic('plus')}Novo plano</button><button class="btn sec full" onclick="restaurarTabelaPlanos()">Restaurar planos padrão</button></div>`;
}
function formPlano(id) {
  if (!soMaster()) return;
  const p = id ? planoCat(id) : null;
  if (id && !p) return toast('Plano não encontrado');
  const q = p || {},
    pu = planoGratis(p) ? 2 : p && p.porUsuario ? 1 : 0,
    nE = id ? empsDoPlano(id).length : 0;
  openSheet(
    p ? '📋 Editar plano' : '📋 Novo plano',
    `
  <label>Nome do plano *</label><input class="in" id="plNome" value="${esc(q.nome || '')}" placeholder="Ex: Profissional">
  <label>Máximo de usuários *</label><input class="in" id="plMax" inputmode="numeric" value="${q.maxU || ''}" oninput="plInfo()" placeholder="Ex: 15">
  <label>Tipo de preço</label><div class="chips"><button type="button" class="chip plTp ${pu === 0 ? 'on' : ''}" data-v="0" onclick="plTipo(0)">Valor fixo por mês</button><button type="button" class="chip plTp ${pu === 1 ? 'on' : ''}" data-v="1" onclick="plTipo(1)">Por usuário/mês</button><button type="button" class="chip plTp ${pu === 2 ? 'on' : ''}" data-v="2" onclick="plTipo(2)">🎁 Grátis (teste)</button></div>
  <div id="plMesesBox" style="display:${pu === 2 ? '' : 'none'}"><label>Duração do teste (meses)</label><input class="in" id="plMeses" inputmode="numeric" value="${q.meses || 1}" oninput="plInfo()"></div>
  <div id="plPrecoBox" style="display:${pu === 2 ? 'none' : ''}">
  <label id="plPrecoL">${pu === 1 ? 'Preço por usuário/mês (R$) *' : 'Preço mensal (R$) *'}</label><input class="in" id="plPreco" inputmode="decimal" value="${p && pu !== 2 ? moneyIn(pu ? p.porUsuario : p.mensal) : ''}" oninput="plInfo()" placeholder="0,00"></div>
  ${(() => {
    const c0 = p ? planoCustos(p) : null,
      ex = c0 && !c0.estimado,
      exC = c0 && !c0.cfEstimado;
    return `<div style="display:flex;gap:8px"><div style="flex:1"><label>Firebase mín. (R$/mês)</label><input class="in" id="plFbMin" inputmode="decimal" value="${ex ? moneyIn(c0.fbMin) : ''}" oninput="plInfo()" placeholder="auto"></div><div style="flex:1"><label>Firebase máx. (R$/mês)</label><input class="in" id="plFbMax" inputmode="decimal" value="${ex ? moneyIn(c0.fbMax) : ''}" oninput="plInfo()" placeholder="auto"></div></div>
  <div style="display:flex;gap:8px"><div style="flex:1"><label>🤖 Robô Cloudflare mín.</label><input class="in" id="plCfMin" inputmode="decimal" value="${exC ? moneyIn(c0.cfMin) : ''}" oninput="plInfo()" placeholder="auto"></div><div style="flex:1"><label>🤖 Robô Cloudflare máx.</label><input class="in" id="plCfMax" inputmode="decimal" value="${exC ? moneyIn(c0.cfMax) : ''}" oninput="plInfo()" placeholder="auto"></div></div>
  <div class="hint">Só informativo: custo de operação estimado (planilha). Em branco = calculado pelo nº de usuários. Robô: Cloudflare grátis até ~20 empresas com robô; acima, US$ 5/mês rateado. WhatsApp não entra: cada empresa usa o próprio número e a Meta cobra direto dela.</div>`;
  })()}
  <label>Descrição (opcional)</label><input class="in" id="plDesc" value="${esc(q.desc || '')}" placeholder="Ex: ideal para equipes de até 15 pessoas">
  <label class="check"><input type="checkbox" id="plAtivo" ${q.ativo === false ? '' : 'checked'}> Disponível para vincular a empresas</label>
  ${nE ? `<label class="check"><input type="checkbox" id="plAplicar" checked> Atualizar as ${nE} empresa${nE === 1 ? '' : 's'} deste plano (nome, máx. de usuários e valor; quem tem preço personalizado mantém o valor)</label>` : ''}
  <div class="card" id="plInfo" style="font-size:14px"></div>
  <div class="btns"><button class="btn full" onclick="salvarPlano('${id || ''}')">${ic('check')}Salvar plano</button>
  ${p ? `<button class="btn ghost full" onclick="excluirPlano('${id}')">${ic('trash')}Excluir plano</button>` : ''}
  <button class="btn sec full" onclick="voltarPlanos()">Voltar</button></div>`
  );
  $('sheet').dataset.plpu = pu;
  plInfo();
}
function plTipo(v) {
  $('sheet').dataset.plpu = v;
  document.querySelectorAll('.plTp').forEach(c => c.classList.toggle('on', c.dataset.v == v));
  $('plMesesBox').style.display = v == 2 ? '' : 'none';
  $('plPrecoBox').style.display = v == 2 ? 'none' : '';
  $('plPrecoL').textContent = v == 1 ? 'Preço por usuário/mês (R$) *' : 'Preço mensal (R$) *';
  plInfo();
}
function plInfo() {
  const h = $('plInfo');
  if (!h) return;
  const tp = $('sheet').dataset.plpu,
    mx = parseInt(val('plMax')) || 0,
    fa = val('plFbMin'),
    fz = val('plFbMax'),
    ca = val('plCfMin'),
    cz = val('plCfMax');
  const custo = q =>
    mx
      ? '<br>💰 ' +
        custoPlanoHtml(
          Object.assign(
            q,
            { maxU: mx },
            fa && fz ? { fbMin: num(fa), fbMax: num(fz) } : {},
            ca && cz ? { cfMin: num(ca), cfMax: num(cz) } : {}
          ),
          mx
        )
      : '';
  if (tp == 2) {
    const m = parseInt(val('plMeses')) || 1;
    h.innerHTML =
      `🎁 Teste grátis de <b>${m} ${m > 1 ? 'meses' : 'mês'}</b>: ao vincular, a licença vale até hoje + ${m} ${m > 1 ? 'meses' : 'mês'}, valor R$ 0,00. Cada empresa só pode usar uma vez.` +
      custo({ mensal: 0 });
    return;
  }
  const v = num(val('plPreco')),
    pu = tp == 1,
    m = pu ? v * mx : v;
  h.innerHTML =
    (v > 0 && (!pu || mx)
      ? `Mensal: <b>${money(m)}</b>${pu ? ` (${mx} usuários)` : ''}<br>Trimestral: ${money(m * 3)} · Semestral: ${money(m * 6)} · Anual: <b>${money(m * PLANO_MESES_ANUAL)}</b>`
      : 'Informe o preço e o máximo de usuários para ver os valores por período.') +
    (v > 0 ? custo(pu ? { mensal: 0, porUsuario: v } : { mensal: v }) : '');
}
function salvarPlano(id) {
  if (!soMaster()) return;
  const nome = val('plNome').trim(),
    mx = parseInt(val('plMax')) || 0,
    tp = Number($('sheet').dataset.plpu) || 0,
    gr = tp === 2,
    pu = tp === 1,
    v = gr ? 0 : num(val('plPreco')),
    ms = Math.max(1, parseInt(val('plMeses')) || 1);
  if (!nome) return toast('Informe o nome do plano');
  if (!(mx > 0)) return toast('Informe o máximo de usuários');
  if (!gr && !(v > 0)) return toast('Informe o preço');
  if (gr && planosLista().some(p => p.id !== id && planoGratis(p))) return toast('Já existe um plano de teste grátis');
  const lista = planosLista().map(p => Object.assign({}, p)),
    k = s => semAcento(s).toLowerCase().trim();
  if (lista.some(p => p.id !== id && k(p.nome) === k(nome))) return toast('Já existe um plano com esse nome');
  const q = {
    id: id || 'p' + uid(),
    nome,
    maxU: mx,
    mensal: pu ? 0 : v,
    desc: val('plDesc'),
    ativo: $('plAtivo').checked
  };
  if (pu) q.porUsuario = v;
  if (gr) {
    q.gratis = true;
    q.meses = ms;
  }
  const fa = val('plFbMin'),
    fz = val('plFbMax');
  if (fa && fz) {
    q.fbMin = num(fa);
    q.fbMax = num(fz);
    if (q.fbMax < q.fbMin) return toast('Firebase máx. menor que o mín.');
  }
  const ca = val('plCfMin'),
    cz = val('plCfMax');
  if (ca && cz) {
    q.cfMin = num(ca);
    q.cfMax = num(cz);
    if (q.cfMax < q.cfMin) return toast('Robô máx. menor que o mín.');
  }
  const i = lista.findIndex(p => p.id === id);
  if (i >= 0) lista[i] = q;
  else lista.push(q);
  let n = 0;
  if (id && $('plAplicar') && $('plAplicar').checked)
    empsDoPlano(id).forEach(e => {
      const P = planoEmp(e),
        c = Number(P.ciclo) || 1;
      const nP = Object.assign({}, P, { nome, maxU: pu ? Math.min(Number(P.maxU) || mx, mx) : mx });
      nP.tabela = planoValorCiclo(q, c, nP.maxU, P.robo);
      if (!P.personalizado || gr) nP.valor = nP.tabela;
      e.licenca = Object.assign({}, e.licenca, { plano: nP });
      n++;
    });
  if (n) save();
  gravarTabelaPlanos(
    lista,
    `Plano ${nome} ${id ? 'salvo' : 'criado'}${n ? ` · ${n} empresa${n === 1 ? '' : 's'} atualizada${n === 1 ? '' : 's'}` : ''}`
  );
  voltarPlanos();
}
function excluirPlano(id) {
  if (!soMaster()) return;
  const p = planoCat(id),
    n = empsDoPlano(id).length,
    l = planosLista();
  if (!p) return;
  if (n)
    return toast(
      `Plano vinculado a ${n} empresa${n === 1 ? '' : 's'}. Troque o plano delas ou desmarque “Disponível” para escondê-lo.`
    );
  if (l.length <= 1) return toast('Deixe pelo menos um plano cadastrado');
  askConfirm(
    `Excluir o plano ${p.nome}?`,
    () => {
      gravarTabelaPlanos(
        l.filter(x => x.id !== id).map(x => Object.assign({}, x)),
        'Plano excluído'
      );
      voltarPlanos();
    },
    'Excluir'
  );
}
function restaurarTabelaPlanos() {
  if (!soMaster()) return;
  askConfirm(
    'Voltar os planos padrão (Teste grátis, Start, Equipe, Empresa, Business, Corporativo, Enterprise) para os valores da planilha? Os planos que você criou continuam.',
    () => {
      const pad = PLANOS_PADRAO.map(p => Object.assign({}, p)),
        ids = pad.map(p => p.id);
      gravarTabelaPlanos(
        pad.concat(
          planosLista()
            .filter(p => !ids.includes(p.id))
            .map(p => Object.assign({}, p))
        ),
        'Planos padrão restaurados'
      );
      voltarPlanos();
    },
    'Restaurar'
  );
}
/* ---- recibo em PDF do pagamento da assinatura ---- */
function recNumPlano(e, p) {
  if (p.nRec) return p.nRec;
  const l = ((e.licenca || {}).pagamentos || []).slice().sort((a, b) => (a.em || 0) - (b.em || 0));
  return (p.data || '').replace(/-/g, '').slice(2) + '-' + String(l.indexOf(p) + 1).padStart(3, '0');
}
const recNomePlano = (e, p) =>
  `Recibo-MEPRO-APP-${recNumPlano(e, p)}-${semAcento(e.nome)
    .replace(/[^a-z0-9]+/gi, '-')
    .replace(/^-|-$/g, '')}.pdf`;
function pagPlano(eid, pid) {
  const e = root.empresas.find(x => x.id === eid),
    p = e && ((e.licenca || {}).pagamentos || []).find(x => x.id === pid);
  return p ? { e, p } : null;
}
function pdfReciboPlano(e, p) {
  const sp = root.suporte || {},
    doc = criarPDF(),
    M = doc.M,
    W = doc.W,
    larg = W - 2 * M,
    AZ = '#3D5AFE',
    P = (e.licenca || {}).plano || {},
    nr = recNumPlano(e, p);
  doc.ret(0, doc.H - 84, W, 84, AZ);
  doc.texto(M, doc.H - 36, 'MEPRO APP', 17, { bold: true, cor: '#ffffff' });
  doc.texto(M, doc.H - 52, [sp.nome, sp.doc].filter(Boolean).join('  ·  ') || 'Sistema de gestão', 8.5, {
    cor: '#e6eaff',
    max: larg - 190
  });
  doc.texto(M, doc.H - 65, [sp.whatsapp ? fmtTel(sp.whatsapp) : '', sp.email].filter(Boolean).join('  ·  '), 8.5, {
    cor: '#e6eaff',
    max: larg - 190
  });
  doc.texto(W - M, doc.H - 38, 'RECIBO', 15, { bold: true, cor: '#ffffff', align: 'right' });
  doc.texto(W - M, doc.H - 55, 'Nº ' + nr, 9.5, { cor: '#e6eaff', align: 'right' });
  doc.y = doc.H - 108;
  doc.ret(M, doc.y - 34, larg, 34, '#f3f5ff');
  doc.texto(M + 12, doc.y - 22, 'VALOR RECEBIDO', 9, { bold: true, cor: AZ });
  doc.texto(W - M - 12, doc.y - 23, money(p.valor), 16, { bold: true, cor: AZ, align: 'right' });
  doc.y -= 48;
  const per = p.meses + ' ' + (p.meses > 1 ? 'meses' : 'mês'),
    pl = (P.nome ? 'plano ' + P.nome + ', ' : '') + cicloNome(p.meses).toLowerCase();
  const txt = `Recebemos de ${e.nome}${docEmp(e) ? ', ' + docTxt(e) : ''}, a importância de ${money(p.valor)} (${valorExtenso(p.valor)}), referente à assinatura do sistema MEPRO APP (${pl}), período de ${per}${p.ate ? ', com licença válida até ' + fdate(p.ate) : ''}, dando por este recibo plena e geral quitação do valor recebido.`;
  pdfQuebrar(txt, 11, larg).forEach(l => {
    doc.texto(M, doc.y - 10, l, 11);
    doc.y -= 16;
  });
  doc.y -= 10;
  pdfTabela(
    doc,
    [
      { t: 'Descrição', w: larg - 330 },
      { t: 'Pagamento', w: 105 },
      { t: 'Válida até', w: 105 },
      { t: 'Valor', w: 120, align: 'right' }
    ],
    [
      {
        c: [
          `Assinatura MEPRO APP${P.nome ? ' – ' + P.nome : ''} (${per})`,
          fdate(p.data),
          p.ate ? fdate(p.ate) : '—',
          money(p.valor)
        ]
      }
    ]
  );
  [
    ['Forma de pagamento', p.forma],
    ['Observação', p.obs],
    ['Recebido por', p.por]
  ]
    .filter(x => x[1])
    .forEach(([k, v]) => {
      doc.texto(M, doc.y - 9, k + ':', 9.5, { cor: '#61727c' });
      doc.texto(M + 125, doc.y - 9, v, 9.5, { max: larg - 125 });
      doc.y -= 14;
    });
  doc.garantir(120);
  doc.y -= 16;
  doc.texto(
    M,
    doc.y - 8,
    `${sp.cidade ? sp.cidade + ', ' : ''}${new Date(p.data + 'T12:00').toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })}.`,
    9.5
  );
  doc.y -= 70;
  const cw = (larg - 40) / 2,
    x = M + (larg - cw) / 2;
  doc.linha(x, doc.y, x + cw, doc.y, '#16232b', 0.8);
  doc.texto(x + cw / 2, doc.y - 13, sp.nome || 'MEPRO APP', 9.5, { bold: true, align: 'center' });
  if (sp.doc) doc.texto(x + cw / 2, doc.y - 26, sp.doc, 8.5, { align: 'center', cor: '#61727c' });
  return doc.finalizar('Recibo ' + nr);
}
function reciboPlano(eid, pid, wa) {
  const R = pagPlano(eid, pid);
  if (!R) return toast('Pagamento não encontrado');
  const { e, p } = R;
  let u8;
  try {
    u8 = pdfReciboPlano(e, p);
  } catch (err) {
    console.error(err);
    return toast('Erro ao gerar o recibo');
  }
  if (wa)
    enviarPdfWhats(
      recNomePlano(e, p),
      u8,
      e.telefone,
      `Olá ${(e.proprietario || e.nome || '').split(' ')[0]}! Segue o recibo do pagamento da assinatura do MEPRO APP (${money(p.valor)}), recebido em ${fdate(p.data)}${p.ate ? '. Licença válida até ' + fdate(p.ate) : ''}. Obrigado!`
    );
  else entregarArquivo(recNomePlano(e, p), 'application/pdf', u8);
}
function reciboPlanoOpcoes(eid, pid, depois) {
  if (!soMaster()) return;
  const R = pagPlano(eid, pid);
  if (!R) return toast('Pagamento não encontrado');
  const { e, p } = R,
    P = (e.licenca || {}).plano || {};
  if (!depois) _regVolta = 'empresa';
  openSheet(
    '🧾 Recibo do pagamento',
    `${depois ? '<div class="hint" style="margin-top:0;color:var(--ok)">✓ Pagamento registrado.</div>' : ''}
  <div class="card"><div class="kv"><span>Recibo</span><span>Nº ${esc(recNumPlano(e, p))}</span></div>
   <div class="kv"><span>Empresa</span><span>${esc(e.nome)}</span></div>
   <div class="kv"><span>Referente</span><span>Assinatura${P.nome ? ' ' + esc(P.nome) : ''} · ${p.meses} ${p.meses > 1 ? 'meses' : 'mês'}</span></div>
   <div class="kv"><span>Pago em</span><span>${fdate(p.data)}${p.forma ? ' · ' + esc(p.forma) : ''}</span></div>
   ${p.ate ? `<div class="kv"><span>Licença até</span><span>${fdate(p.ate)}</span></div>` : ''}
   <div class="total"><span>Valor</span><span>${money(p.valor)}</span></div></div>
  <div class="btns"><button class="btn full" onclick="reciboPlano('${eid}','${pid}')">📄 Baixar recibo em PDF</button><button class="btn ok full" onclick="reciboPlano('${eid}','${pid}',1)">💬 Enviar pelo WhatsApp</button>
  <button class="btn sec full" onclick="${_regVolta === 'admin' ? 'abrirAdmin()' : `formEmpresa('${eid}')`}">Voltar</button></div>`
  );
}

/* adicional do robô de atendimento (sistema/planos.roboAdic) */
function formRoboAdic() {
  if (!soMaster()) return;
  const n = root.empresas.filter(e => planoEmp(e).robo).length;
  openSheet(
    '🤖 Adicional do robô',
    `<label>Valor mensal do adicional (R$) *</label><input class="in" id="raVal" inputmode="decimal" value="${moneyIn(roboAdic())}">
  <div class="hint">Somado ao plano só das empresas com “🤖 Robô de atendimento” marcado no cadastro. Anual = ${PLANO_MESES_ANUAL} meses. Teste grátis não cobra. Hoje: ${n} empresa${n === 1 ? '' : 's'}.</div>
  ${n ? `<label class="check"><input type="checkbox" id="raAplicar" checked> Atualizar o valor das ${n} empresa${n === 1 ? '' : 's'} (quem tem preço personalizado mantém o valor)</label>` : ''}
  <div class="btns"><button class="btn full" onclick="salvarRoboAdic()">${ic('check')}Salvar</button><button class="btn sec full" onclick="voltarPlanos()">Voltar</button></div>`
  );
}
function salvarRoboAdic() {
  if (!soMaster()) return;
  const v = num(val('raVal'));
  if (!(v >= 0) || val('raVal').trim() === '') return toast('Informe o valor');
  const P0 = Object.assign({ lista: planosLista() }, root.planos || {}, {
    roboAdic: v,
    atualizadoEm: Date.now(),
    por: st.user.nome
  });
  root.planos = P0;
  FBM.setDoc(dref('sistema/planos'), P0)
    .then(() => {
      let k = 0;
      if ($('raAplicar') && $('raAplicar').checked)
        root.empresas
          .filter(e => planoEmp(e).robo)
          .forEach(e => {
            const P = planoEmp(e),
              pc = planoCat(P.id);
            if (!pc) return;
            const nP = Object.assign({}, P, { roboValor: v, tabela: planoValorCiclo(pc, P.ciclo || 1, P.maxU, true) });
            if (!P.personalizado) nP.valor = nP.tabela;
            e.licenca = Object.assign({}, e.licenca, { plano: nP });
            k++;
          });
      if (k) save();
      toast('Adicional salvo' + (k ? ` · ${k} empresa${k === 1 ? '' : 's'} atualizada${k === 1 ? '' : 's'}` : ''));
      voltarPlanos();
    })
    .catch(e => toast(msgErro(e)));
}
