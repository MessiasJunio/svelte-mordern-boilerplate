/* ================= TRANSPORTE / FRETES DE COMBUSTÍVEL (carretas tanque) ================= */
/* ramo 'transporte' do setor serviços: fretes (viagens), frota (cavalos/carretas tanque) e motoristas */
const ehTransporte = e => {
  e = e || (typeof emp === 'function' ? emp() : null);
  return (
    !!e &&
    setorEmp(e) === 'servicos' &&
    (e.segmento === 'transporte' ||
      e.segmento === 'graos' ||
      (e.segmento === 'outro' && /frete|transport|carreta|tanque|combust|gr[aã]o|granel/i.test(e.segmentoOutro || '')))
  );
};
/* sub-ramo 'graos' (transporte graneleiro / agro): mesmo módulo, mesmas coleções; no grãos o campo `litros` guarda kg */
const ehGraos = e => {
  e = e || (typeof emp === 'function' ? emp() : null);
  return (
    !!e &&
    setorEmp(e) === 'servicos' &&
    (e.segmento === 'graos' ||
      (e.segmento === 'outro' && /gr[aã]o|granel|soja|milho|graneleir/i.test(e.segmentoOutro || '')))
  );
};
const trG = () => ehGraos();
IC.truck =
  '<path d="M1 6h13v10H1zM14 9h4l4 4v3h-8"/><circle cx="5.5" cy="17.5" r="2"/><circle cx="17.5" cy="17.5" r="2"/>';
IC.tanque =
  '<rect x="1.5" y="6" width="15" height="8" rx="4"/><path d="M16.5 9h3l3 3v3h-6M5 14v1M12 14v1"/><circle cx="6" cy="17.5" r="1.8"/><circle cx="18.5" cy="17.5" r="1.8"/>';
IC.grao =
  '<path d="M1 10h13v6H1zM14 11h4l4 3v2h-8"/><path d="M2 10c1.5-4 9.5-4 11 0"/><circle cx="5.5" cy="17.5" r="2"/><circle cx="17.5" cy="17.5" r="2"/>';
IC.cnh =
  '<rect x="2" y="5" width="20" height="14" rx="2"/><circle cx="8" cy="11" r="2.5"/><path d="M4.5 17a3.5 3.5 0 0 1 7 0M14 9h5M14 13h5"/>';
const TR_VIEWS = [
  ['inicio', 'Início', 'home'],
  ['fretes', 'Fretes', 'tanque'],
  ['frota', 'Frota', 'truck'],
  ['motoristas', 'Motorist.', 'cnh'],
  ['clientes', 'Clientes', 'users'],
  ['relatorios', 'Relatórios', 'chart']
];
const PROD_COMB = [
  'Gasolina C comum',
  'Gasolina C aditivada',
  'Gasolina A',
  'Etanol hidratado (EHC)',
  'Etanol anidro (EAC)',
  'Diesel S10',
  'Diesel S10 aditivado',
  'Diesel S500',
  'Diesel marítimo',
  'Biodiesel (B100)',
  'Querosene de aviação (QAV-1)',
  'Gasolina de aviação (AVGAS)',
  'Óleo combustível',
  'Arla 32'
];
const FR_ST = [
  ['programado', 'Programado', 'pri'],
  ['carregado', 'Carregado', 'warn'],
  ['transito', 'Em trânsito', 'warn'],
  ['entregue', 'Entregue', 'ok'],
  ['cancelado', 'Cancelado', '']
];
const frSt = k => FR_ST.find(x => x[0] === k) || FR_ST[0];
const COBR = [
  ['m3', 'Por m³ (1.000 litros)'],
  ['km', 'Por km rodado'],
  ['fechado', 'Valor fechado da viagem']
];
const CUSTOS_FR = [
  'Diesel (abastecimento)',
  'Pedágio',
  'Diária / alimentação',
  'Arla 32',
  'Chapa / descarga',
  'Balsa / travessia',
  'Lavagem / descontaminação do tanque',
  'Manutenção na viagem',
  'Pernoite / estacionamento',
  'Escolta',
  'Outros'
];
const TIPOS_VEIC = [
  ['cavalo', 'Cavalo mecânico'],
  ['carreta', 'Semirreboque tanque'],
  ['truck', 'Caminhão tanque (truck/toco)'],
  ['bitrem', 'Bitrem / rodotrem tanque']
];
const tipoVeicNome = k => (trTipos().find(x => x[0] === k) || [, k || '—'])[1];
const DOCS_VEIC = [
  ['crlv', 'CRLV (licenciamento)'],
  ['civ', 'CIV – inspeção veicular (Inmetro)'],
  ['cipp', 'CIPP – inspeção do tanque'],
  ['antt', 'RNTRC / ANTT'],
  ['tacografo', 'Aferição do tacógrafo'],
  ['seguro', 'Seguro (RCTR-C / RC-DC / ambiental)'],
  ['licamb', 'Licença ambiental (produtos perigosos)']
];
const DOCS_MOT = [
  ['cnhVal', 'CNH'],
  ['moppVal', 'Curso MOPP'],
  ['asoVal', 'ASO / exame toxicológico']
];
/* ---- versão grãos (graneleiro) ---- */
const PROD_GRAO = [
  'Soja',
  'Milho',
  'Trigo',
  'Sorgo',
  'Arroz em casca',
  'Feijão',
  'Café em grão',
  'Caroço de algodão',
  'Algodão em pluma (fardos)',
  'Milheto',
  'Aveia',
  'Cevada',
  'Girassol',
  'Canola',
  'Farelo de soja',
  'Fertilizante / adubo (retorno)',
  'Calcário (retorno)'
];
const COBR_G = [
  ['ton', 'Por tonelada'],
  ['saca', 'Por saca (60 kg)'],
  ['km', 'Por km rodado'],
  ['fechado', 'Valor fechado da viagem']
];
const CUSTOS_G = [
  'Diesel (abastecimento)',
  'Pedágio',
  'Diária / alimentação',
  'Arla 32',
  'Chapa / descarga',
  'Taxa de balança / pesagem',
  'Classificação da carga',
  'Lona / amarração',
  'Fila / estadia no armazém ou porto',
  'Balsa / travessia',
  'Manutenção na viagem',
  'Pernoite / estacionamento',
  'Outros'
];
const TIPOS_VEIC_G = [
  ['cavalo', 'Cavalo mecânico'],
  ['carreta', 'Semirreboque graneleiro / basculante'],
  ['truck', 'Caminhão graneleiro (truck/toco)'],
  ['bitrem', 'Bitrem / rodotrem / vanderleia graneleiro']
];
const DOCS_VEIC_G = [
  ['crlv', 'CRLV (licenciamento)'],
  ['antt', 'RNTRC / ANTT'],
  ['aet', 'AET – autorização especial de trânsito (bitrem/rodotrem)'],
  ['tacografo', 'Aferição do tacógrafo'],
  ['seguro', 'Seguro (RCTR-C / RC-DC)']
];
const DOCS_MOT_G = [
  ['cnhVal', 'CNH'],
  ['asoVal', 'ASO / exame toxicológico']
];
const trProd = () => (trG() ? PROD_GRAO : PROD_COMB),
  trCobr = () => (trG() ? COBR_G : COBR),
  trCustos = () => (trG() ? CUSTOS_G : CUSTOS_FR),
  trTipos = () => (trG() ? TIPOS_VEIC_G : TIPOS_VEIC),
  trDocsV = () => (trG() ? DOCS_VEIC_G : DOCS_VEIC),
  trDocsM = () => (trG() ? DOCS_MOT_G : DOCS_MOT);
const trViews = () => (trG() ? TR_VIEWS.map(v => (v[0] === 'fretes' ? ['fretes', 'Fretes', 'grao'] : v)) : TR_VIEWS);
const TRX = {
  c: {
    qtdK: 'Litros',
    qtdT: 'Litros transportados',
    qtdMes: 'Litros no mês',
    qtdCarr: 'Litros carregados',
    comp: 'Comp.',
    compL: 'Compartimento',
    carga: 'Carga por compartimento',
    addComp: 'Adicionar compartimento',
    falta: 'Falta',
    faltaM: 'falta',
    desc: 'Desconto por falta',
    descs: 'Descontos por falta',
    descarga: 'Litros descarregados',
    descargaV: 'Descarregado',
    descPh: 'Medido no destino',
    tol: 'Tolerância de falta (%)',
    preco: 'Valor do litro para desconto de falta (R$)',
    prodPh: 'Ex: Diesel S10',
    orig: 'Origem (base / distribuidora) *',
    origPh: 'Ex: Base Ipiranga – Manaus/AM',
    dest: 'Destino (posto / cliente final) *',
    destPh: 'Ex: Posto Estrela – Itacoatiara/AM',
    carreta: 'Carreta tanque',
    carretas: 'Tanques',
    porProd: 'Litros por produto',
    freteMedio: 'Frete médio por m³',
    ico: '🛢️',
    faltaTol: 'Falta acima da tolerância',
    infQtd: 'Informe os litros carregados',
    infDesc: 'Informe os litros descarregados e o km final, depois salve',
    tolHint: 'Comum: 0,3% a 0,5% para combustíveis (evaporação e temperatura).',
    compsL: 'Compartimentos (litros, separados por vírgula)',
    compsPh: 'Ex: 5000, 5000, 10000, 10000, 15000',
    modeloPh: 'Ex: R 450, Tanque 45 mil',
    motHint:
      'MOPP é obrigatório para o transporte de combustíveis (produtos perigosos). O app avisa 30 dias antes de vencer.'
  },
  g: {
    qtdK: 'Peso',
    qtdT: 'Peso transportado',
    qtdMes: 'Peso no mês',
    qtdCarr: 'Peso carregado',
    comp: 'Caixa',
    compL: 'Caixa',
    carga: 'Carga (peso na balança de origem)',
    addComp: 'Adicionar caixa / carreta',
    falta: 'Quebra',
    faltaM: 'quebra',
    desc: 'Desconto por quebra',
    descs: 'Descontos por quebra',
    descarga: 'Peso no destino (kg)',
    descargaV: 'Peso no destino',
    descPh: 'Ex: 37.800',
    tol: 'Tolerância de quebra (%)',
    preco: 'Valor da saca (60 kg) para desconto da quebra (R$)',
    prodPh: 'Ex: Soja',
    orig: 'Origem (fazenda / armazém) *',
    origPh: 'Ex: Fazenda Santa Rita – Sorriso/MT',
    dest: 'Destino (armazém / porto / indústria) *',
    destPh: 'Ex: Terminal Miritituba – Itaituba/PA',
    carreta: 'Carreta graneleira',
    carretas: 'Carretas',
    porProd: 'Peso por produto',
    freteMedio: 'Frete médio por tonelada',
    ico: '🌾',
    faltaTol: 'Quebra acima da tolerância',
    infQtd: 'Informe o peso carregado (kg)',
    infDesc: 'Informe o peso no destino (ticket da balança) e o km final, depois salve',
    tolHint: 'Comum: 0,25% a 0,5% para grãos (umidade, poeira e perdas no trajeto).',
    compsL: 'Capacidade por caixa (kg, separadas por vírgula)',
    compsPh: 'Ex: 18000, 19000 (bitrem)',
    modeloPh: 'Ex: R 450, Graneleiro 9 eixos',
    motHint: 'Exame toxicológico é obrigatório para CNH C, D e E. O app avisa 30 dias antes de vencer.'
  }
};
const tx = k => TRX[trG() ? 'g' : 'c'][k];
const sacasFmt = v => ((Number(v) || 0) / 60).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' sc';
const cobrUn = f =>
  f.cobranca === 'km'
    ? '/km'
    : f.cobranca === 'fechado'
      ? 'fechado'
      : f.cobranca === 'saca'
        ? '/saca'
        : f.cobranca === 'ton'
          ? '/t'
          : '/m³';
const fretes = () => db.fretes || (db.fretes = []);
const frota = () => db.frota || (db.frota = []);
const motoristas = () => db.motoristas || (db.motoristas = []);
const veic = id => frota().find(v => v.id === id);
const motor = id => motoristas().find(m => m.id === id);
const trCfg = () =>
  Object.assign({ tolerancia: 0.5, precoFalta: 0, comissao: 10, cobranca: 'm3', valorUnit: 0 }, db.config.transp || {});
const podeFr = () => pode('servicos');
function frGuard(k) {
  if (!ehTransporte()) {
    toast('Disponível apenas para o ramo Transporte / Fretes');
    return false;
  }
  if (k && !recGuard(k)) return false;
  if (!podeFr()) {
    toast('Seu perfil não tem permissão para isso');
    return false;
  }
  return true;
}
const litrosFmt = v => {
  v = Number(v) || 0;
  if (trG())
    return Math.abs(v) >= 1000
      ? (v / 1000).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' t'
      : v.toLocaleString('pt-BR', { maximumFractionDigits: 0 }) + ' kg';
  return v.toLocaleString('pt-BR', { maximumFractionDigits: 0 }) + ' L';
};
const kmFmt = v => (Number(v) || 0).toLocaleString('pt-BR', { maximumFractionDigits: 0 }) + ' km';
const placaV = id => {
  const v = veic(id);
  return v ? v.placa : '';
};
const DOC_LISTA = { vencido: 'Docs vencidos', avencer: 'Docs a vencer', ok: 'Docs em dia' };

/* ---- cálculos do frete ---- */
const frLitros = f => (f.itens || []).reduce((a, i) => a + nv(i.litros), 0);
const frKm = f => {
  const d = nv(f.kmFim) - nv(f.kmIni);
  return d > 0 ? d : nv(f.distancia);
};
const frBase = f => (f.basePeso === 'destino' && frEntregue(f) !== null ? frEntregue(f) : frLitros(f));
function frValor(f) {
  const u = nv(f.valorUnit),
    q = frBase(f);
  return f.cobranca === 'km'
    ? u * frKm(f)
    : f.cobranca === 'fechado'
      ? u
      : f.cobranca === 'saca'
        ? (u * q) / 60
        : (u * q) / 1000;
}
const frEntregue = f => (f.litrosEntregues === '' || f.litrosEntregues == null ? null : nv(f.litrosEntregues));
function frFalta(f) {
  const e = frEntregue(f);
  if (e === null) return null;
  const c = frLitros(f),
    dif = c - e,
    tol = (c * nv(f.tolerancia)) / 100,
    exc = Math.max(0, dif - tol);
  return {
    dif,
    tol,
    exc,
    desc: exc * (trG() ? nv(f.precoFalta) / 60 : nv(f.precoFalta)),
    pct: c ? (dif / c) * 100 : 0
  };
}
const frCustos = f => (f.custos || []).reduce((a, c) => a + nv(c.valor), 0);
const frComissao = f => (frValor(f) * nv(f.comissao)) / 100;
function frRes(f) {
  const v = frValor(f),
    fa = frFalta(f),
    d = fa ? fa.desc : 0,
    c = frCustos(f),
    cm = frComissao(f);
  return { valor: v, descFalta: d, receita: v - d, custos: c, comissao: cm, lucro: v - d - c - cm };
}
const frAndamento = f => ['programado', 'carregado', 'transito'].includes(f.status);
const frAReceber = f => f.status === 'entregue' && !f.recebido;
const frData = f => f.dataCarga || '';
const frRota = f => [f.origem, f.destino].filter(Boolean).map(esc).join(' → ') || '—';

/* ---- documentos (vencimentos) ---- */
function docSit(d) {
  if (!d) return null;
  const t = today();
  return d < t ? 'vencido' : d <= addDays(t, 30) ? 'avencer' : 'ok';
}
const DOC_ST = { vencido: ['Vencido', 'bad'], avencer: ['Vence em 30 dias', 'warn'], ok: ['Em dia', 'ok'] };
function trAlertas() {
  const l = [];
  frota()
    .filter(v => v.ativo !== false)
    .forEach(v =>
      trDocsV().forEach(([k, n]) => {
        const d = (v.docs || {})[k],
          s = docSit(d);
        if (s && s !== 'ok') l.push({ q: v.placa, n, d, s, fn: `verVeic('${v.id}')`, ico: '🚛' });
      })
    );
  motoristas()
    .filter(m => m.ativo !== false)
    .forEach(m =>
      trDocsM().forEach(([k, n]) => {
        const d = m[k],
          s = docSit(d);
        if (s && s !== 'ok') l.push({ q: m.nome, n, d, s, fn: `verMot('${m.id}')`, ico: '🪪' });
      })
    );
  return l.sort((a, b) => a.d.localeCompare(b.d));
}
const alertaHtml = a =>
  `<div class="item" onclick="${a.fn}"><div class="av" style="border-radius:12px">${a.ico}</div><div class="b"><div class="t">${esc(a.q)}</div><div class="s">${esc(a.n)} · ${fdate(a.d)}</div></div><div class="r"><span class="tag ${DOC_ST[a.s][1]}">${a.s === 'vencido' ? 'Vencido' : diffDays(today(), a.d) + ' dia(s)'}</span></div></div>`;
function piorDoc(datas) {
  const s = datas.map(docSit).filter(Boolean);
  return s.includes('vencido') ? 'vencido' : s.includes('avencer') ? 'avencer' : s.length ? 'ok' : null;
}

/* ================= INÍCIO ================= */
function vInicioTransp() {
  const t = today(),
    ym = t.slice(0, 7),
    F = fretes(),
    fin = pode('financeiro');
  const mpx = recOn('frota') ? mfProximas().filter(p => p.s !== 'ok') : [];
  const and = F.filter(frAndamento).sort((a, b) => frData(a).localeCompare(frData(b))),
    ar = F.filter(frAReceber),
    al = trAlertas(),
    venc = al.filter(a => a.s === 'vencido').length;
  const mes = F.filter(f => f.status !== 'cancelado' && frData(f).startsWith(ym));
  let h = '';
  if (!F.length && !frota().length)
    h += `<div class="card"><b>Bem-vindo ao MEPRO APP – ${trG() ? 'Transporte de grãos' : 'Transporte de combustível'}!</b><div class="hint" style="font-size:14px;margin-top:4px">${trG() ? 'Cadastre sua frota (cavalos, carretas graneleiras, bitrens e rodotrens com a capacidade de cada caixa), os motoristas e os clientes (produtores, cerealistas, tradings, cooperativas). Depois é só lançar os fretes com o peso da balança na origem e no destino.' : 'Cadastre sua frota (cavalos e carretas tanque com os compartimentos), os motoristas e os clientes (distribuidoras, postos). Depois é só lançar os fretes.'}</div><div class="btns"><button class="btn" onclick="formVeic()">Cadastrar veículo</button>${isMaster() ? '<button class="btn sec" onclick="loadSample()">Dados de exemplo</button>' : ''}</div></div>`;
  const qb = [
    ['fretes', `<button onclick="formFrete()">${ic(trG() ? 'grao' : 'tanque')}Novo frete</button>`],
    ['frota', `<button onclick="formVeic()">${ic('truck')}Veículo</button>`],
    ['frota', `<button onclick="formManutF()">${ic('tool')}Manutenção</button>`],
    ['motoristas', `<button onclick="formMot()">${ic('cnh')}Motorista</button>`],
    ['clientes', `<button onclick="formCliente()">${ic('users')}Cliente</button>`]
  ].filter(x => recOn(x[0]));
  if (qb.length)
    h += `<div class="quick" style="grid-template-columns:repeat(${qb.length === 4 ? 2 : qb.length === 5 ? 5 : Math.min(qb.length, 3)},1fr)">${qb.map(x => x[1]).join('')}</div>`;
  h += `<div class="stats">
   <div class="stat ${and.length ? 'warn' : ''}" onclick="st.f.fretes='andamento';go('fretes')"><div class="n">${and.length}</div><div class="l">Fretes em andamento</div></div>
   <div class="stat ${ar.length ? 'bad' : ''}" onclick="st.f.fretes='receber';go('fretes')"><div class="n">${ar.length}</div><div class="l">Entregues a receber${fin && ar.length ? ' · ' + money(ar.reduce((a, f) => a + frRes(f).receita, 0)) : ''}</div></div>
   <div class="stat ${venc ? 'bad' : al.length ? 'warn' : ''}" onclick="st.f.frota='alertas';go('frota')"><div class="n">${al.length}</div><div class="l">Documentos vencidos / a vencer</div></div>
   ${recOn('frota') ? `<div class="stat ${mpx.some(p => p.s === 'vencido') ? 'bad' : mpx.length ? 'warn' : ''}" onclick="st.f.frota='manut';st.f.mf='proximas';go('frota')"><div class="n">${mpx.length}</div><div class="l">Manutenções vencidas / próximas</div></div>` : ''}
   <div class="stat" onclick="go('fretes')"><div class="n">${mes.length}</div><div class="l">Fretes no mês · ${litrosFmt(mes.reduce((a, f) => a + frLitros(f), 0))}</div></div></div>`;
  if (fin) {
    const R = mes.reduce(
      (a, f) => {
        const r = frRes(f);
        a.r += r.receita;
        a.l += r.lucro;
        return a;
      },
      { r: 0, l: 0 }
    );
    h += `<div class="kpis">${kpi('Faturamento do mês', money(R.r), 'pos')}${kpi('Lucro estimado do mês', money(R.l), R.l < 0 ? 'neg' : 'pos')}</div>`;
  }
  if (and.length) h += `<h2>Em andamento</h2>` + and.slice(0, 6).map(itemFrete).join('');
  if (mpx.length) h += `<h2>Manutenções</h2>` + mpx.slice(0, 5).map(mfProxHtml).join('');
  if (al.length)
    h +=
      `<h2>Documentos para renovar</h2>` +
      al.slice(0, 6).map(alertaHtml).join('') +
      (al.length > 6
        ? `<div style="text-align:center"><button class="mutlink" onclick="st.f.frota='alertas';go('frota')">Ver todos (${al.length})</button></div>`
        : '');
  return h;
}

/* ================= FRETES ================= */
function vFretes() {
  const f = st.f.fretes || (st.f.fretes = 'andamento'),
    q = st.q.fretes || '',
    F = fretes(),
    ym = st.mesT || (st.mesT = mesAtual()),
    fin = pode('financeiro');
  const cont = {
    andamento: F.filter(frAndamento).length,
    receber: F.filter(frAReceber).length,
    mes: F.filter(x => frData(x).startsWith(ym)).length,
    todos: F.length,
    cancelado: F.filter(x => x.status === 'cancelado').length
  };
  let h = chips('fretes', [
    ['andamento', `Em andamento (${cont.andamento})`],
    ['receber', `A receber (${cont.receber})`],
    ['mes', `Por mês`],
    ['todos', `Todos (${cont.todos})`],
    ['cancelado', `Cancelados (${cont.cancelado})`]
  ]);
  if (f === 'mes') {
    const mesF = F.filter(x => x.status !== 'cancelado' && frData(x).startsWith(ym)),
      R = mesF.reduce(
        (a, x) => {
          const r = frRes(x);
          a.r += r.receita;
          a.l += r.lucro;
          return a;
        },
        { r: 0, l: 0 }
      );
    h += `<div class="mnmes"><button class="hbtn2" onclick="st.mesT=mesSoma(st.mesT,-1);render()" aria-label="Mês anterior">‹</button><b>${(t => t[0].toUpperCase() + t.slice(1))(mesNomeLongo(ym))}</b><button class="hbtn2" onclick="st.mesT=mesSoma(st.mesT,1);render()" aria-label="Próximo mês">›</button></div>
    <div class="kpis">${kpi('Fretes', mesF.length)}${kpi(tx('qtdT'), litrosFmt(mesF.reduce((a, x) => a + frLitros(x), 0)))}${fin ? kpi('Faturamento', money(R.r), 'pos') + kpi('Lucro estimado', money(R.l), R.l < 0 ? 'neg' : 'pos') : ''}</div>`;
  }
  if (podeFr())
    h += `<div class="mnacoes"><button class="btn sec" onclick="formCfgTransp()">⚙️ Padrões do frete</button><button class="btn" onclick="formFrete()">${ic('plus')}Novo frete</button></div>`;
  h += searchBox('fretes', 'Buscar nº, cliente, placa, motorista, destino, NF, CT-e');
  let l = F.filter(x =>
    f === 'andamento'
      ? frAndamento(x)
      : f === 'receber'
        ? frAReceber(x)
        : f === 'mes'
          ? frData(x).startsWith(ym)
          : f === 'cancelado'
            ? x.status === 'cancelado'
            : true
  );
  l = l.filter(x =>
    match(
      q,
      x.numero,
      cli(x.clienteId)?.nome,
      placaV(x.cavaloId),
      placaV(x.carretaId),
      motor(x.motoristaId)?.nome,
      x.origem,
      x.destino,
      x.nf,
      x.cte,
      x.contrato,
      x.ticketOrig,
      x.ticketDest,
      (x.itens || []).map(i => i.produto).join(' ')
    )
  );
  l.sort((a, b) =>
    f === 'andamento'
      ? frData(a).localeCompare(frData(b))
      : frData(b).localeCompare(frData(a)) || (b.numero || 0) - (a.numero || 0)
  );
  if (f === 'receber' && l.length && fin)
    h += `<div class="card" style="margin-top:0"><div style="display:flex;justify-content:space-between"><b>Total a receber</b><b style="color:var(--bad)">${money(l.reduce((a, x) => a + frRes(x).receita, 0))}</b></div></div>`;
  if (!l.length)
    return (
      h +
      empty(
        'truck',
        {
          andamento: 'Nenhum frete em andamento.',
          receber: 'Nenhum frete entregue aguardando pagamento. 🎉',
          mes: `Nenhum frete em ${mesNome(ym)}.`,
          todos: 'Nenhum frete lançado ainda.',
          cancelado: 'Nenhum frete cancelado.'
        }[f],
        podeFr() && f !== 'cancelado' ? `<br><button class="btn" onclick="formFrete()">Lançar frete</button>` : ''
      )
    );
  let g = '';
  l.forEach(x => {
    if (f !== 'andamento') {
      const k = frData(x).slice(0, 7);
      if (k !== g) {
        g = k;
        h += `<div class="dgroup">${k ? mesNomeLongo(k) : 'Sem data'}</div>`;
      }
    }
    h += itemFrete(x);
  });
  return h;
}
function itemFrete(f) {
  const [, sl, sc] = frSt(f.status),
    c = cli(f.clienteId),
    m = motor(f.motoristaId),
    r = frRes(f),
    fa = frFalta(f);
  const prod = [...new Set((f.itens || []).map(i => i.produto).filter(Boolean))].join(', ');
  return `<div class="item ${f.status === 'cancelado' ? 'cancel' : ''}" onclick="verFrete('${f.id}')"><div class="av" style="border-radius:12px;font-size:11px;line-height:1.1;text-align:center">${f.dataCarga ? fdateShort(f.dataCarga) : '—'}<br><b>#${f.numero || ''}</b></div>
   <div class="b"><div class="t">${esc(c ? c.nome : '(sem cliente)')}</div><div class="s s1">${frRota(f)}</div><div class="s s2">${litrosFmt(frLitros(f))}${prod ? ' · ' + esc(prod) : ''}${f.cavaloId ? ' · ' + esc(placaV(f.cavaloId)) : ''}${m ? ' · ' + esc(m.nome.split(' ')[0]) : ''}</div>
   <div class="pe">${pode('financeiro') ? `<b>${money(r.receita)}</b>` : ''}<span class="tag ${sc}">${sl}</span>${fa && fa.exc > 0 ? `<span class="tag bad">${tx('faltaM')} ${litrosFmt(fa.exc)}</span>` : ''}${f.status === 'entregue' ? `<span class="tag ${f.recebido ? 'ok' : 'bad'}">${f.recebido ? 'Recebido' : 'A receber'}</span>` : ''}</div></div></div>`;
}

/* ---- formulário do frete ---- */
const veicOpts = (tipos, sel, vazio) =>
  `<option value="">${vazio}</option>` +
  frota()
    .filter(v => tipos.includes(v.tipo) && (v.ativo !== false || v.id === sel))
    .sort((a, b) => (a.placa || '').localeCompare(b.placa || ''))
    .map(
      v =>
        `<option value="${v.id}" ${v.id === sel ? 'selected' : ''}>${esc(v.placa)}${v.modelo ? ' · ' + esc(v.modelo) : ''}${v.capacidade ? ' · ' + litrosFmt(v.capacidade) : ''}</option>`
    )
    .join('');
const motOpts = sel =>
  `<option value="">Selecione…</option>` +
  motoristas()
    .filter(m => m.ativo !== false || m.id === sel)
    .sort((a, b) => a.nome.localeCompare(b.nome))
    .map(m => `<option value="${m.id}" ${m.id === sel ? 'selected' : ''}>${esc(m.nome)}</option>`)
    .join('');
const usados = k =>
  [
    ...new Set(
      fretes()
        .map(f => f[k])
        .filter(Boolean)
    )
  ].sort();
function formFrete(id, base) {
  if (!frGuard('fretes')) return;
  const cf = trCfg();
  const f = id
    ? fretes().find(x => x.id === id)
    : Object.assign(
        {
          status: 'programado',
          dataCarga: today(),
          cobranca: cf.cobranca,
          valorUnit: cf.valorUnit || '',
          tolerancia: cf.tolerancia,
          precoFalta: cf.precoFalta || '',
          comissao: cf.comissao,
          itens: [],
          custos: []
        },
        base || {}
      );
  if (!f) return;
  st.frTmp = {
    itens: (f.itens || []).map(i => Object.assign({}, i)),
    custos: (f.custos || []).map(c => Object.assign({}, c))
  };
  if (!st.frTmp.itens.length) st.frTmp.itens.push({ comp: '1', produto: '', litros: '' });
  const fin = pode('financeiro');
  openSheet(
    id ? `Editar frete nº ${f.numero}` : 'Novo frete',
    `
  <datalist id="dlProd">${trProd()
    .map(p => `<option value="${esc(p)}">`)
    .join('')}</datalist>
  <datalist id="dlOrig">${usados('origem')
    .map(p => `<option value="${esc(p)}">`)
    .join('')}</datalist>
  <datalist id="dlDest">${usados('destino')
    .map(p => `<option value="${esc(p)}">`)
    .join('')}</datalist>
  <label style="margin-top:0">Cliente / contratante *</label>${cliPicker('frCli', '', f.clienteId)}
  <div class="row"><div><label>Data do carregamento *</label><input class="in" type="date" id="frData" value="${f.dataCarga || ''}"></div><div><label>Data da entrega</label><input class="in" type="date" id="frEnt" value="${f.dataEntrega || ''}"></div></div>
  <label>Situação</label><select class="in" id="frSt">${FR_ST.map(([k, n]) => `<option value="${k}" ${k === f.status ? 'selected' : ''}>${n}</option>`).join('')}</select>
  <h2>Rota</h2>
  <label style="margin-top:0">${tx('orig')}</label><input class="in" id="frOrig" list="dlOrig" value="${esc(f.origem)}" placeholder="${tx('origPh')}">
  <label>${tx('dest')}</label><input class="in" id="frDest" list="dlDest" value="${esc(f.destino)}" placeholder="${tx('destPh')}">
  <h2>Conjunto e motorista</h2>
  <div class="row"><div><label style="margin-top:0">Cavalo / caminhão</label><select class="in" id="frCav">${veicOpts(['cavalo', 'truck'], f.cavaloId, 'Selecione…')}</select></div>
   <div><label style="margin-top:0">${tx('carreta')}</label><select class="in" id="frCar" onchange="frCompsCarreta()">${veicOpts(['carreta', 'bitrem'], f.carretaId, 'Nenhuma / truck')}</select></div></div>
  <label>Motorista</label><select class="in" id="frMot" onchange="frMotCom()">${motOpts(f.motoristaId)}</select>
  ${frota().length && motoristas().length ? '' : `<div class="hint">Cadastre os veículos em <b>Frota</b> e os motoristas em <b>Motoristas</b> para selecioná-los aqui.</div>`}
  <h2>${tx('carga')}</h2>
  <div id="frItens">${frItensHtml()}</div>
  <button type="button" class="btn sec full" onclick="frAddItem()">${ic('plus')}${tx('addComp')}</button>
  <div class="row"><div><label>Nº NF-e</label><input class="in" id="frNf" value="${esc(f.nf)}"></div><div><label>Nº CT-e</label><input class="in" id="frCte" value="${esc(f.cte)}"></div></div>
  <div class="row"><div><label>Nº MDF-e</label><input class="in" id="frMdfe" value="${esc(f.mdfe)}"></div>${trG() ? `<div><label>Ticket balança origem</label><input class="in" id="frTkO" value="${esc(f.ticketOrig)}"></div>` : `<div><label>Lacres</label><input class="in" id="frLacres" value="${esc(f.lacres)}" placeholder="Ex: 10234 a 10238"></div>`}</div>
  ${trG() ? `<div class="row"><div><label>Contrato / ordem de carga</label><input class="in" id="frContr" value="${esc(f.contrato)}"></div><div><label>Safra</label><input class="in" id="frSafra" value="${esc(f.safra)}" placeholder="Ex: 2026/27"></div></div>` : ''}
  <h2>Descarga</h2>
  <div class="row"><div><label style="margin-top:0">${tx('descarga')}</label><input class="in" id="frEntL" inputmode="numeric" value="${f.litrosEntregues ?? ''}" placeholder="${tx('descPh')}" oninput="frCalc()"></div>
   <div><label style="margin-top:0">${tx('tol')}</label><input class="in" id="frTol" inputmode="decimal" value="${String(f.tolerancia ?? '').replace('.', ',')}" oninput="frCalc()"></div></div>
  ${trG() ? `<div class="row"><div><label>Ticket balança destino</label><input class="in" id="frTkD" value="${esc(f.ticketDest)}"></div><div><label>Umidade (%)</label><input class="in" id="frUmid" inputmode="decimal" value="${String(f.umidade ?? '').replace('.', ',')}"></div><div><label>Impureza (%)</label><input class="in" id="frImp" inputmode="decimal" value="${String(f.impureza ?? '').replace('.', ',')}"></div></div>` : ''}
  ${
    fin
      ? `<label>${tx('preco')}</label><input class="in" id="frPrecoF" inputmode="decimal" value="${f.precoFalta ? moneyIn(f.precoFalta) : ''}" placeholder="0,00" oninput="frCalc()">
  <h2>Valor do frete</h2>
  <label style="margin-top:0">Cobrança</label><select class="in" id="frCob" onchange="frCalc()">${trCobr()
    .map(([k, n]) => `<option value="${k}" ${k === f.cobranca ? 'selected' : ''}>${n}</option>`)
    .join('')}</select>
  <label id="frUnitL">Valor (R$)</label><input class="in" id="frUnit" inputmode="decimal" value="${f.valorUnit ? moneyIn(f.valorUnit) : ''}" placeholder="0,00" oninput="frCalc()">
  ${trG() ? `<label>Peso base do frete</label><select class="in" id="frBase" onchange="frCalc()"><option value="origem">Peso carregado (balança de origem)</option><option value="destino" ${f.basePeso === 'destino' ? 'selected' : ''}>Peso descarregado (balança de destino)</option></select>` : ''}`
      : ''
  }
  <div class="row"><div><label>Km inicial (hodômetro)</label><input class="in" id="frKmI" inputmode="numeric" value="${esc(f.kmIni)}" oninput="frCalc()"></div><div><label>Km final</label><input class="in" id="frKmF" inputmode="numeric" value="${esc(f.kmFim)}" oninput="frCalc()"></div></div>
  <label>Distância da rota (km) <span style="font-weight:400;color:var(--mut)">– usada se não informar o hodômetro</span></label><input class="in" id="frDist" inputmode="numeric" value="${esc(f.distancia)}" oninput="frCalc()">
  ${
    fin
      ? `<label>Comissão do motorista (%)</label><input class="in" id="frCom" inputmode="decimal" value="${String(f.comissao ?? '').replace('.', ',')}" oninput="frCalc()">
  <h2>Despesas da viagem</h2>
  <div id="frCustos">${frCustosHtml()}</div>
  <button type="button" class="btn sec full" onclick="frAddCusto()">${ic('plus')}Adicionar despesa</button>
  <label>Vencimento do recebimento</label><input class="in" type="date" id="frVenc" value="${f.vencRec || ''}">
  <div class="card" id="frResumo" style="margin-top:12px"></div>`
      : ''
  }
  <label>Observações</label><textarea class="in" id="frObs" rows="2">${esc(f.obs)}</textarea>
  <div class="btns"><button class="btn full" onclick="saveFrete(${id ? `'${id}'` : ''})">${ic('check')}Salvar frete</button></div>`
  );
  frCalc();
}
function frItensHtml() {
  return (
    st.frTmp.itens
      .map(
        (it, i) => `<div class="row" style="align-items:flex-end;margin-bottom:6px">
  <div style="flex:0 0 52px"><label style="margin-top:0;font-size:11.5px">${tx('comp')}</label><input class="in" value="${esc(it.comp)}" oninput="st.frTmp.itens[${i}].comp=this.value"></div>
  <div style="flex:2"><label style="margin-top:0;font-size:11.5px">Produto</label><input class="in" list="dlProd" value="${esc(it.produto)}" placeholder="${tx('prodPh')}" oninput="st.frTmp.itens[${i}].produto=this.value"></div>
  <div><label style="margin-top:0;font-size:11.5px">${trG() ? 'Peso (kg)' : 'Litros'}</label><input class="in" inputmode="numeric" value="${esc(it.litros)}" oninput="st.frTmp.itens[${i}].litros=this.value;frCalc()"></div>
  <button type="button" class="x" style="flex:0 0 34px;height:40px" onclick="st.frTmp.itens.splice(${i},1);$('frItens').innerHTML=frItensHtml();frCalc()" aria-label="Remover">${ic('trash')}</button></div>`
      )
      .join('') || `<div class="hint">Nenhum(a) ${tx('compL').toLowerCase()}.</div>`
  );
}
function frAddItem() {
  const n = st.frTmp.itens.length,
    ult = st.frTmp.itens[n - 1];
  st.frTmp.itens.push({ comp: String(n + 1), produto: ult ? ult.produto : '', litros: '' });
  $('frItens').innerHTML = frItensHtml();
}
function frCompsCarreta() {
  const v = veic(val('frCar'));
  if (!v || !(v.compartimentos || []).length) return;
  const vazio = !st.frTmp.itens.some(i => nv(i.litros) > 0);
  if (!vazio) return;
  st.frTmp.itens = v.compartimentos.map((l, i) => ({ comp: String(i + 1), produto: '', litros: String(l) }));
  $('frItens').innerHTML = frItensHtml();
  frCalc();
  toast(`${trG() ? 'Caixas' : 'Compartimentos'} da carreta ${v.placa} carregados`);
}
function frMotCom() {
  const m = motor(val('frMot'));
  if (m && m.comissao !== '' && m.comissao != null && $('frCom'))
    $('frCom').value = String(m.comissao).replace('.', ',');
  frCalc();
}
function frCustosHtml() {
  return (
    st.frTmp.custos
      .map(
        (c, i) => `<div class="row" style="align-items:flex-end;margin-bottom:6px">
  <div style="flex:2"><label style="margin-top:0;font-size:11.5px">Despesa</label><select class="in" onchange="st.frTmp.custos[${i}].tipo=this.value">${trCustos()
    .map(t => `<option ${t === c.tipo ? 'selected' : ''}>${t}</option>`)
    .join('')}</select></div>
  <div><label style="margin-top:0;font-size:11.5px">Valor (R$)</label><input class="in" inputmode="decimal" value="${c.valor ? moneyIn(c.valor) : ''}" oninput="st.frTmp.custos[${i}].valor=this.value;frCalc()"></div>
  <button type="button" class="x" style="flex:0 0 34px;height:40px" onclick="st.frTmp.custos.splice(${i},1);$('frCustos').innerHTML=frCustosHtml();frCalc()" aria-label="Remover">${ic('trash')}</button></div>`
      )
      .join('') ||
    `<div class="hint" style="margin-top:0">Diesel, pedágio, diárias, chapa${trG() ? ', balança, classificação' : ''}… (opcional)</div>`
  );
}
function frAddCusto() {
  st.frTmp.custos.push({ tipo: trCustos()[0], valor: '' });
  $('frCustos').innerHTML = frCustosHtml();
}
function frLerForm() {
  return {
    clienteId: val('frCli'),
    dataCarga: val('frData'),
    dataEntrega: val('frEnt'),
    status: val('frSt'),
    origem: val('frOrig'),
    destino: val('frDest'),
    cavaloId: val('frCav'),
    carretaId: val('frCar'),
    motoristaId: val('frMot'),
    itens: st.frTmp.itens
      .filter(i => nv(i.litros) > 0 || i.produto)
      .map(i => ({ comp: String(i.comp || '').trim(), produto: String(i.produto || '').trim(), litros: nv(i.litros) })),
    nf: val('frNf'),
    cte: val('frCte'),
    mdfe: val('frMdfe'),
    ...(trG()
      ? {
          ticketOrig: val('frTkO'),
          ticketDest: val('frTkD'),
          contrato: val('frContr'),
          safra: val('frSafra'),
          umidade: val('frUmid') === '' ? '' : nv(val('frUmid')),
          impureza: val('frImp') === '' ? '' : nv(val('frImp'))
        }
      : { lacres: val('frLacres') }),
    litrosEntregues: val('frEntL') === '' ? '' : nv(val('frEntL')),
    tolerancia: nv(val('frTol')),
    kmIni: val('frKmI') === '' ? '' : nv(val('frKmI')),
    kmFim: val('frKmF') === '' ? '' : nv(val('frKmF')),
    distancia: val('frDist') === '' ? '' : nv(val('frDist')),
    obs: val('frObs'),
    ...($('frBase') ? { basePeso: val('frBase') } : {}),
    ...($('frCob')
      ? {
          precoFalta: nv(val('frPrecoF')),
          cobranca: val('frCob'),
          valorUnit: nv(val('frUnit')),
          comissao: nv(val('frCom')),
          vencRec: val('frVenc'),
          custos: st.frTmp.custos
            .filter(c => nv(c.valor) > 0)
            .map(c => ({ tipo: c.tipo || trCustos()[0], valor: nv(c.valor) }))
        }
      : {})
  };
}
function frCalc() {
  if (!$('frUnitL')) return;
  const cob = val('frCob');
  $('frUnitL').textContent =
    cob === 'km'
      ? 'Valor por km (R$)'
      : cob === 'fechado'
        ? 'Valor da viagem (R$)'
        : cob === 'saca'
          ? 'Valor por saca – 60 kg (R$)'
          : cob === 'ton'
            ? 'Valor por tonelada (R$)'
            : 'Valor por m³ – 1.000 litros (R$)';
  const f = frLerForm(),
    r = frRes(f),
    fa = frFalta(f),
    box = $('frResumo');
  if (!box) return;
  box.innerHTML = `<div class="kv"><span>${tx('qtdCarr')}</span><span><b>${litrosFmt(frLitros(f))}</b>${trG() ? ' · ' + sacasFmt(frLitros(f)) : ''}</span></div>
   ${fa ? `<div class="kv"><span>Diferença na descarga</span><span style="color:${fa.exc > 0 ? 'var(--bad)' : 'inherit'}">${fa.dif >= 0 ? tx('faltaM') : 'sobra'} ${litrosFmt(Math.abs(fa.dif))} (${Math.abs(fa.pct).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%)${fa.exc > 0 ? ' · acima da tolerância: ' + litrosFmt(fa.exc) : ''}</span></div>` : ''}
   ${frKm(f) ? `<div class="kv"><span>Km da viagem</span><span>${kmFmt(frKm(f))}</span></div>` : ''}
   <div class="kv"><span>Valor do frete</span><span>${money(r.valor)}</span></div>
   ${r.descFalta ? `<div class="kv"><span>${tx('desc')}</span><span style="color:var(--bad)">- ${money(r.descFalta)}</span></div>` : ''}
   <div class="kv"><span>Despesas</span><span>- ${money(r.custos)}</span></div><div class="kv"><span>Comissão do motorista</span><span>- ${money(r.comissao)}</span></div>
   <div class="kv"><span><b>Lucro estimado</b></span><span><b style="color:${r.lucro < 0 ? 'var(--bad)' : 'var(--ok)'}">${money(r.lucro)}</b></span></div>`;
}
function saveFrete(id) {
  if (!formEmpOk() || !frGuard('fretes')) return;
  const d = frLerForm();
  if (!cli(d.clienteId)) {
    toast('Selecione o cliente / contratante');
    return;
  }
  if (!d.dataCarga) {
    toast('Informe a data do carregamento');
    return;
  }
  if (!d.origem || !d.destino) {
    toast('Informe a origem e o destino');
    return;
  }
  if (!d.itens.some(i => i.litros > 0)) {
    toast(tx('infQtd'));
    return;
  }
  if (d.kmIni !== '' && d.kmFim !== '' && d.kmFim < d.kmIni) {
    toast('O km final não pode ser menor que o inicial');
    return;
  }
  if (d.status === 'entregue' && !d.dataEntrega) d.dataEntrega = today();
  let f;
  if (id) {
    f = fretes().find(x => x.id === id);
    if (!f) return;
    Object.assign(f, d, { alterado: Date.now() });
  } else {
    const n = nv(db.config.seqFrete) || 1;
    db.config.seqFrete = n + 1;
    f = Object.assign(
      { id: uid(), numero: n, criado: Date.now(), criadoPor: st.user.nome || '', recebido: false, custos: [] },
      d
    );
    fretes().push(f);
  }
  const cav = veic(f.cavaloId);
  if (cav && nv(f.kmFim) > nv(cav.km)) cav.km = nv(f.kmFim);
  save();
  render();
  verFrete(f.id);
  toast('Frete salvo');
}
function formCfgTransp() {
  if (!frGuard()) return;
  const c = trCfg(),
    fin = pode('financeiro');
  openSheet(
    '⚙️ Padrões do frete',
    `<div class="hint" style="margin-top:0">Valores sugeridos automaticamente em cada novo frete (podem ser alterados no lançamento).</div>
  <label>${tx('tol')}</label><input class="in" id="cfTol" inputmode="decimal" value="${String(c.tolerancia).replace('.', ',')}"><div class="hint">${tx('tolHint')}</div>
  ${
    fin
      ? `<label>${tx('preco')}</label><input class="in" id="cfPreco" inputmode="decimal" value="${c.precoFalta ? moneyIn(c.precoFalta) : ''}" placeholder="0,00">
  <label>Cobrança padrão</label><select class="in" id="cfCob">${trCobr()
    .map(([k, n]) => `<option value="${k}" ${k === c.cobranca ? 'selected' : ''}>${n}</option>`)
    .join('')}</select>
  <label>Valor padrão (R$)</label><input class="in" id="cfUnit" inputmode="decimal" value="${c.valorUnit ? moneyIn(c.valorUnit) : ''}" placeholder="0,00">
  <label>Comissão padrão do motorista (%)</label><input class="in" id="cfCom" inputmode="decimal" value="${String(c.comissao).replace('.', ',')}">`
      : ''
  }
  <div class="btns"><button class="btn full" onclick="saveCfgTransp()">${ic('check')}Salvar</button></div>`
  );
}
function saveCfgTransp() {
  if (!formEmpOk()) return;
  const c = trCfg();
  c.tolerancia = nv(val('cfTol'));
  if ($('cfCob'))
    Object.assign(c, {
      precoFalta: nv(val('cfPreco')),
      cobranca: val('cfCob'),
      valorUnit: nv(val('cfUnit')),
      comissao: nv(val('cfCom'))
    });
  db.config.transp = c;
  save();
  closeSheet();
  render();
  toast('Padrões salvos');
}

/* ---- ver frete ---- */
function verFrete(id) {
  const f = fretes().find(x => x.id === id);
  if (!f) return closeSheet();
  const c = cli(f.clienteId),
    m = motor(f.motoristaId),
    cav = veic(f.cavaloId),
    car = veic(f.carretaId),
    [, sl, sc] = frSt(f.status),
    r = frRes(f),
    fa = frFalta(f),
    fin = pode('financeiro');
  const prox = {
    programado: ['carregado', '📥 Marcar como carregado'],
    carregado: ['transito', '🚛 Saiu para entrega'],
    transito: ['entregue', '✅ Registrar entrega']
  }[f.status];
  openSheet(
    `Frete nº ${f.numero}`,
    `<div class="card">
   <div class="kv"><span>Situação</span><span class="tag ${sc}">${sl}</span></div>
   <div class="kv"><span>Cliente</span><span>${c ? `<button class="mutlink" onclick="verCliente('${c.id}')">${esc(c.nome)}</button>` : '—'}</span></div>
   <div class="kv"><span>Carregamento</span><span>${fdate(f.dataCarga) || '—'}</span></div>${f.dataEntrega ? `<div class="kv"><span>Entrega</span><span>${fdate(f.dataEntrega)}</span></div>` : ''}
   <div class="kv"><span>Origem</span><span>${esc(f.origem || '—')}</span></div><div class="kv"><span>Destino</span><span>${esc(f.destino || '—')}</span></div>
   <div class="kv"><span>Cavalo / caminhão</span><span>${cav ? `<button class="mutlink" onclick="verVeic('${cav.id}')">${esc(cav.placa)}</button>` : '—'}</span></div>
   ${car ? `<div class="kv"><span>Carreta</span><span><button class="mutlink" onclick="verVeic('${car.id}')">${esc(car.placa)}</button></span></div>` : ''}
   <div class="kv"><span>Motorista</span><span>${m ? `<button class="mutlink" onclick="verMot('${m.id}')">${esc(m.nome)}</button>` : '—'}</span></div>
   ${[
     ['NF-e', f.nf],
     ['CT-e', f.cte],
     ['MDF-e', f.mdfe],
     ['Lacres', f.lacres],
     ['Contrato / ordem', f.contrato],
     ['Safra', f.safra],
     ['Ticket origem', f.ticketOrig],
     ['Ticket destino', f.ticketDest]
   ]
     .filter(x => x[1])
     .map(([k, v]) => `<div class="kv"><span>${k}</span><span>${esc(v)}</span></div>`)
     .join('')}
   ${frKm(f) ? `<div class="kv"><span>Km rodados</span><span>${kmFmt(frKm(f))}${f.kmIni !== '' && f.kmIni != null && f.kmFim ? ` (${nv(f.kmIni).toLocaleString('pt-BR')} → ${nv(f.kmFim).toLocaleString('pt-BR')})` : ''}</span></div>` : ''}</div>
  <h2>Carga</h2><div class="card">${(f.itens || []).map(i => `<div class="kv"><span>${tx('comp')} ${esc(i.comp || '—')} · ${esc(i.produto || '—')}</span><span>${litrosFmt(i.litros)}</span></div>`).join('')}
   <div class="kv"><span><b>Total carregado</b></span><span><b>${litrosFmt(frLitros(f))}</b>${trG() ? ' · ' + sacasFmt(frLitros(f)) : ''}</span></div>
   ${fa ? `<div class="kv"><span>${tx('descargaV')}</span><span>${litrosFmt(frEntregue(f))}</span></div><div class="kv"><span>${fa.dif >= 0 ? tx('falta') : 'Sobra'}</span><span style="color:${fa.exc > 0 ? 'var(--bad)' : 'inherit'}">${litrosFmt(Math.abs(fa.dif))} (${Math.abs(fa.pct).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%) · tolerância ${nv(f.tolerancia).toLocaleString('pt-BR')}%</span></div>${fa.exc > 0 ? `<div class="kv"><span>${tx('faltaTol')}</span><span style="color:var(--bad)"><b>${litrosFmt(fa.exc)}</b></span></div>` : ''}` : ''}
   ${(f.umidade !== '' && f.umidade != null) || (f.impureza !== '' && f.impureza != null) ? `<div class="kv"><span>Classificação</span><span>${[f.umidade !== '' && f.umidade != null ? 'umidade ' + nv(f.umidade).toLocaleString('pt-BR') + '%' : '', f.impureza !== '' && f.impureza != null ? 'impureza ' + nv(f.impureza).toLocaleString('pt-BR') + '%' : ''].filter(Boolean).join(' · ')}</span></div>` : ''}</div>
  ${
    fin
      ? `<h2>Financeiro</h2><div class="card">
   <div class="kv"><span>Valor do frete</span><span>${money(r.valor)} <span class="hint" style="margin:0">(${f.cobranca === 'fechado' ? 'fechado' : money(f.valorUnit) + cobrUn(f)}${f.basePeso === 'destino' ? ' · peso de destino' : ''})</span></span></div>
   ${r.descFalta ? `<div class="kv"><span>${tx('desc')}</span><span style="color:var(--bad)">- ${money(r.descFalta)}</span></div>` : ''}
   <div class="kv"><span>A receber do cliente</span><span><b>${money(r.receita)}</b></span></div>
   ${(f.custos || []).map(x => `<div class="kv"><span>${esc(x.tipo)}</span><span>- ${money(x.valor)}</span></div>`).join('')}
   <div class="kv"><span>Comissão motorista (${nv(f.comissao).toLocaleString('pt-BR')}%)</span><span>- ${money(r.comissao)}</span></div>
   <div class="kv"><span><b>Lucro estimado</b></span><span><b style="color:${r.lucro < 0 ? 'var(--bad)' : 'var(--ok)'}">${money(r.lucro)}</b></span></div>
   ${f.status === 'entregue' ? `<div class="kv"><span>Recebimento</span><span>${f.recebido ? `<span class="tag ok">Recebido</span> ${fdate(f.recebidoEm)}${f.formaPag ? ' · ' + formaNome(f.formaPag) : ''}` : `<span class="tag bad">A receber</span>${f.vencRec ? ' · vence ' + fdate(f.vencRec) : ''}`}</span></div>` : ''}</div>`
      : ''
  }
  ${f.obs ? `<div class="card"><div class="kv"><span>Obs.</span><span>${esc(f.obs)}</span></div></div>` : ''}
  <div class="btns" style="flex-wrap:wrap">
   ${prox && podeFr() ? `<button class="btn full" onclick="frAvancar('${f.id}','${prox[0]}')">${prox[1]}</button>` : ''}
   ${fin && f.status === 'entregue' && !f.recebido ? `<button class="btn full" onclick="formReceberFrete('${f.id}')">💰 Receber pagamento</button>` : ''}
   ${fin && f.recebido ? `<button class="btn sec" onclick="frEstornar('${f.id}')">Desfazer recebimento</button>` : ''}
   ${podeFr() ? `<button class="btn sec" onclick="formFrete('${f.id}')">${ic('edit')}Editar</button>` : ''}
   <button class="btn sec" onclick="pdfFrete('${f.id}')">📄 PDF</button>
   ${m && m.telefone ? `<a class="btn sec" target="_blank" href="${waLink(m.telefone, frTextoMotorista(f))}">${ic('wa')}Motorista</a>` : ''}
   ${c && c.telefone ? `<button class="btn sec" onclick="frWhatsCliente('${f.id}')">${ic('wa')}Cliente</button>` : ''}
   ${podeFr() ? `<button class="btn sec" onclick="frRepetir('${f.id}')">${ic('copy')}Repetir viagem</button>` : ''}
   ${podeFr() && f.status !== 'cancelado' && f.status !== 'entregue' ? `<button class="btn sec" onclick="frAvancar('${f.id}','cancelado')">Cancelar</button>` : ''}
   ${pode('excluir') ? `<button class="btn sec" style="color:var(--bad)" onclick="delFrete('${f.id}')">${ic('trash')}Excluir</button>` : ''}</div>`
  );
}
function frAvancar(id, s) {
  if (!frGuard()) return;
  const f = fretes().find(x => x.id === id);
  if (!f) return;
  if (s === 'entregue') {
    formFrete(id);
    $('frSt').value = 'entregue';
    if (!val('frEnt')) $('frEnt').value = today();
    toast(tx('infDesc'));
    setTimeout(() => $('frEntL') && $('frEntL').focus(), 300);
    return;
  }
  const fz = () => {
    f.status = s;
    f.alterado = Date.now();
    save();
    render();
    verFrete(id);
    toast(frSt(s)[1]);
  };
  if (s === 'cancelado') askConfirm(`Cancelar o frete nº ${f.numero}?`, fz, 'Cancelar frete');
  else fz();
}
function formReceberFrete(id) {
  if (!pode('financeiro')) {
    toast('Seu perfil não tem permissão para isso');
    return;
  }
  const f = fretes().find(x => x.id === id);
  if (!f) return;
  openSheet(
    `Receber frete nº ${f.numero}`,
    `<div class="card" style="margin-top:0"><div class="kv"><span>Valor a receber</span><span><b>${money(frRes(f).receita)}</b></span></div></div>
  <label>Data do recebimento</label><input class="in" type="date" id="rfData" value="${today()}">
  <label>Forma</label><select class="in" id="rfForma"><option value="pix">Pix</option><option value="transferencia">Transferência / TED</option><option value="boleto">Boleto</option><option value="dinheiro">Dinheiro</option><option value="cheque">Cheque</option></select>
  <div class="btns"><button class="btn full" onclick="receberFrete('${id}')">${ic('check')}Confirmar recebimento</button></div>`
  );
}
const FORMA_FR = { transferencia: 'Transferência / TED', boleto: 'Boleto', cheque: 'Cheque' };
const frFormaNome = k => FORMA_FR[k] || formaNome(k) || k || '';
function receberFrete(id) {
  if (!formEmpOk()) return;
  const f = fretes().find(x => x.id === id);
  if (!f) return;
  Object.assign(f, {
    recebido: true,
    recebidoEm: val('rfData') || today(),
    formaPag: val('rfForma'),
    recebidoPor: st.user.nome || '',
    valorRecebido: frRes(f).receita
  });
  save();
  render();
  verFrete(id);
  toast('Recebimento registrado');
}
function frEstornar(id) {
  askConfirm(
    'Desfazer o recebimento deste frete?',
    () => {
      const f = fretes().find(x => x.id === id);
      if (!f) return;
      Object.assign(f, { recebido: false, recebidoEm: '', formaPag: '', valorRecebido: 0 });
      save();
      render();
      verFrete(id);
    },
    'Desfazer'
  );
}
function frRepetir(id) {
  const f = fretes().find(x => x.id === id);
  if (!f) return;
  formFrete(null, {
    clienteId: f.clienteId,
    origem: f.origem,
    destino: f.destino,
    cavaloId: f.cavaloId,
    carretaId: f.carretaId,
    motoristaId: f.motoristaId,
    cobranca: f.cobranca,
    valorUnit: f.valorUnit,
    tolerancia: f.tolerancia,
    precoFalta: f.precoFalta,
    basePeso: f.basePeso,
    contrato: f.contrato,
    safra: f.safra,
    comissao: f.comissao,
    distancia: frKm(f) || f.distancia,
    kmIni: f.kmFim || '',
    itens: (f.itens || []).map(i => ({ comp: i.comp, produto: i.produto, litros: i.litros }))
  });
}
function delFrete(id) {
  askConfirm(
    'Excluir definitivamente este frete?',
    () => {
      db.fretes = fretes().filter(x => x.id !== id);
      save();
      closeSheet();
      render();
    },
    'Excluir'
  );
}
function frTextoMotorista(f) {
  const cav = veic(f.cavaloId),
    car = veic(f.carretaId);
  return `🚛 *Frete nº ${f.numero}* – ${emp().nome || ''}\n📅 Carregamento: ${fdate(f.dataCarga)}\n📍 Origem: ${f.origem || '—'}\n🏁 Destino: ${f.destino || '—'}\n${cav ? 'Cavalo: ' + cav.placa + '\n' : ''}${car ? 'Carreta: ' + car.placa + '\n' : ''}\n${tx('ico')} *Carga*\n${(f.itens || []).map(i => `${tx('comp')} ${i.comp || '-'}: ${i.produto || '-'} – ${litrosFmt(i.litros)}`).join('\n')}\nTotal: ${litrosFmt(frLitros(f))}${f.nf ? '\nNF-e: ' + f.nf : ''}${f.lacres ? '\nLacres: ' + f.lacres : ''}${f.contrato ? '\nContrato: ' + f.contrato : ''}${f.ticketOrig ? '\nTicket origem: ' + f.ticketOrig : ''}${f.obs ? '\n\nObs.: ' + f.obs : ''}`;
}
function frTextoCliente(f) {
  const fa = frFalta(f);
  return `Olá! Segue o resumo do frete nº ${f.numero} (${emp().nome || ''}):\n${f.origem || ''} → ${f.destino || ''}\nCarregado em ${fdate(f.dataCarga)}: ${litrosFmt(frLitros(f))}${f.dataEntrega ? `\nEntregue em ${fdate(f.dataEntrega)}` : ''}${fa ? `: ${litrosFmt(frEntregue(f))}` : ''}${pode('financeiro') && f.status === 'entregue' ? `\nValor do frete: ${money(frRes(f).receita)}${f.vencRec && !f.recebido ? ' · vencimento ' + fdate(f.vencRec) : ''}` : ''}`;
}
function frWhatsCliente(id) {
  const f = fretes().find(x => x.id === id),
    c = f && cli(f.clienteId);
  if (!c) return;
  try {
    const u8 = frPdfBytes(f);
    enviarPdfWhats(`Frete-${f.numero}.pdf`, u8, c.telefone, frTextoCliente(f));
  } catch (e) {
    console.error(e);
    window.open(waLink(c.telefone, frTextoCliente(f)), '_blank');
  }
}

/* ---- PDF: ordem de carregamento / comprovante de entrega ---- */
function frPdfBytes(f) {
  const c = cli(f.clienteId) || { nome: '—' },
    m = motor(f.motoristaId),
    cav = veic(f.cavaloId),
    car = veic(f.carretaId),
    fa = frFalta(f),
    fin = pode('financeiro');
  const doc = criarPDF(),
    M = doc.M,
    larg = doc.W - 2 * M;
  pdfCabMens(
    doc,
    f.status === 'entregue' ? 'COMPROVANTE DE FRETE' : 'ORDEM DE CARREGAMENTO',
    'Nº ' + f.numero + ' · ' + fdate(f.dataCarga)
  );
  const kv = (k, v) => {
    doc.texto(M, doc.y - 9, k + ':', 9.5, { cor: '#61727c' });
    doc.texto(M + 130, doc.y - 9, v || '—', 9.5, { max: larg - 130 });
    doc.y -= 14;
  };
  pdfSecao(doc, 'Dados da viagem');
  kv('Cliente / contratante', c.nome + (c.documento ? ' · ' + fmtDoc(c.documento) : ''));
  kv('Origem', f.origem);
  kv('Destino', f.destino);
  kv('Situação', frSt(f.status)[1]);
  if (f.dataEntrega) kv('Data da entrega', fdate(f.dataEntrega));
  kv('Cavalo / caminhão', cav ? [cav.placa, cav.marca, cav.modelo].filter(Boolean).join(' · ') : '');
  if (car)
    kv(
      tx('carreta'),
      [car.placa, car.modelo, car.capacidade ? litrosFmt(car.capacidade) : ''].filter(Boolean).join(' · ')
    );
  kv(
    'Motorista',
    m ? [m.nome, m.cpf ? 'CPF ' + m.cpf : '', m.cnh ? 'CNH ' + m.cnh : ''].filter(Boolean).join(' · ') : ''
  );
  [
    ['NF-e', f.nf],
    ['CT-e', f.cte],
    ['MDF-e', f.mdfe],
    ['Lacres', f.lacres],
    ['Contrato / ordem', f.contrato],
    ['Safra', f.safra],
    ['Ticket origem', f.ticketOrig],
    ['Ticket destino', f.ticketDest]
  ]
    .filter(x => x[1])
    .forEach(([k, v]) => kv(k, v));
  if (frKm(f)) kv('Km rodados', kmFmt(frKm(f)));
  pdfSecao(doc, tx('carga'));
  pdfTabela(
    doc,
    [
      { t: tx('comp'), w: 60, align: 'center' },
      { t: 'Produto', w: larg - 60 - 120 },
      { t: trG() ? 'Peso' : 'Litros', w: 120, align: 'right' }
    ],
    (f.itens || [])
      .map(i => ({ c: [i.comp || '-', i.produto || '-', litrosFmt(i.litros)] }))
      .concat([
        {
          c: ['', 'TOTAL CARREGADO', litrosFmt(frLitros(f)) + (trG() ? ' · ' + sacasFmt(frLitros(f)) : '')],
          destaque: true
        }
      ])
  );
  if (fa) {
    pdfSecao(doc, 'Descarga');
    pdfTabela(
      doc,
      [
        { t: 'Item', w: larg - 160 },
        { t: 'Valor', w: 160, align: 'right' }
      ],
      [
        { c: [tx('descargaV'), litrosFmt(frEntregue(f))] },
        {
          c: [
            fa.dif >= 0 ? tx('falta') : 'Sobra',
            litrosFmt(Math.abs(fa.dif)) +
              ' (' +
              Math.abs(fa.pct).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) +
              '%)'
          ]
        },
        { c: ['Tolerância', nv(f.tolerancia).toLocaleString('pt-BR') + '% (' + litrosFmt(fa.tol) + ')'] }
      ]
        .concat(
          f.umidade !== '' && f.umidade != null ? [{ c: ['Umidade', nv(f.umidade).toLocaleString('pt-BR') + '%'] }] : []
        )
        .concat(
          f.impureza !== '' && f.impureza != null
            ? [{ c: ['Impureza', nv(f.impureza).toLocaleString('pt-BR') + '%'] }]
            : []
        )
        .concat(fa.exc > 0 ? [{ c: [tx('faltaTol'), litrosFmt(fa.exc)], destaque: true }] : [])
    );
  }
  if (fin && f.status === 'entregue') {
    const r = frRes(f);
    pdfSecao(doc, 'Valor do frete');
    pdfTabela(
      doc,
      [
        { t: 'Descrição', w: larg - 160 },
        { t: 'Valor', w: 160, align: 'right' }
      ],
      [{ c: ['Frete (' + (trCobr().find(x => x[0] === f.cobranca) || trCobr()[0])[1] + ')', money(r.valor)] }]
        .concat(r.descFalta ? [{ c: [tx('desc'), '- ' + money(r.descFalta)] }] : [])
        .concat([{ c: ['TOTAL', money(r.receita)], destaque: true }])
    );
  }
  if (f.obs) {
    pdfSecao(doc, 'Observações');
    pdfQuebrar(f.obs, 9.5, larg).forEach(l => {
      doc.texto(M, doc.y - 9, l, 9.5);
      doc.y -= 13;
    });
  }
  doc.garantir(90);
  doc.y -= 60;
  const cw = (larg - 40) / 2;
  [
    [M, 'Motorista'],
    [M + cw + 40, f.status === 'entregue' ? 'Recebedor (destino)' : 'Expedição (origem)']
  ].forEach(([x, t]) => {
    doc.linha(x, doc.y, x + cw, doc.y, '#16232b', 0.8);
    doc.texto(x + cw / 2, doc.y - 13, t, 9.5, { bold: true, align: 'center' });
  });
  return doc.finalizar('Frete ' + f.numero);
}
function pdfFrete(id) {
  const f = fretes().find(x => x.id === id);
  if (!f) return;
  try {
    entregarArquivo(`Frete-${f.numero}.pdf`, 'application/pdf', frPdfBytes(f));
  } catch (e) {
    console.error(e);
    toast('Erro ao gerar o PDF');
  }
}

/* ================= FROTA ================= */
function vFrota() {
  const f = st.f.frota || (st.f.frota = 'todos'),
    q = st.q.frota || '',
    V = frota(),
    al = trAlertas();
  let h = chips('frota', [
    ['todos', `Todos (${V.length})`],
    ['cavalos', `Cavalos / trucks (${V.filter(v => ['cavalo', 'truck'].includes(v.tipo)).length})`],
    ['tanques', `${tx('carretas')} (${V.filter(v => ['carreta', 'bitrem'].includes(v.tipo)).length})`],
    ['manut', `🔧 Manutenções (${manutFrota().length})`],
    ['alertas', `Documentos (${al.length})`]
  ]);
  if (f === 'manut') return h + vManutFrota();
  if (f === 'alertas')
    return (
      h +
      (al.length
        ? al.map(alertaHtml).join('')
        : empty('check', 'Todos os documentos da frota e dos motoristas estão em dia. 🎉'))
    );
  h += searchBox('frota', 'Buscar placa, modelo, marca');
  const l = V.filter(
    v =>
      (f === 'todos' || (f === 'cavalos' ? ['cavalo', 'truck'] : ['carreta', 'bitrem']).includes(v.tipo)) &&
      match(q, v.placa, v.modelo, v.marca, v.renavam)
  ).sort((a, b) => (b.ativo !== false) - (a.ativo !== false) || (a.placa || '').localeCompare(b.placa || ''));
  if (!l.length)
    return (
      h +
      empty(
        'truck',
        V.length ? 'Nenhum veículo encontrado.' : 'Nenhum veículo cadastrado.',
        podeFr() ? `<br><button class="btn" onclick="formVeic()">Cadastrar veículo</button>` : ''
      )
    );
  return (
    h +
    l
      .map(v => {
        const s = piorDoc(Object.values(v.docs || {})),
          emV = fretes().some(x => frAndamento(x) && (x.cavaloId === v.id || x.carretaId === v.id));
        return `<div class="item ${v.ativo === false ? 'cancel' : ''}" onclick="verVeic('${v.id}')"><div class="av" style="border-radius:12px">${['carreta', 'bitrem'].includes(v.tipo) ? tx('ico') : '🚛'}</div><div class="b"><div class="t">${esc(v.placa)}${v.ativo === false ? ' <span class="tag">inativo</span>' : ''}</div><div class="s s1">${tipoVeicNome(v.tipo)}${v.capacidade ? ' · ' + litrosFmt(v.capacidade) : ''}${(v.compartimentos || []).length ? ' · ' + v.compartimentos.length + (trG() ? ' caixa(s)' : ' comp.') : ''}</div>${v.marca || v.modelo ? `<div class="s s1">${esc([v.marca, v.modelo].filter(Boolean).join(' '))}</div>` : ''}
     ${emV || s ? `<div class="pe">${emV ? '<span class="tag warn">Em viagem</span>' : ''}${s ? `<span class="tag ${DOC_ST[s][1]}">${DOC_LISTA[s]}</span>` : ''}</div>` : ''}</div></div>`;
      })
      .join('')
  );
}
function formVeic(id) {
  if (!frGuard('frota')) return;
  const v = id ? veic(id) : { tipo: 'cavalo', ativo: true, docs: {} };
  if (!v) return;
  const d = v.docs || {};
  openSheet(
    id ? 'Editar veículo' : 'Novo veículo',
    `
  <label style="margin-top:0">Tipo *</label><select class="in" id="vTipo" onchange="vTipoUi()">${trTipos()
    .map(([k, n]) => `<option value="${k}" ${k === v.tipo ? 'selected' : ''}>${n}</option>`)
    .join('')}</select>
  <div class="row"><div><label>Placa *</label><input class="in" id="vPlaca" value="${esc(v.placa)}" oninput="this.value=fmtPlaca(this.value)" placeholder="ABC-1D23"></div><div><label>Ano</label><input class="in" id="vAno" inputmode="numeric" value="${esc(v.ano)}"></div></div>
  <div class="row"><div><label>Marca</label><input class="in" id="vMarca" value="${esc(v.marca)}" placeholder="Ex: Scania, Randon"></div><div><label>Modelo</label><input class="in" id="vModelo" value="${esc(v.modelo)}" placeholder="${tx('modeloPh')}"></div></div>
  <div class="row"><div><label>Renavam</label><input class="in" id="vRenavam" inputmode="numeric" value="${esc(v.renavam)}"></div><div><label>Chassi</label><input class="in" id="vChassi" value="${esc(v.chassi)}"></div></div>
  <div id="vTanqueBox"><label>${tx('compsL')}</label><input class="in" id="vComps" value="${esc((v.compartimentos || []).join(', '))}" placeholder="${tx('compsPh')}" oninput="vCompsUi()">
   <div class="hint" id="vCapHint"></div></div>
  <div id="vKmBox"><label>Km atual (hodômetro)</label><input class="in" id="vKm" inputmode="numeric" value="${esc(v.km)}"></div>
  <h2>Documentos e vencimentos</h2>
  ${trDocsV()
    .map(([k, n]) => `<label>${n}</label><input class="in" type="date" id="vd_${k}" value="${d[k] || ''}">`)
    .join('')}
  <div class="hint">Deixe em branco o que não se aplica ao veículo. O app avisa 30 dias antes do vencimento.</div>
  <label>Observações</label><textarea class="in" id="vObs" rows="2">${esc(v.obs)}</textarea>
  <label class="recopt"><input type="checkbox" id="vAtivo" ${v.ativo !== false ? 'checked' : ''}><span>✅</span><b>Veículo ativo</b></label>
  <div class="btns"><button class="btn full" onclick="saveVeic(${id ? `'${id}'` : ''})">${ic('check')}Salvar veículo</button></div>`
  );
  vTipoUi();
  vCompsUi();
}
function vTipoUi() {
  const t = val('vTipo');
  $('vTanqueBox').style.display = ['carreta', 'bitrem', 'truck'].includes(t) ? '' : 'none';
  $('vKmBox').style.display = ['cavalo', 'truck'].includes(t) ? '' : 'none';
}
const lerComps = s =>
  String(s || '')
    .split(/[;,\s]+/)
    .map(x => nv(x.replace(/\./g, '')))
    .filter(x => x > 0);
function vCompsUi() {
  const l = lerComps(val('vComps'));
  $('vCapHint').innerHTML = l.length
    ? `${l.length} ${tx('compL').toLowerCase()}(s) · capacidade total <b>${litrosFmt(l.reduce((a, x) => a + x, 0))}</b>`
    : `Ao lançar um frete com esta carreta, ${trG() ? 'as caixas são preenchidas' : 'os compartimentos são preenchidos'} automaticamente.`;
}
function saveVeic(id) {
  if (!formEmpOk() || !frGuard('frota')) return;
  const placa = fmtPlaca(val('vPlaca'));
  if (placa.replace('-', '').length < 7) {
    toast('Informe a placa completa');
    return;
  }
  if (frota().some(x => x.id !== id && x.placa === placa)) {
    toast('Já existe um veículo com esta placa');
    return;
  }
  const comps = lerComps(val('vComps')),
    docs = {};
  trDocsV().forEach(([k]) => {
    const x = val('vd_' + k);
    if (x) docs[k] = x;
  });
  const d = {
    tipo: val('vTipo'),
    placa,
    ano: val('vAno'),
    marca: val('vMarca'),
    modelo: val('vModelo'),
    renavam: val('vRenavam'),
    chassi: val('vChassi').toUpperCase(),
    compartimentos: ['carreta', 'bitrem', 'truck'].includes(val('vTipo')) ? comps : [],
    capacidade: comps.reduce((a, x) => a + x, 0),
    km: val('vKm') === '' ? '' : nv(val('vKm')),
    docs,
    obs: val('vObs'),
    ativo: $('vAtivo').checked
  };
  let v;
  if (id) {
    v = veic(id);
    Object.assign(v, d);
  } else {
    v = Object.assign({ id: uid(), criado: Date.now() }, d);
    frota().push(v);
  }
  save();
  render();
  verVeic(v.id);
  toast('Veículo salvo');
}
function verVeic(id) {
  const v = veic(id);
  if (!v) return closeSheet();
  const F = fretes()
      .filter(x => x.status !== 'cancelado' && (x.cavaloId === id || x.carretaId === id))
      .sort((a, b) => frData(b).localeCompare(frData(a))),
    ym = mesAtual(),
    fm = F.filter(x => frData(x).startsWith(ym)),
    fin = pode('financeiro');
  openSheet(
    `${['carreta', 'bitrem'].includes(v.tipo) ? tx('ico') : '🚛'} ${esc(v.placa)}`,
    `<div class="card">
   <div class="kv"><span>Tipo</span><span>${tipoVeicNome(v.tipo)}${v.ativo === false ? ' <span class="tag">inativo</span>' : ''}</span></div>
   ${[
     ['Marca / modelo', [v.marca, v.modelo].filter(Boolean).join(' ')],
     ['Ano', v.ano],
     ['Renavam', v.renavam],
     ['Chassi', v.chassi]
   ]
     .filter(x => x[1])
     .map(([k, x]) => `<div class="kv"><span>${k}</span><span>${esc(x)}</span></div>`)
     .join('')}
   ${(v.compartimentos || []).length ? `<div class="kv"><span>${trG() ? 'Caixas' : 'Compartimentos'}</span><span>${v.compartimentos.map(litrosFmt).join(' · ')}</span></div><div class="kv"><span>Capacidade total</span><span><b>${litrosFmt(v.capacidade)}</b></span></div>` : ''}
   ${v.km !== '' && v.km != null ? `<div class="kv"><span>Km atual</span><span>${kmFmt(v.km)}</span></div>` : ''}
   ${v.obs ? `<div class="kv"><span>Obs.</span><span>${esc(v.obs)}</span></div>` : ''}</div>
  <h2>Documentos</h2><div class="card">${
    trDocsV()
      .filter(([k]) => (v.docs || {})[k])
      .map(([k, n]) => {
        const s = docSit(v.docs[k]);
        return `<div class="kv"><span>${n}</span><span>${fdate(v.docs[k])} <span class="tag ${DOC_ST[s][1]}">${DOC_ST[s][0]}</span></span></div>`;
      })
      .join('') || '<div class="hint" style="margin:0">Nenhum vencimento informado.</div>'
  }</div>
  ${mfBlocoVeic(v)}
  <h2>Fretes</h2><div class="kpis">${kpi('Fretes no mês', fm.length)}${kpi(tx('qtdMes'), litrosFmt(fm.reduce((a, x) => a + frLitros(x), 0)))}${kpi('Km no mês', kmFmt(fm.reduce((a, x) => a + frKm(x), 0)))}${fin ? kpi('Faturamento no mês', money(fm.reduce((a, x) => a + frRes(x).receita, 0)), 'pos') : ''}</div>
  ${F.slice(0, 10).map(itemFrete).join('') || '<div class="hint">Nenhum frete com este veículo.</div>'}
  <div class="btns">${podeFr() ? `<button class="btn" onclick="formVeic('${id}')">${ic('edit')}Editar</button>` : ''}${pode('excluir') ? `<button class="btn sec" style="color:var(--bad)" onclick="delVeic('${id}')">${ic('trash')}Excluir</button>` : ''}</div>`
  );
}
function delVeic(id) {
  const n = fretes().filter(x => x.cavaloId === id || x.carretaId === id).length + mfDoVeic(id).length;
  if (n) {
    toast(`Este veículo tem ${n} frete(s)/manutenção(ões). Marque como inativo em vez de excluir.`);
    return;
  }
  askConfirm(
    'Excluir definitivamente este veículo?',
    () => {
      db.frota = frota().filter(x => x.id !== id);
      save();
      closeSheet();
      render();
    },
    'Excluir'
  );
}

/* ================= MOTORISTAS ================= */
function vMotoristas() {
  const q = st.q.motoristas || '',
    l = motoristas()
      .filter(m => match(q, m.nome, m.cpf, m.cnh, m.telefone))
      .sort((a, b) => (b.ativo !== false) - (a.ativo !== false) || a.nome.localeCompare(b.nome));
  let h = searchBox('motoristas', 'Buscar nome, CPF, CNH');
  if (!l.length)
    return (
      h +
      empty(
        'cnh',
        motoristas().length ? 'Nenhum motorista encontrado.' : 'Nenhum motorista cadastrado.',
        podeFr() ? `<br><button class="btn" onclick="formMot()">Cadastrar motorista</button>` : ''
      )
    );
  return (
    h +
    l
      .map(m => {
        const s = piorDoc(trDocsM().map(([k]) => m[k])),
          fz = fretes().find(x => frAndamento(x) && x.motoristaId === m.id);
        return `<div class="item ${m.ativo === false ? 'cancel' : ''}" onclick="verMot('${m.id}')"><div class="av">${esc((m.nome || '?')[0].toUpperCase())}</div><div class="b"><div class="t">${esc(m.nome)}${m.ativo === false ? ' <span class="tag">inativo</span>' : ''}</div><div class="s s1">${[m.telefone ? esc(fmtTel(m.telefone)) : '', m.cnhCat ? 'CNH ' + esc(m.cnhCat) : '', m.moppVal ? 'MOPP' : ''].filter(Boolean).join(' · ')}</div>
     ${fz || s ? `<div class="pe">${fz ? '<span class="tag warn">Em viagem</span>' : ''}${s ? `<span class="tag ${DOC_ST[s][1]}">${DOC_LISTA[s]}</span>` : ''}</div>` : ''}</div></div>`;
      })
      .join('')
  );
}
function formMot(id) {
  if (!frGuard('motoristas')) return;
  const m = id ? motor(id) : { cnhCat: 'E', ativo: true, comissao: trCfg().comissao };
  if (!m) return;
  openSheet(
    id ? 'Editar motorista' : 'Novo motorista',
    `
  <label style="margin-top:0">Nome completo *</label><input class="in" id="mNome" value="${esc(m.nome)}">
  <div class="row"><div><label>CPF</label><input class="in" id="mCpf" inputmode="numeric" value="${esc(m.cpf)}" oninput="this.value=fmtCpf(this.value)"></div><div><label>Telefone / WhatsApp</label><input class="in" id="mTel" inputmode="tel" value="${esc(m.telefone)}" oninput="this.value=fmtTel(this.value)"></div></div>
  <div class="row"><div><label>Nº da CNH</label><input class="in" id="mCnh" inputmode="numeric" value="${esc(m.cnh)}"></div><div><label>Categoria</label><select class="in" id="mCat">${['E', 'D', 'C', 'AE', 'AD', 'AC'].map(c => `<option ${c === m.cnhCat ? 'selected' : ''}>${c}</option>`).join('')}</select></div></div>
  ${trDocsM()
    .map(([k, n]) => `<label>Validade – ${n}</label><input class="in" type="date" id="m_${k}" value="${m[k] || ''}">`)
    .join('')}
  <div class="hint">${tx('motHint')}</div>
  ${pode('financeiro') ? `<label>Comissão padrão (% do frete)</label><input class="in" id="mCom" inputmode="decimal" value="${String(m.comissao ?? '').replace('.', ',')}">` : ''}
  <label>Chave Pix</label><input class="in" id="mPix" value="${esc(m.pix)}">
  <label>Observações</label><textarea class="in" id="mObs" rows="2">${esc(m.obs)}</textarea>
  <label class="recopt"><input type="checkbox" id="mAtivo" ${m.ativo !== false ? 'checked' : ''}><span>✅</span><b>Motorista ativo</b></label>
  <div class="btns"><button class="btn full" onclick="saveMot(${id ? `'${id}'` : ''})">${ic('check')}Salvar motorista</button></div>`
  );
}
function saveMot(id) {
  if (!formEmpOk() || !frGuard('motoristas')) return;
  const nome = val('mNome');
  if (!nome) {
    toast('Informe o nome');
    return;
  }
  if (val('mCpf') && !cpfValido(val('mCpf'))) {
    toast('CPF inválido');
    return;
  }
  const d = {
    nome,
    cpf: val('mCpf'),
    telefone: val('mTel'),
    cnh: val('mCnh'),
    cnhCat: val('mCat'),
    pix: val('mPix'),
    obs: val('mObs'),
    ativo: $('mAtivo').checked
  };
  trDocsM().forEach(([k]) => (d[k] = val('m_' + k)));
  if ($('mCom')) d.comissao = nv(val('mCom'));
  let m;
  if (id) {
    m = motor(id);
    Object.assign(m, d);
  } else {
    m = Object.assign({ id: uid(), criado: Date.now() }, d);
    motoristas().push(m);
  }
  save();
  render();
  verMot(m.id);
  toast('Motorista salvo');
}
function verMot(id) {
  const m = motor(id);
  if (!m) return closeSheet();
  const ym = st.mesMot || (st.mesMot = mesAtual()),
    F = fretes()
      .filter(x => x.motoristaId === id && x.status !== 'cancelado')
      .sort((a, b) => frData(b).localeCompare(frData(a))),
    fm = F.filter(x => frData(x).startsWith(ym)),
    fin = pode('financeiro');
  openSheet(
    '🪪 ' + esc(m.nome),
    `<div class="card">
   ${[
     ['CPF', m.cpf],
     ['Telefone', m.telefone ? fmtTel(m.telefone) : ''],
     ['CNH', [m.cnh, m.cnhCat ? 'cat. ' + m.cnhCat : ''].filter(Boolean).join(' · ')],
     ['Pix', m.pix],
     ['Comissão padrão', fin && m.comissao ? nv(m.comissao).toLocaleString('pt-BR') + '%' : ''],
     ['Obs.', m.obs]
   ]
     .filter(x => x[1])
     .map(([k, x]) => `<div class="kv"><span>${k}</span><span>${esc(x)}</span></div>`)
     .join('')}
   ${trDocsM()
     .filter(([k]) => m[k])
     .map(([k, n]) => {
       const s = docSit(m[k]);
       return `<div class="kv"><span>${n}</span><span>${fdate(m[k])} <span class="tag ${DOC_ST[s][1]}">${DOC_ST[s][0]}</span></span></div>`;
     })
     .join('')}</div>
  <div class="mnmes"><button class="hbtn2" onclick="st.mesMot=mesSoma(st.mesMot,-1);verMot('${id}')" aria-label="Mês anterior">‹</button><b>${mesNome(ym)}</b><button class="hbtn2" onclick="st.mesMot=mesSoma(st.mesMot,1);verMot('${id}')" aria-label="Próximo mês">›</button></div>
  <div class="kpis">${kpi('Viagens', fm.length)}${kpi('Km rodados', kmFmt(fm.reduce((a, x) => a + frKm(x), 0)))}${kpi(tx('qtdK'), litrosFmt(fm.reduce((a, x) => a + frLitros(x), 0)))}${fin ? kpi('Comissões', money(fm.reduce((a, x) => a + frRes(x).comissao, 0)), 'pos') : ''}</div>
  ${fm.map(itemFrete).join('') || '<div class="hint">Nenhuma viagem neste mês.</div>'}
  <div class="btns" style="flex-wrap:wrap">${m.telefone ? `<a class="btn sec" target="_blank" href="${waLink(m.telefone, 'Olá ' + m.nome.split(' ')[0] + '!')}">${ic('wa')}WhatsApp</a>` : ''}${fin && fm.length ? `<button class="btn sec" onclick="pdfComissoes('${id}','${ym}')">📄 Extrato de comissões</button>` : ''}${podeFr() ? `<button class="btn" onclick="formMot('${id}')">${ic('edit')}Editar</button>` : ''}${pode('excluir') ? `<button class="btn sec" style="color:var(--bad)" onclick="delMot('${id}')">${ic('trash')}Excluir</button>` : ''}</div>`
  );
}
function delMot(id) {
  const n = fretes().filter(x => x.motoristaId === id).length;
  if (n) {
    toast(`Este motorista tem ${n} frete(s). Marque como inativo em vez de excluir.`);
    return;
  }
  askConfirm(
    'Excluir definitivamente este motorista?',
    () => {
      db.motoristas = motoristas().filter(x => x.id !== id);
      save();
      closeSheet();
      render();
    },
    'Excluir'
  );
}
function pdfComissoes(id, ym) {
  const m = motor(id);
  if (!m) return;
  const l = fretes()
    .filter(x => x.motoristaId === id && x.status !== 'cancelado' && frData(x).startsWith(ym))
    .sort((a, b) => frData(a).localeCompare(frData(b)));
  try {
    const doc = criarPDF(),
      larg = doc.W - 2 * doc.M;
    pdfCabMens(doc, 'COMISSÕES', mesNome(ym));
    pdfSecao(
      doc,
      m.nome,
      `${l.length} viagem(ns) · ${litrosFmt(l.reduce((a, x) => a + frLitros(x), 0))} · ${kmFmt(l.reduce((a, x) => a + frKm(x), 0))}`
    );
    pdfTabela(
      doc,
      [
        { t: 'Data', w: 58 },
        { t: 'Nº', w: 40 },
        { t: 'Rota', w: larg - 58 - 40 - 80 - 80 },
        { t: 'Frete', w: 80, align: 'right' },
        { t: 'Comissão', w: 80, align: 'right' }
      ],
      l
        .map(x => ({
          c: [
            fdate(x.dataCarga),
            String(x.numero),
            [x.origem, x.destino].filter(Boolean).join(' → '),
            money(frValor(x)),
            money(frComissao(x))
          ]
        }))
        .concat([
          {
            c: [
              '',
              '',
              'TOTAL',
              money(l.reduce((a, x) => a + frValor(x), 0)),
              money(l.reduce((a, x) => a + frComissao(x), 0))
            ],
            destaque: true
          }
        ])
    );
    entregarArquivo(
      `Comissoes-${semAcento(m.nome).replace(/[^a-z0-9]+/gi, '-')}-${ym}.pdf`,
      'application/pdf',
      doc.finalizar('Comissões ' + ym)
    );
  } catch (e) {
    console.error(e);
    toast('Erro ao gerar o PDF');
  }
}

/* ================= RELATÓRIOS ================= */
function trRelDados(ym) {
  const l = fretes().filter(f => f.status !== 'cancelado' && frData(f).startsWith(ym));
  const T = { n: l.length, litros: 0, km: 0, valor: 0, desc: 0, receita: 0, custos: 0, com: 0, lucro: 0, falta: 0 },
    agr = (o, k, f, r) => {
      if (!o[k]) o[k] = { n: 0, litros: 0, km: 0, receita: 0, lucro: 0 };
      const a = o[k];
      a.n++;
      a.litros += frLitros(f);
      a.km += frKm(f);
      a.receita += r.receita;
      a.lucro += r.lucro;
    };
  const porV = {},
    porM = {},
    porC = {},
    porP = {},
    porCusto = {};
  l.forEach(f => {
    const r = frRes(f),
      fa = frFalta(f);
    T.litros += frLitros(f);
    T.km += frKm(f);
    T.valor += r.valor;
    T.desc += r.descFalta;
    T.receita += r.receita;
    T.custos += r.custos;
    T.com += r.comissao;
    T.lucro += r.lucro;
    if (fa && fa.exc > 0) T.falta += fa.exc;
    agr(porV, placaV(f.cavaloId) || '(sem veículo)', f, r);
    agr(porM, motor(f.motoristaId)?.nome || '(sem motorista)', f, r);
    agr(porC, cli(f.clienteId)?.nome || '(sem cliente)', f, r);
    (f.itens || []).forEach(i => {
      const k = i.produto || '(não informado)';
      porP[k] = (porP[k] || 0) + nv(i.litros);
    });
    (f.custos || []).forEach(c => {
      porCusto[c.tipo] = (porCusto[c.tipo] || 0) + nv(c.valor);
    });
  });
  const ML = manutFrota().filter(m => (m.data || '').startsWith(ym)),
    porVM = {},
    porCat = {};
  T.manut = 0;
  ML.forEach(m => {
    const t = mfTotal(m),
      k = placaV(m.veiculoId) || '(veículo removido)';
    T.manut += t;
    porVM[k] = (porVM[k] || 0) + t;
    const cs = (m.categorias || []).length ? m.categorias : ['Outros'];
    cs.forEach(c => (porCat[c] = (porCat[c] || 0) + t / cs.length));
  });
  T.nManut = ML.length;
  T.final = T.lucro - T.manut;
  const ar = fretes().filter(frAReceber);
  return {
    ML,
    porVM,
    porCat,
    l,
    T,
    porV,
    porM,
    porC,
    porP,
    porCusto,
    aReceber: ar.reduce((a, f) => a + frRes(f).receita, 0),
    nAReceber: ar.length
  };
}
const ordObj = (o, k) => Object.entries(o).sort((a, b) => (k ? b[1][k] - a[1][k] : b[1] - a[1]));
function vRelTransp() {
  const ym = st.mesT || (st.mesT = mesAtual()),
    D = trRelDados(ym),
    T = D.T,
    fin = pode('financeiro');
  let h = `<div class="mnmes"><button class="hbtn2" onclick="st.mesT=mesSoma(st.mesT,-1);render()" aria-label="Mês anterior">‹</button><b>${(t => t[0].toUpperCase() + t.slice(1))(mesNomeLongo(ym))}</b><button class="hbtn2" onclick="st.mesT=mesSoma(st.mesT,1);render()" aria-label="Próximo mês">›</button></div>
  <div class="expbar"><span>Exportar:</span><button class="btn sec" onclick="pdfRelTransp('${ym}')">📄 PDF</button></div>
  <div class="kpis">${kpi('Fretes', T.n)}${kpi(tx('qtdT'), litrosFmt(T.litros))}${kpi('Km rodados', kmFmt(T.km))}${kpi(tx('faltaTol'), litrosFmt(T.falta), T.falta ? 'neg' : '')}</div>`;
  if (fin) {
    const mg = T.receita ? (T.lucro / T.receita) * 100 : 0;
    h += `<div class="sect"><h3>Resultado do mês</h3><div class="kpis">${kpi('Faturamento', money(T.receita), 'pos')}${kpi('Despesas de viagem', money(T.custos), T.custos ? 'neg' : '')}${kpi('Comissões', money(T.com), T.com ? 'neg' : '')}${kpi(tx('descs'), money(T.desc), T.desc ? 'neg' : '')}${kpi('Lucro dos fretes', money(T.lucro), T.lucro < 0 ? 'neg' : 'pos')}${kpi('Manutenção da frota', money(T.manut), T.manut ? 'neg' : '')}${kpi('Resultado após manutenção', money(T.final), T.final < 0 ? 'neg' : 'pos', true)}${kpi('Margem', mg.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '%')}${kpi(tx('freteMedio'), money(T.litros ? T.receita / (T.litros / 1000) : 0))}${kpi('Faturamento por km', money(T.km ? T.receita / T.km : 0))}</div>
    <div class="card"><div class="kv"><span>Total a receber (todos os meses)</span><span><b style="color:var(--bad)">${money(D.aReceber)}</b> (${D.nAReceber})</span></div></div></div>`;
  }
  const tab = (tit, o) => {
    const e = ordObj(o, fin ? 'receita' : 'litros');
    if (!e.length) return '';
    return `<div class="sect"><h3>${tit}</h3>${e.map(([k, a]) => `<div class="kv"><span>${esc(k)} <span class="hint" style="margin:0">· ${a.n} frete(s) · ${litrosFmt(a.litros)}${a.km ? ' · ' + kmFmt(a.km) : ''}</span></span><span>${fin ? `<b>${money(a.receita)}</b><br><span style="font-size:12px;color:${a.lucro < 0 ? 'var(--bad)' : 'var(--ok)'}">lucro ${money(a.lucro)}</span>` : ''}</span></div>`).join('')}</div>`;
  };
  h += tab('Por veículo (cavalo)', D.porV) + tab('Por motorista', D.porM) + tab('Por cliente', D.porC);
  const p = ordObj(D.porP);
  if (p.length)
    h += `<div class="sect"><h3>${tx('porProd')}</h3>${p.map(([k, v]) => `<div class="kv"><span>${esc(k)}</span><span>${litrosFmt(v)}</span></div>`).join('')}</div>`;
  if (fin && D.ML.length) {
    h += `<div class="sect"><h3>Manutenção da frota</h3><div class="sub">${D.ML.length} manutenção(ões) · ${money(T.manut)}</div>${ordObj(
      D.porVM
    )
      .map(([k, v]) => `<div class="kv"><span>${esc(k)}</span><span>${money(v)}</span></div>`)
      .join('')}<div class="sub" style="margin:10px 0 4px">Por serviço</div>${ordObj(D.porCat)
      .map(([k, v]) => `<div class="kv"><span>${esc(k)}</span><span>${money(v)}</span></div>`)
      .join(
        ''
      )}<div class="btns"><button class="btn sec full" onclick="st.f.frota='manut';st.f.mf='lista';go('frota')">Ver manutenções do mês</button></div></div>`;
  }
  const c = ordObj(D.porCusto);
  if (fin && c.length)
    h += `<div class="sect"><h3>Despesas por tipo</h3>${c.map(([k, v]) => `<div class="kv"><span>${esc(k)}</span><span>${money(v)}</span></div>`).join('')}</div>`;
  if (!T.n) h += empty('chart', `Nenhum frete em ${mesNome(ym)}.`);
  return h;
}
function pdfRelTransp(ym) {
  const D = trRelDados(ym),
    T = D.T,
    fin = pode('financeiro');
  try {
    const doc = criarPDF(),
      larg = doc.W - 2 * doc.M;
    pdfCabMens(doc, 'RELATÓRIO DE FRETES', mesNome(ym));
    pdfSecao(doc, 'Resumo', mesNomeLongo(ym));
    const r = [
      ['Fretes', String(T.n)],
      [tx('qtdT'), litrosFmt(T.litros)],
      ['Km rodados', kmFmt(T.km)],
      [tx('faltaTol'), litrosFmt(T.falta)]
    ].concat(
      fin
        ? [
            ['Faturamento', money(T.receita)],
            ['Despesas de viagem', money(T.custos)],
            ['Comissões', money(T.com)],
            [tx('descs'), money(T.desc)],
            ['Lucro dos fretes', money(T.lucro)],
            ['Manutenção da frota', money(T.manut)],
            ['Resultado após manutenção', money(T.final)],
            ['A receber (todos os meses)', money(D.aReceber)]
          ]
        : []
    );
    pdfTabela(
      doc,
      [
        { t: 'Indicador', w: larg - 160 },
        { t: 'Valor', w: 160, align: 'right' }
      ],
      r.map(c => ({ c, destaque: c[0] === 'Resultado após manutenção' }))
    );
    const tb = (t, o) => {
      const e = ordObj(o, fin ? 'receita' : 'litros');
      if (!e.length) return;
      pdfSecao(doc, t);
      pdfTabela(
        doc,
        [
          { t: 'Nome', w: larg - 50 - 90 - (fin ? 180 : 0) },
          { t: 'Fretes', w: 50, align: 'right' },
          { t: tx('qtdK'), w: 90, align: 'right' }
        ].concat(
          fin
            ? [
                { t: 'Faturamento', w: 90, align: 'right' },
                { t: 'Lucro', w: 90, align: 'right' }
              ]
            : []
        ),
        e.map(([k, a]) => ({
          c: [k, String(a.n), litrosFmt(a.litros)].concat(fin ? [money(a.receita), money(a.lucro)] : [])
        }))
      );
    };
    tb('Por veículo', D.porV);
    tb('Por motorista', D.porM);
    tb('Por cliente', D.porC);
    if (fin && D.ML.length) {
      pdfSecao(doc, 'Manutenção da frota', `${D.ML.length} manutenção(ões) · ${money(T.manut)}`);
      pdfTabela(
        doc,
        [
          { t: 'Data', w: 56 },
          { t: 'Placa', w: 64 },
          { t: 'Km', w: 66, align: 'right' },
          { t: 'Serviço', w: larg - 56 - 64 - 66 - 90 },
          { t: 'Total', w: 90, align: 'right' }
        ],
        D.ML.slice()
          .sort((a, b) => (a.data || '').localeCompare(b.data || ''))
          .map(m => ({
            c: [
              fdate(m.data),
              placaV(m.veiculoId),
              m.km ? nv(m.km).toLocaleString('pt-BR') : '—',
              (m.categorias || []).join(', ') || m.descricao || '—',
              money(mfTotal(m))
            ]
          }))
      );
    }
    pdfSecao(doc, 'Fretes do mês');
    pdfTabela(
      doc,
      [
        { t: 'Data', w: 56 },
        { t: 'Nº', w: 34 },
        { t: 'Cliente', w: 110 },
        { t: 'Rota', w: larg - 56 - 34 - 110 - 60 - 70 - (fin ? 80 : 0) },
        { t: 'Placa', w: 60 },
        { t: tx('qtdK'), w: 70, align: 'right' }
      ].concat(fin ? [{ t: 'Valor', w: 80, align: 'right' }] : []),
      D.l
        .sort((a, b) => frData(a).localeCompare(frData(b)))
        .map(f => ({
          c: [
            fdate(f.dataCarga),
            String(f.numero),
            cli(f.clienteId)?.nome || '—',
            [f.origem, f.destino].filter(Boolean).join(' → '),
            placaV(f.cavaloId),
            litrosFmt(frLitros(f))
          ].concat(fin ? [money(frRes(f).receita)] : [])
        })),
      { vazio: 'Nenhum frete no mês.' }
    );
    entregarArquivo(`Relatorio-fretes-${ym}.pdf`, 'application/pdf', doc.finalizar('Relatório de fretes ' + ym));
  } catch (e) {
    console.error(e);
    toast('Erro ao gerar o PDF');
  }
}

/* ================= DADOS DE EXEMPLO ================= */
function amostraTransp(t) {
  if (trG()) return amostraGraos(t);
  const mkC = (nome, tel, doc) => {
    const c = {
      id: uid(),
      nome,
      telefone: tel,
      documento: doc || '',
      endereco: '',
      bairro: '',
      email: '',
      obs: '',
      criado: Date.now(),
      equipamentos: []
    };
    db.clientes.push(c);
    return c;
  };
  const c1 = mkC('Distribuidora Amazônia Combustíveis', '(92) 99111-2233'),
    c2 = mkC('Rede de Postos Rio Negro', '(92) 99222-3344'),
    c3 = mkC('Posto Estrela do Norte', '(92) 99333-4455');
  const mkV = (tipo, placa, marca, modelo, comps, km, docs) => {
    const v = {
      id: uid(),
      criado: Date.now(),
      tipo,
      placa,
      marca,
      modelo,
      ano: '2021',
      compartimentos: comps,
      capacidade: comps.reduce((a, x) => a + x, 0),
      km,
      docs,
      ativo: true
    };
    db.frota.push(v);
    return v;
  };
  const cv1 = mkV('cavalo', 'QZA-1B23', 'Scania', 'R 450', [], 245000, {
    crlv: addMonths(t, 5),
    antt: addMonths(t, 14),
    tacografo: addDays(t, 12),
    seguro: addMonths(t, 7)
  });
  const cv2 = mkV('cavalo', 'PHX-4C56', 'Volvo', 'FH 460', [], 318000, {
    crlv: addMonths(t, 2),
    antt: addMonths(t, 9),
    tacografo: addMonths(t, 8),
    seguro: addDays(t, -3)
  });
  const cr1 = mkV('carreta', 'OAB-7D89', 'Randon', 'Tanque 45 mil', [5000, 5000, 10000, 10000, 15000], '', {
    crlv: addMonths(t, 5),
    civ: addMonths(t, 3),
    cipp: addDays(t, 20)
  });
  const cr2 = mkV('carreta', 'NOX-2E10', 'Librelato', 'Tanque 30 mil', [5000, 10000, 15000], '', {
    crlv: addMonths(t, 2),
    civ: addMonths(t, 6),
    cipp: addMonths(t, 10)
  });
  const mkM = (nome, tel, cpf, cnhVal, moppVal, asoVal) => {
    const m = {
      id: uid(),
      criado: Date.now(),
      nome,
      telefone: tel,
      cpf,
      cnh: '0' + Math.floor(1e9 + Math.random() * 9e9),
      cnhCat: 'E',
      cnhVal,
      moppVal,
      asoVal,
      comissao: 10,
      ativo: true
    };
    db.motoristas.push(m);
    return m;
  };
  const m1 = mkM('Carlos Henrique Souza', '(92) 99444-5566', '', addMonths(t, 30), addMonths(t, 18), addMonths(t, 4)),
    m2 = mkM('José Ribamar Lima', '(92) 99555-6677', '', addMonths(t, 12), addDays(t, 25), addMonths(t, 9));
  let n = 1;
  const fr = (dias, cl, orig, dest, cav, car, mot, itens, st2, ent, km, unit, custos, rec) => {
    const d = addDays(t, dias),
      f = {
        id: uid(),
        numero: n++,
        criado: Date.now(),
        clienteId: cl.id,
        dataCarga: d,
        dataEntrega: st2 === 'entregue' ? addDays(d, 1) : '',
        status: st2,
        origem: orig,
        destino: dest,
        cavaloId: cav.id,
        carretaId: car.id,
        motoristaId: mot.id,
        itens: itens.map((x, i) => ({ comp: String(i + 1), produto: x[0], litros: x[1] })),
        litrosEntregues: ent,
        tolerancia: 0.5,
        precoFalta: 6.2,
        cobranca: 'm3',
        valorUnit: unit,
        kmIni: '',
        kmFim: '',
        distancia: km,
        comissao: 10,
        custos: custos.map(([tipo, valor]) => ({ tipo, valor })),
        nf: String(45000 + n),
        cte: String(1200 + n),
        recebido: !!rec,
        recebidoEm: rec ? addDays(d, 10) : '',
        formaPag: rec ? 'pix' : '',
        vencRec: addDays(d, 15)
      };
    db.fretes.push(f);
  };
  const G = 'Gasolina C comum',
    D = 'Diesel S10',
    E = 'Etanol hidratado (EHC)';
  fr(
    -40,
    c1,
    'Base Distribuidora – Manaus/AM',
    'Posto Central – Itacoatiara/AM',
    cv1,
    cr1,
    m1,
    [
      [G, 5000],
      [G, 5000],
      [E, 10000],
      [D, 10000],
      [D, 15000]
    ],
    'entregue',
    44780,
    270,
    95,
    [
      ['Diesel (abastecimento)', 1450],
      ['Diária / alimentação', 180]
    ],
    true
  );
  fr(
    -33,
    c2,
    'Base Distribuidora – Manaus/AM',
    'Posto Rio Negro – Manacapuru/AM',
    cv2,
    cr2,
    m2,
    [
      [D, 5000],
      [D, 10000],
      [D, 15000]
    ],
    'entregue',
    29850,
    98,
    120,
    [
      ['Diesel (abastecimento)', 620],
      ['Balsa / travessia', 350]
    ],
    true
  );
  fr(
    -12,
    c3,
    'Base Distribuidora – Manaus/AM',
    'Posto Estrela do Norte – Presidente Figueiredo/AM',
    cv1,
    cr1,
    m1,
    [
      [G, 5000],
      [G, 5000],
      [G, 10000],
      [D, 10000],
      [D, 15000]
    ],
    'entregue',
    44620,
    125,
    110,
    [
      ['Diesel (abastecimento)', 780],
      ['Pedágio', 0]
    ],
    true
  );
  fr(
    -6,
    c1,
    'Base Distribuidora – Manaus/AM',
    'Posto Central – Itacoatiara/AM',
    cv2,
    cr2,
    m2,
    [
      [E, 5000],
      [G, 10000],
      [D, 15000]
    ],
    'entregue',
    29820,
    270,
    95,
    [
      ['Diesel (abastecimento)', 1380],
      ['Diária / alimentação', 150]
    ],
    false
  );
  fr(
    -2,
    c2,
    'Base Distribuidora – Manaus/AM',
    'Posto Rio Negro – Manacapuru/AM',
    cv1,
    cr1,
    m1,
    [
      [D, 5000],
      [D, 5000],
      [D, 10000],
      [D, 10000],
      [D, 15000]
    ],
    'entregue',
    44950,
    98,
    120,
    [['Diesel (abastecimento)', 600]],
    false
  );
  fr(
    0,
    c3,
    'Base Distribuidora – Manaus/AM',
    'Posto Estrela do Norte – Presidente Figueiredo/AM',
    cv2,
    cr2,
    m2,
    [
      [G, 5000],
      [E, 10000],
      [D, 15000]
    ],
    'transito',
    '',
    125,
    110,
    [],
    false
  );
  fr(
    1,
    c1,
    'Base Distribuidora – Manaus/AM',
    'Posto Central – Itacoatiara/AM',
    cv1,
    cr1,
    m1,
    [
      [G, 5000],
      [G, 5000],
      [D, 10000],
      [D, 10000],
      [D, 15000]
    ],
    'programado',
    '',
    270,
    95,
    [],
    false
  );
  let mn = 1;
  const mf = (dias, v, km, tipo, cats, desc, ofic, pecas, mao, proxKm, proxData) =>
    db.manutfrota.push({
      id: uid(),
      numero: mn++,
      criado: Date.now(),
      veiculoId: v.id,
      data: addDays(t, dias),
      km,
      tipo,
      categorias: cats,
      descricao: desc,
      oficina: ofic,
      nf: '',
      pecas: pecas.map(([nome, qtd, valor]) => ({ nome, qtd, valor })),
      maoObra: mao,
      outros: 0,
      pago: true,
      formaPag: 'pix',
      proxKm,
      proxData,
      obs: ''
    });
  mf(
    -95,
    cv1,
    225500,
    'preventiva',
    ['Troca de óleo do motor', 'Filtros (óleo, ar, combustível)'],
    'Troca de óleo e filtros',
    'Diesel Center Manaus',
    [
      ['Óleo de motor 15W40 (litro)', 38, 32],
      ['Filtro de óleo', 2, 95],
      ['Filtro de combustível', 1, 120],
      ['Filtro separador de água', 1, 140]
    ],
    350,
    245500,
    ''
  );
  mf(
    -50,
    cv2,
    300100,
    'corretiva',
    ['Freios'],
    'Troca de lonas e regulagem do 2º eixo',
    'Freios Amazonas',
    [
      ['Lona de freio', 8, 85],
      ['Catraca de freio', 1, 320]
    ],
    600,
    '',
    addMonths(t, 4)
  );
  mf(
    -20,
    cr1,
    '',
    'preventiva',
    ['Válvulas e bocais do tanque', 'Descontaminação do tanque'],
    'Troca da vedação das bocas de visita e descontaminação',
    'Tanques Norte',
    [
      ['Vedação da boca de visita', 5, 90],
      ['Válvula de fundo', 1, 980]
    ],
    700,
    '',
    addMonths(t, 6)
  );
  mf(
    -8,
    cv2,
    317000,
    'preventiva',
    ['Troca de óleo do motor', 'Filtros (óleo, ar, combustível)'],
    'Troca de óleo e filtros',
    'Diesel Center Manaus',
    [
      ['Óleo de motor 15W40 (litro)', 38, 32],
      ['Filtro de óleo', 2, 95],
      ['Filtro de ar', 1, 260]
    ],
    350,
    337000,
    ''
  );
  mf(
    -4,
    cv1,
    244800,
    'preventiva',
    ['Pneus'],
    '2 pneus novos no eixo de tração',
    'Pneus Rio Negro',
    [['Pneu 295/80 R22.5', 2, 2350]],
    120,
    '',
    ''
  );
  db.config.seqManutF = mn;
  db.config.seqFrete = n;
  db.config.transp = { tolerancia: 0.5, precoFalta: 6.2, comissao: 10, cobranca: 'm3', valorUnit: 95 };
  save();
  closeSheet();
  go('inicio');
  toast('Dados de exemplo (transporte de combustível) carregados');
}

/* ================= MANUTENÇÃO DA FROTA ================= */
/* coleção manutfrota: {id,numero,veiculoId,data,km,tipo,categorias[],descricao,oficina,nf,pecas[{nome,qtd,valor}],maoObra,outros,proxKm,proxData,pago,formaPag,obs} */
const MF_TIPO = [
  ['preventiva', 'Preventiva', 'ok'],
  ['corretiva', 'Corretiva', 'warn'],
  ['socorro', 'Socorro na estrada', 'bad']
];
const mfTipo = k => MF_TIPO.find(x => x[0] === k) || MF_TIPO[0];
const MF_CAT = [
  'Troca de óleo do motor',
  'Filtros (óleo, ar, combustível)',
  'Óleo de câmbio / diferencial',
  'Pneus',
  'Freios',
  'Suspensão / molas',
  'Embreagem',
  'Motor',
  'Câmbio',
  'Elétrica / baterias',
  'Arrefecimento / radiador',
  'Lubrificação / graxa (5ª roda, pinos)',
  'Válvulas e bocais do tanque',
  'Descontaminação do tanque',
  'Funilaria / pintura',
  'Tacógrafo',
  'Ar-condicionado',
  'Revisão geral',
  'Outros'
];
const MF_CAT_G = MF_CAT.flatMap(c =>
    c === 'Válvulas e bocais do tanque'
      ? ['Lona / enlonamento', 'Assoalho, tampas e fueiros']
      : c === 'Descontaminação do tanque'
        ? ['Basculante / cilindro hidráulico']
        : [c]
  ),
  mfCat = () => (trG() ? MF_CAT_G : MF_CAT);
const MF_PECAS = [
  'Óleo de motor 15W40 (litro)',
  'Filtro de óleo',
  'Filtro de combustível',
  'Filtro separador de água',
  'Filtro de ar',
  'Filtro secador de ar',
  'Filtro de Arla',
  'Pneu 295/80 R22.5',
  'Pneu 275/80 R22.5',
  'Recapagem de pneu',
  'Lona de freio',
  'Tambor de freio',
  'Catraca de freio',
  'Bateria',
  'Lâmpada',
  'Correia',
  'Mangueira',
  'Graxa (kg)',
  'Válvula de fundo',
  'Mangote',
  'Vedação da boca de visita',
  'Amortecedor',
  'Bolsa de ar (suspensão)',
  'Kit embreagem'
];
const MF_PECAS_G = [
    'Lona de cobertura',
    'Catraca / esticador de lona',
    'Corda / cinta de amarração',
    'Fueiro',
    'Tampa lateral',
    'Cilindro hidráulico do basculante',
    'Óleo hidráulico (litro)'
  ],
  mfPecasL = () =>
    trG()
      ? MF_PECAS.filter(p => !['Válvula de fundo', 'Mangote', 'Vedação da boca de visita'].includes(p)).concat(
          MF_PECAS_G
        )
      : MF_PECAS;
const manutFrota = () => db.manutfrota || (db.manutfrota = []);
const mfPecas = m => (m.pecas || []).reduce((a, p) => a + nv(p.qtd || 1) * nv(p.valor), 0);
const mfTotal = m => mfPecas(m) + nv(m.maoObra) + nv(m.outros);
const mfDoVeic = id =>
  manutFrota()
    .filter(m => m.veiculoId === id)
    .sort((a, b) => (b.data || '').localeCompare(a.data || '') || nv(b.km) - nv(a.km));
/* próxima manutenção: para cada veículo e categoria, vale o último registro que tem próxima (km ou data) */
function mfProximas(vid) {
  const out = [];
  frota()
    .filter(v => v.ativo !== false && (!vid || v.id === vid))
    .forEach(v => {
      const l = mfDoVeic(v.id),
        vistos = new Set();
      l.forEach(m => {
        const cats = (m.categorias || []).length ? m.categorias : ['Outros'];
        const novas = cats.filter(c => !vistos.has(c));
        cats.forEach(c => vistos.add(c));
        if (!novas.length) return;
        if (!m.proxKm && !m.proxData) return;
        const kmA = nv(v.km),
          fk = m.proxKm ? nv(m.proxKm) - kmA : null,
          sd = docSit(m.proxData);
        const s =
          (fk !== null && fk <= 0) || sd === 'vencido'
            ? 'vencido'
            : (fk !== null && fk <= 2000) || sd === 'avencer'
              ? 'avencer'
              : 'ok';
        out.push({ v, m, cats: novas, s, fk });
      });
    });
  return out;
}
const mfQuando = p =>
  [
    p.m.proxKm
      ? `${kmFmt(p.m.proxKm)}${p.fk !== null ? (p.fk <= 0 ? ` (passou ${kmFmt(-p.fk)})` : ` (faltam ${kmFmt(p.fk)})`) : ''}`
      : '',
    p.m.proxData ? fdate(p.m.proxData) : ''
  ]
    .filter(Boolean)
    .join(' ou ');
const mfProxHtml = p =>
  `<div class="item" onclick="verManutF('${p.m.id}')"><div class="av" style="border-radius:12px">🔧</div><div class="b"><div class="t">${esc(p.v.placa)} · ${esc(p.cats.join(', '))}</div><div class="s s1">Próxima: ${mfQuando(p)}</div><div class="pe"><span class="tag ${DOC_ST[p.s][1]}">${p.s === 'vencido' ? 'Vencida' : p.s === 'avencer' ? 'Próxima' : 'Em dia'}</span></div></div></div>`;
function itemManutF(m) {
  const v = veic(m.veiculoId),
    [, tl, tc] = mfTipo(m.tipo);
  return `<div class="item" onclick="verManutF('${m.id}')"><div class="av" style="border-radius:12px;font-size:11px;line-height:1.1;text-align:center">${m.data ? fdateShort(m.data) : '—'}<br>🔧</div>
   <div class="b"><div class="t">${esc(v ? v.placa : '(veículo removido)')} · ${esc((m.categorias || []).join(', ') || m.descricao || 'Manutenção')}</div><div class="s s1">${m.km !== '' && m.km != null ? kmFmt(m.km) : 'km não informado'}${m.oficina ? ' · ' + esc(m.oficina) : ''}${(m.pecas || []).length ? ' · ' + m.pecas.length + ' peça(s)' : ''}</div>
   <div class="pe"><b>${money(mfTotal(m))}</b><span class="tag ${tc}">${tl}</span></div></div></div>`;
}
function vManutFrota() {
  const f = st.f.mf || 'lista',
    q = st.q.mf || '',
    ym = st.mesT || (st.mesT = mesAtual()),
    ano = ym.slice(0, 4),
    L = manutFrota(),
    px = mfProximas().filter(p => p.s !== 'ok');
  const mes = L.filter(m => (m.data || '').startsWith(ym)),
    noAno = L.filter(m => (m.data || '').startsWith(ano));
  let h = `<div class="mnmes"><button class="hbtn2" onclick="st.mesT=mesSoma(st.mesT,-1);render()" aria-label="Mês anterior">‹</button><b>${(t => t[0].toUpperCase() + t.slice(1))(mesNomeLongo(ym))}</b><button class="hbtn2" onclick="st.mesT=mesSoma(st.mesT,1);render()" aria-label="Próximo mês">›</button></div>
  <div class="kpis">${kpi('Gasto no mês', money(mes.reduce((a, m) => a + mfTotal(m), 0)), mes.length ? 'neg' : '')}${kpi('Manutenções no mês', mes.length)}${kpi('Gasto em ' + ano, money(noAno.reduce((a, m) => a + mfTotal(m), 0)))}${kpi('Vencidas / próximas', px.length, px.some(p => p.s === 'vencido') ? 'neg' : '')}</div>
  ${podeFr() ? `<div class="mnacoes"><button class="btn full" onclick="formManutF()">${ic('plus')}Registrar manutenção</button></div>` : ''}
  <div class="chips" style="padding-top:0">${[
    ['lista', `Do mês (${mes.length})`],
    ['todas', `Todas (${L.length})`],
    ['proximas', `Próximas (${px.length})`]
  ]
    .map(
      ([k, t]) =>
        `<button class="chip ${f === k ? 'on' : ''}" style="font-size:12.5px;padding:5px 10px" onclick="st.f.mf='${k}';render()">${t}</button>`
    )
    .join('')}</div>`;
  if (f === 'proximas') {
    const all = mfProximas().sort(
      (a, b) => ({ vencido: 0, avencer: 1, ok: 2 })[a.s] - { vencido: 0, avencer: 1, ok: 2 }[b.s]
    );
    return (
      h +
      (all.length
        ? all.map(mfProxHtml).join('')
        : empty(
            'tool',
            'Nenhuma próxima manutenção programada.<div class="hint" style="margin:6px 0 0">Ao registrar uma manutenção, informe o km ou a data da próxima (ex.: troca de óleo a cada 20.000 km).</div>'
          ))
    );
  }
  h += searchBox('mf', 'Buscar placa, serviço, peça, oficina, NF');
  const l = (f === 'lista' ? mes : L)
    .filter(m =>
      match(
        q,
        placaV(m.veiculoId),
        m.descricao,
        m.oficina,
        m.nf,
        (m.categorias || []).join(' '),
        (m.pecas || []).map(p => p.nome).join(' ')
      )
    )
    .sort((a, b) => (b.data || '').localeCompare(a.data || ''));
  if (!l.length)
    return (
      h +
      empty(
        'tool',
        L.length ? 'Nenhuma manutenção encontrada.' : 'Nenhuma manutenção registrada.',
        podeFr() && !L.length ? `<br><button class="btn" onclick="formManutF()">Registrar manutenção</button>` : ''
      )
    );
  let g = '';
  l.forEach(m => {
    const k = (m.data || '').slice(0, 7);
    if (f === 'todas' && k !== g) {
      g = k;
      const n = l.filter(x => (x.data || '').startsWith(k));
      h += `<div class="dgroup">${k ? mesNomeLongo(k) : 'Sem data'} · ${money(n.reduce((a, x) => a + mfTotal(x), 0))}</div>`;
    }
    h += itemManutF(m);
  });
  return h;
}
function formManutF(id, vid) {
  if (!frGuard('frota')) return;
  if (!frota().length) {
    toast('Cadastre os veículos da frota primeiro');
    formVeic();
    return;
  }
  const m = id
    ? manutFrota().find(x => x.id === id)
    : {
        veiculoId: vid || '',
        data: today(),
        tipo: 'preventiva',
        categorias: [],
        pecas: [],
        pago: true,
        formaPag: 'pix'
      };
  if (!m) return;
  if (!id && m.veiculoId) {
    const v = veic(m.veiculoId);
    if (v && v.km !== '' && v.km != null) m.km = v.km;
  }
  st.mfTmp = { pecas: (m.pecas || []).map(p => Object.assign({}, p)), cats: new Set(m.categorias || []) };
  const ofs = [
    ...new Set(
      manutFrota()
        .map(x => x.oficina)
        .filter(Boolean)
    )
  ].sort();
  openSheet(
    id ? `Editar manutenção nº ${m.numero}` : 'Registrar manutenção',
    `
  <datalist id="dlPeca">${[...new Set(mfPecasL().concat(manutFrota().flatMap(x => (x.pecas || []).map(p => p.nome))))].map(p => `<option value="${esc(p)}">`).join('')}</datalist>
  <datalist id="dlOfic">${ofs.map(p => `<option value="${esc(p)}">`).join('')}</datalist>
  <label style="margin-top:0">Veículo *</label><select class="in" id="mfVeic" onchange="mfVeicKm()">${veicOpts(['cavalo', 'truck', 'carreta', 'bitrem'], m.veiculoId, 'Selecione…')}</select>
  <div class="row"><div><label>Data *</label><input class="in" type="date" id="mfData" value="${m.data || ''}"></div><div><label>Km no momento *</label><input class="in" id="mfKm" inputmode="numeric" value="${m.km ?? ''}" placeholder="Hodômetro"></div></div>
  <div class="hint" id="mfKmHint"></div>
  <label>Tipo</label><select class="in" id="mfTipo">${MF_TIPO.map(([k, n]) => `<option value="${k}" ${k === m.tipo ? 'selected' : ''}>${n}</option>`).join('')}</select>
  <label>O que foi feito *</label><div class="chips" id="mfCats" style="padding:0;flex-wrap:wrap">${mfCatsHtml()}</div>
  <label>Descrição do serviço</label><textarea class="in" id="mfDesc" rows="2" placeholder="Ex: troca de óleo e filtros, regulagem de freio do 2º eixo">${esc(m.descricao)}</textarea>
  <div class="row"><div><label>Oficina / mecânico</label><input class="in" id="mfOfic" list="dlOfic" value="${esc(m.oficina)}"></div><div><label>Nº NF / OS</label><input class="in" id="mfNf" value="${esc(m.nf)}"></div></div>
  <h2>Peças trocadas</h2><div id="mfPecas">${mfPecasHtml()}</div>
  <button type="button" class="btn sec full" onclick="mfAddPeca()">${ic('plus')}Adicionar peça</button>
  <div class="row"><div><label>Mão de obra (R$)</label><input class="in" id="mfMao" inputmode="decimal" value="${m.maoObra ? moneyIn(m.maoObra) : ''}" placeholder="0,00" oninput="mfCalc()"></div><div><label>Outros gastos (R$)</label><input class="in" id="mfOutros" inputmode="decimal" value="${m.outros ? moneyIn(m.outros) : ''}" placeholder="Guincho, deslocamento…" oninput="mfCalc()"></div></div>
  <div class="card" id="mfTot" style="margin-top:10px"></div>
  <div class="row"><div><label>Pagamento</label><select class="in" id="mfPago"><option value="1" ${m.pago !== false ? 'selected' : ''}>Pago</option><option value="0" ${m.pago === false ? 'selected' : ''}>A pagar</option></select></div>
   <div><label>Forma</label><select class="in" id="mfForma">${[
     ['pix', 'Pix'],
     ['dinheiro', 'Dinheiro'],
     ['boleto', 'Boleto'],
     ['credito', 'Cartão de crédito'],
     ['debito', 'Cartão de débito'],
     ['transferencia', 'Transferência'],
     ['faturado', 'Faturado / prazo']
   ]
     .map(([k, n]) => `<option value="${k}" ${k === m.formaPag ? 'selected' : ''}>${n}</option>`)
     .join('')}</select></div></div>
  <h2>Próxima manutenção</h2>
  <div class="row"><div><label style="margin-top:0">Com quantos km</label><input class="in" id="mfProxKm" inputmode="numeric" value="${m.proxKm ?? ''}"></div><div><label style="margin-top:0">Ou na data</label><input class="in" type="date" id="mfProxData" value="${m.proxData || ''}"></div></div>
  <div class="chips" style="padding:6px 0 0">${[5000, 10000, 20000, 30000, 50000].map(k => `<button type="button" class="chip" style="font-size:12px;padding:4px 9px" onclick="mfProxSoma(${k})">+${k / 1000} mil km</button>`).join('')}${[3, 6, 12].map(n => `<button type="button" class="chip" style="font-size:12px;padding:4px 9px" onclick="$('mfProxData').value=addMonths(val('mfData')||today(),${n})">+${n} meses</button>`).join('')}</div>
  <div class="hint">O app avisa quando faltar 2.000 km (pelo km atual do veículo) ou 30 dias.</div>
  <label>Observações</label><textarea class="in" id="mfObs" rows="2">${esc(m.obs)}</textarea>
  <div class="btns"><button class="btn full" onclick="saveManutF(${id ? `'${id}'` : ''})">${ic('check')}Salvar manutenção</button></div>`
  );
  mfCalc();
  mfKmHint();
}
function mfCatsHtml() {
  return mfCat()
    .map(
      (c, i) =>
        `<button type="button" class="chip ${st.mfTmp.cats.has(c) ? 'on' : ''}" style="font-size:12px;padding:5px 9px;margin:0 4px 6px 0" onclick="mfTogCat(${i})">${c}</button>`
    )
    .join('');
}
function mfTogCat(i) {
  const c = mfCat()[i];
  st.mfTmp.cats.has(c) ? st.mfTmp.cats.delete(c) : st.mfTmp.cats.add(c);
  $('mfCats').innerHTML = mfCatsHtml();
}
function mfPecasHtml() {
  return (
    st.mfTmp.pecas
      .map(
        (p, i) => `<div class="row" style="align-items:flex-end;margin-bottom:6px">
  <div style="flex:2.2"><label style="margin-top:0;font-size:11.5px">Peça</label><input class="in" list="dlPeca" value="${esc(p.nome)}" oninput="st.mfTmp.pecas[${i}].nome=this.value"></div>
  <div style="flex:0 0 58px"><label style="margin-top:0;font-size:11.5px">Qtd</label><input class="in" inputmode="decimal" value="${esc(String(p.qtd ?? 1).replace('.', ','))}" oninput="st.mfTmp.pecas[${i}].qtd=this.value;mfCalc()"></div>
  <div><label style="margin-top:0;font-size:11.5px">Valor un. (R$)</label><input class="in" inputmode="decimal" value="${p.valor ? moneyIn(p.valor) : ''}" oninput="st.mfTmp.pecas[${i}].valor=this.value;mfCalc()"></div>
  <button type="button" class="x" style="flex:0 0 34px;margin-bottom:3px" onclick="st.mfTmp.pecas.splice(${i},1);$('mfPecas').innerHTML=mfPecasHtml();mfCalc()" aria-label="Remover">${ic('trash')}</button></div>`
      )
      .join('') || '<div class="hint" style="margin-top:0">Nenhuma peça. Toque em “Adicionar peça”.</div>'
  );
}
function mfAddPeca() {
  st.mfTmp.pecas.push({ nome: '', qtd: 1, valor: '' });
  $('mfPecas').innerHTML = mfPecasHtml();
}
function mfCalc() {
  const box = $('mfTot');
  if (!box) return;
  const m = { pecas: st.mfTmp.pecas, maoObra: nv(val('mfMao')), outros: nv(val('mfOutros')) };
  box.innerHTML = `<div class="kv"><span>Peças</span><span>${money(mfPecas(m))}</span></div><div class="kv"><span>Mão de obra</span><span>${money(m.maoObra)}</span></div>${m.outros ? `<div class="kv"><span>Outros</span><span>${money(m.outros)}</span></div>` : ''}<div class="kv"><span><b>Total</b></span><span><b>${money(mfTotal(m))}</b></span></div>`;
}
function mfVeicKm() {
  const v = veic(val('mfVeic'));
  if (v && v.km !== '' && v.km != null && !val('mfKm')) $('mfKm').value = v.km;
  mfKmHint();
}
function mfKmHint() {
  const v = veic(val('mfVeic')),
    h = $('mfKmHint');
  if (!h) return;
  const u = v && mfDoVeic(v.id)[0];
  h.innerHTML = v
    ? `Km atual cadastrado: <b>${v.km !== '' && v.km != null ? kmFmt(v.km) : '—'}</b>${u ? ` · última manutenção em ${fdate(u.data)}${u.km ? ' com ' + kmFmt(u.km) : ''}` : ''}`
    : '';
}
function mfProxSoma(k) {
  const b = nv(val('mfKm'));
  if (!b) {
    toast('Informe primeiro o km no momento da manutenção');
    return;
  }
  $('mfProxKm').value = b + k;
}
function saveManutF(id) {
  if (!formEmpOk() || !frGuard('frota')) return;
  const v = veic(val('mfVeic'));
  if (!v) {
    toast('Selecione o veículo');
    return;
  }
  const d = {
    veiculoId: v.id,
    data: val('mfData'),
    km: val('mfKm') === '' ? '' : nv(val('mfKm')),
    tipo: val('mfTipo'),
    categorias: mfCat().filter(c => st.mfTmp.cats.has(c)),
    descricao: val('mfDesc'),
    oficina: val('mfOfic'),
    nf: val('mfNf'),
    pecas: st.mfTmp.pecas
      .filter(p => String(p.nome || '').trim())
      .map(p => ({ nome: String(p.nome).trim(), qtd: nv(p.qtd) || 1, valor: nv(p.valor) })),
    maoObra: nv(val('mfMao')),
    outros: nv(val('mfOutros')),
    pago: val('mfPago') === '1',
    formaPag: val('mfForma'),
    proxKm: val('mfProxKm') === '' ? '' : nv(val('mfProxKm')),
    proxData: val('mfProxData'),
    obs: val('mfObs')
  };
  if (!d.data) {
    toast('Informe a data');
    return;
  }
  if (d.data > today()) {
    toast('A data não pode ser futura');
    return;
  }
  if (d.km === '' && ['cavalo', 'truck'].includes(v.tipo)) {
    toast('Informe o km do veículo no momento da manutenção');
    $('mfKm').focus();
    return;
  }
  if (!d.categorias.length && !d.descricao) {
    toast('Marque o que foi feito ou descreva o serviço');
    return;
  }
  if (d.proxKm !== '' && d.km !== '' && d.proxKm <= d.km) {
    toast('O km da próxima manutenção deve ser maior que o km atual');
    return;
  }
  let m;
  if (id) {
    m = manutFrota().find(x => x.id === id);
    if (!m) return;
    Object.assign(m, d, { alterado: Date.now() });
  } else {
    const n = nv(db.config.seqManutF) || 1;
    db.config.seqManutF = n + 1;
    m = Object.assign({ id: uid(), numero: n, criado: Date.now(), criadoPor: st.user.nome || '' }, d);
    manutFrota().push(m);
  }
  if (d.km !== '' && nv(d.km) > nv(v.km)) v.km = nv(d.km);
  save();
  render();
  verManutF(m.id);
  toast('Manutenção salva');
}
function verManutF(id) {
  const m = manutFrota().find(x => x.id === id);
  if (!m) return closeSheet();
  const v = veic(m.veiculoId),
    [, tl, tc] = mfTipo(m.tipo);
  const ant = v
    ? mfDoVeic(v.id).filter(
        x =>
          x.id !== m.id &&
          nv(x.km) < nv(m.km) &&
          x.km !== '' &&
          (x.categorias || []).some(c => (m.categorias || []).includes(c))
      )[0]
    : null;
  openSheet(
    `🔧 Manutenção nº ${m.numero}`,
    `<div class="card">
   <div class="kv"><span>Veículo</span><span>${v ? `<button class="mutlink" onclick="verVeic('${v.id}')">${esc(v.placa)}</button> · ${esc(tipoVeicNome(v.tipo))}` : '—'}</span></div>
   <div class="kv"><span>Data</span><span>${fdate(m.data)}</span></div>
   <div class="kv"><span>Km no momento</span><span><b>${m.km !== '' && m.km != null ? kmFmt(m.km) : '—'}</b></span></div>
   ${ant ? `<div class="kv"><span>Desde a anterior (mesmo serviço)</span><span>${kmFmt(nv(m.km) - nv(ant.km))} · ${diffDays(ant.data, m.data)} dia(s)</span></div>` : ''}
   <div class="kv"><span>Tipo</span><span class="tag ${tc}">${tl}</span></div>
   ${(m.categorias || []).length ? `<div class="kv"><span>Serviços</span><span>${esc(m.categorias.join(', '))}</span></div>` : ''}
   ${m.descricao ? `<div class="kv"><span>Descrição</span><span>${esc(m.descricao)}</span></div>` : ''}
   ${m.oficina ? `<div class="kv"><span>Oficina</span><span>${esc(m.oficina)}</span></div>` : ''}${m.nf ? `<div class="kv"><span>NF / OS</span><span>${esc(m.nf)}</span></div>` : ''}</div>
  <h2>Peças e gastos</h2><div class="card">${(m.pecas || []).map(p => `<div class="kv"><span>${esc(p.nome)}${nv(p.qtd) !== 1 ? ` <span class="hint" style="margin:0">(${nv(p.qtd).toLocaleString('pt-BR')} × ${money(p.valor)})</span>` : ''}</span><span>${money(nv(p.qtd || 1) * nv(p.valor))}</span></div>`).join('') || '<div class="hint" style="margin:0 0 6px">Nenhuma peça informada.</div>'}
   <div class="kv"><span>Mão de obra</span><span>${money(m.maoObra)}</span></div>${m.outros ? `<div class="kv"><span>Outros gastos</span><span>${money(m.outros)}</span></div>` : ''}
   <div class="kv"><span><b>Total</b></span><span><b>${money(mfTotal(m))}</b></span></div>
   <div class="kv"><span>Pagamento</span><span>${m.pago === false ? '<span class="tag bad">A pagar</span>' : '<span class="tag ok">Pago</span>'}${m.formaPag ? ' · ' + esc(frFormaNome(m.formaPag)) : ''}</span></div></div>
  ${m.proxKm || m.proxData ? `<div class="card"><div class="kv"><span>Próxima manutenção</span><span><b>${[m.proxKm ? kmFmt(m.proxKm) : '', m.proxData ? fdate(m.proxData) : ''].filter(Boolean).join(' ou ')}</b></span></div></div>` : ''}
  ${m.obs ? `<div class="card"><div class="kv"><span>Obs.</span><span>${esc(m.obs)}</span></div></div>` : ''}
  <div class="btns" style="flex-wrap:wrap">${podeFr() && m.pago === false ? `<button class="btn full" onclick="mfPagar('${id}')">💰 Marcar como pago</button>` : ''}${podeFr() ? `<button class="btn" onclick="formManutF('${id}')">${ic('edit')}Editar</button>` : ''}<button class="btn sec" onclick="pdfManutF('${id}')">📄 PDF</button>${podeFr() && v ? `<button class="btn sec" onclick="formManutF(null,'${v.id}')">${ic('plus')}Nova deste veículo</button>` : ''}${pode('excluir') ? `<button class="btn sec" style="color:var(--bad)" onclick="delManutF('${id}')">${ic('trash')}Excluir</button>` : ''}</div>`
  );
}
function mfPagar(id) {
  const m = manutFrota().find(x => x.id === id);
  if (!m) return;
  m.pago = true;
  m.pagoEm = today();
  save();
  render();
  verManutF(id);
  toast('Manutenção marcada como paga');
}
function delManutF(id) {
  askConfirm(
    'Excluir definitivamente esta manutenção?',
    () => {
      db.manutfrota = manutFrota().filter(x => x.id !== id);
      save();
      closeSheet();
      render();
    },
    'Excluir'
  );
}
/* bloco dentro do cadastro do veículo */
function mfBlocoVeic(v) {
  const l = mfDoVeic(v.id),
    ano = today().slice(0, 4),
    tot = l.reduce((a, m) => a + mfTotal(m), 0),
    noAno = l.filter(m => (m.data || '').startsWith(ano)).reduce((a, m) => a + mfTotal(m), 0),
    px = mfProximas(v.id);
  const kmFr = fretes()
    .filter(x => x.status !== 'cancelado' && (x.cavaloId === v.id || x.carretaId === v.id))
    .reduce((a, x) => a + frKm(x), 0);
  const kms = l.map(m => nv(m.km)).filter(Boolean),
    kmSpan = kms.length > 1 ? Math.max(...kms) - Math.min(...kms) : 0,
    base = Math.max(kmFr, kmSpan);
  return `<h2>Manutenções</h2><div class="kpis">${kpi('Gasto total', money(tot), tot ? 'neg' : '')}${kpi('Gasto em ' + ano, money(noAno))}${kpi('Manutenções', l.length)}${kpi('Custo por km', base ? money(tot / base) : '—')}</div>
  ${px.map(mfProxHtml).join('')}
  ${l.slice(0, 8).map(itemManutF).join('') || '<div class="hint">Nenhuma manutenção registrada para este veículo.</div>'}
  <div class="btns" style="flex-wrap:wrap">${podeFr() ? `<button class="btn" onclick="formManutF(null,'${v.id}')">🔧 Registrar manutenção</button>` : ''}${l.length ? `<button class="btn sec" onclick="pdfHistManut('${v.id}')">📄 Histórico em PDF</button>` : ''}${l.length > 8 ? `<button class="btn sec" onclick="closeSheet();st.f.frota='manut';st.f.mf='todas';st.q.mf='${esc(v.placa)}';go('frota')">Ver todas (${l.length})</button>` : ''}</div>`;
}
/* ---- PDFs ---- */
function pdfManutF(id) {
  const m = manutFrota().find(x => x.id === id);
  if (!m) return;
  const v = veic(m.veiculoId) || { placa: '—' };
  try {
    const doc = criarPDF(),
      M = doc.M,
      larg = doc.W - 2 * M;
    pdfCabMens(doc, 'MANUTENÇÃO', 'Nº ' + m.numero + ' · ' + fdate(m.data));
    const kv = (k, x) => {
      doc.texto(M, doc.y - 9, k + ':', 9.5, { cor: '#61727c' });
      doc.texto(M + 120, doc.y - 9, x || '—', 9.5, { max: larg - 120 });
      doc.y -= 14;
    };
    pdfSecao(doc, 'Dados');
    kv(
      'Veículo',
      [v.placa, tipoVeicNome(v.tipo), [v.marca, v.modelo].filter(Boolean).join(' ')].filter(Boolean).join(' · ')
    );
    kv('Km no momento', m.km !== '' && m.km != null ? kmFmt(m.km) : '');
    kv('Tipo', mfTipo(m.tipo)[1]);
    kv('Serviços', (m.categorias || []).join(', '));
    kv('Oficina', m.oficina);
    if (m.nf) kv('NF / OS', m.nf);
    if (m.descricao) {
      pdfSecao(doc, 'Descrição');
      pdfQuebrar(m.descricao, 9.5, larg).forEach(l => {
        doc.texto(M, doc.y - 9, l, 9.5);
        doc.y -= 13;
      });
    }
    pdfSecao(doc, 'Peças e gastos');
    pdfTabela(
      doc,
      [
        { t: 'Descrição', w: larg - 50 - 90 - 100 },
        { t: 'Qtd', w: 50, align: 'right' },
        { t: 'Valor un.', w: 90, align: 'right' },
        { t: 'Total', w: 100, align: 'right' }
      ],
      (m.pecas || [])
        .map(p => ({
          c: [p.nome, nv(p.qtd).toLocaleString('pt-BR'), money(p.valor), money(nv(p.qtd || 1) * nv(p.valor))]
        }))
        .concat([{ c: ['Mão de obra', '', '', money(m.maoObra)] }])
        .concat(m.outros ? [{ c: ['Outros gastos', '', '', money(m.outros)] }] : [])
        .concat([{ c: ['TOTAL', '', '', money(mfTotal(m))], destaque: true }])
    );
    if (m.proxKm || m.proxData)
      kv(
        'Próxima manutenção',
        [m.proxKm ? kmFmt(m.proxKm) : '', m.proxData ? fdate(m.proxData) : ''].filter(Boolean).join(' ou ')
      );
    if (m.obs) kv('Obs.', m.obs);
    entregarArquivo(
      `Manutencao-${m.numero}-${String(v.placa).replace(/\W/g, '')}.pdf`,
      'application/pdf',
      doc.finalizar('Manutenção ' + m.numero)
    );
  } catch (e) {
    console.error(e);
    toast('Erro ao gerar o PDF');
  }
}
function pdfHistManut(vid) {
  const v = veic(vid);
  if (!v) return;
  const l = mfDoVeic(vid).slice().reverse();
  try {
    const doc = criarPDF(),
      larg = doc.W - 2 * doc.M;
    pdfCabMens(doc, 'HISTÓRICO DE MANUTENÇÃO', v.placa);
    pdfSecao(
      doc,
      [v.placa, tipoVeicNome(v.tipo), [v.marca, v.modelo].filter(Boolean).join(' ')].filter(Boolean).join(' · '),
      `${l.length} manutenção(ões) · total ${money(l.reduce((a, m) => a + mfTotal(m), 0))}${v.km ? ' · km atual ' + kmFmt(v.km) : ''}`
    );
    pdfTabela(
      doc,
      [
        { t: 'Data', w: 56 },
        { t: 'Km', w: 70, align: 'right' },
        { t: 'Serviço', w: larg - 56 - 70 - 130 - 80 },
        { t: 'Oficina', w: 130 },
        { t: 'Total', w: 80, align: 'right' }
      ],
      l
        .map(m => ({
          c: [
            fdate(m.data),
            m.km !== '' && m.km != null ? nv(m.km).toLocaleString('pt-BR') : '—',
            (m.categorias || []).join(', ') || m.descricao || '—',
            m.oficina || '—',
            money(mfTotal(m))
          ]
        }))
        .concat([{ c: ['', '', 'TOTAL', '', money(l.reduce((a, m) => a + mfTotal(m), 0))], destaque: true }])
    );
    const pc = {};
    l.forEach(m =>
      (m.pecas || []).forEach(p => {
        const k = p.nome;
        if (!pc[k]) pc[k] = { q: 0, v: 0, ult: '' };
        pc[k].q += nv(p.qtd || 1);
        pc[k].v += nv(p.qtd || 1) * nv(p.valor);
        pc[k].ult = fdate(m.data) + (m.km ? ' · ' + kmFmt(m.km) : '');
      })
    );
    const e = Object.entries(pc).sort((a, b) => b[1].v - a[1].v);
    if (e.length) {
      pdfSecao(doc, 'Peças trocadas');
      pdfTabela(
        doc,
        [
          { t: 'Peça', w: larg - 60 - 150 - 90 },
          { t: 'Qtd', w: 60, align: 'right' },
          { t: 'Última troca', w: 150 },
          { t: 'Gasto', w: 90, align: 'right' }
        ],
        e.map(([k, a]) => ({ c: [k, a.q.toLocaleString('pt-BR'), a.ult, money(a.v)] }))
      );
    }
    entregarArquivo(
      `Historico-manutencao-${String(v.placa).replace(/\W/g, '')}.pdf`,
      'application/pdf',
      doc.finalizar('Histórico ' + v.placa)
    );
  } catch (e) {
    console.error(e);
    toast('Erro ao gerar o PDF');
  }
}

/* ================= DADOS DE EXEMPLO – GRÃOS ================= */
function amostraGraos(t) {
  const mkC = (nome, tel, doc) => {
    const c = {
      id: uid(),
      nome,
      telefone: tel,
      documento: doc || '',
      endereco: '',
      bairro: '',
      email: '',
      obs: '',
      criado: Date.now(),
      equipamentos: []
    };
    db.clientes.push(c);
    return c;
  };
  const c1 = mkC('Cerealista Planalto Grãos', '(66) 99111-2233'),
    c2 = mkC('Fazenda Santa Rita – João Peretti', '(66) 99222-3344'),
    c3 = mkC('Cooperativa Agro Norte', '(66) 99333-4455');
  const mkV = (tipo, placa, marca, modelo, comps, km, docs) => {
    const v = {
      id: uid(),
      criado: Date.now(),
      tipo,
      placa,
      marca,
      modelo,
      ano: '2022',
      compartimentos: comps,
      capacidade: comps.reduce((a, x) => a + x, 0),
      km,
      docs,
      ativo: true
    };
    db.frota.push(v);
    return v;
  };
  const cv1 = mkV('cavalo', 'RAB-1G23', 'Scania', 'R 540 6x4', [], 198000, {
    crlv: addMonths(t, 5),
    antt: addMonths(t, 14),
    tacografo: addDays(t, 12),
    seguro: addMonths(t, 7)
  });
  const cv2 = mkV('cavalo', 'QTM-4H56', 'Volvo', 'FH 540 6x4', [], 276000, {
    crlv: addMonths(t, 2),
    antt: addMonths(t, 9),
    tacografo: addMonths(t, 8),
    seguro: addDays(t, -3)
  });
  const cr1 = mkV('bitrem', 'RAC-7J89', 'Randon', 'Bitrem graneleiro 9 eixos', [18500, 19500], '', {
    crlv: addMonths(t, 5),
    aet: addDays(t, 20)
  });
  const cr2 = mkV('bitrem', 'QTN-2K10', 'Librelato', 'Rodotrem graneleiro', [24000, 25000], '', {
    crlv: addMonths(t, 2),
    aet: addMonths(t, 6)
  });
  const mkM = (nome, tel, cnhVal, asoVal) => {
    const m = {
      id: uid(),
      criado: Date.now(),
      nome,
      telefone: tel,
      cpf: '',
      cnh: '0' + Math.floor(1e9 + Math.random() * 9e9),
      cnhCat: 'E',
      cnhVal,
      asoVal,
      comissao: 12,
      ativo: true
    };
    db.motoristas.push(m);
    return m;
  };
  const m1 = mkM('Adilson Ferreira Costa', '(66) 99444-5566', addMonths(t, 30), addMonths(t, 4)),
    m2 = mkM('Marcos Vinícius Rocha', '(66) 99555-6677', addMonths(t, 12), addDays(t, 25));
  let n = 1;
  const fr = (dias, cl, orig, dest, cav, car, mot, prod, pesos, st2, ent, km, cob, unit, custos, rec, umid) => {
    const d = addDays(t, dias),
      f = {
        id: uid(),
        numero: n++,
        criado: Date.now(),
        clienteId: cl.id,
        dataCarga: d,
        dataEntrega: st2 === 'entregue' ? addDays(d, 2) : '',
        status: st2,
        origem: orig,
        destino: dest,
        cavaloId: cav.id,
        carretaId: car.id,
        motoristaId: mot.id,
        itens: pesos.map((x, i) => ({ comp: String(i + 1), produto: prod, litros: x })),
        litrosEntregues: ent,
        tolerancia: 0.25,
        precoFalta: 120,
        cobranca: cob,
        valorUnit: unit,
        basePeso: 'origem',
        kmIni: '',
        kmFim: '',
        distancia: km,
        comissao: 12,
        custos: custos.map(([tipo, valor]) => ({ tipo, valor })),
        nf: String(78000 + n),
        cte: String(3400 + n),
        ticketOrig: String(5520 + n),
        ticketDest: ent ? String(91200 + n) : '',
        contrato: 'CT-2026/' + (100 + n),
        safra: '2026/27',
        umidade: umid || '',
        impureza: umid ? 1 : '',
        recebido: !!rec,
        recebidoEm: rec ? addDays(d, 15) : '',
        formaPag: rec ? 'transferencia' : '',
        vencRec: addDays(d, 20)
      };
    db.fretes.push(f);
  };
  const S = 'Soja',
    M = 'Milho';
  fr(
    -38,
    c1,
    'Fazenda Santa Rita – Sorriso/MT',
    'Terminal Miritituba – Itaituba/PA',
    cv1,
    cr1,
    m1,
    S,
    [18420, 19380],
    'entregue',
    37650,
    1080,
    'ton',
    245,
    [
      ['Diesel (abastecimento)', 6800],
      ['Pedágio', 890],
      ['Diária / alimentação', 450],
      ['Taxa de balança / pesagem', 60]
    ],
    true,
    13.5
  );
  fr(
    -30,
    c3,
    'Armazém Agro Norte – Lucas do Rio Verde/MT',
    'Porto de Santos – Santos/SP',
    cv2,
    cr2,
    m2,
    S,
    [23950, 24980],
    'entregue',
    48700,
    2100,
    'ton',
    310,
    [
      ['Diesel (abastecimento)', 12900],
      ['Pedágio', 2350],
      ['Diária / alimentação', 700],
      ['Fila / estadia no armazém ou porto', 400]
    ],
    true,
    14
  );
  fr(
    -14,
    c2,
    'Fazenda Santa Rita – Sorriso/MT',
    'Armazém Agro Norte – Lucas do Rio Verde/MT',
    cv1,
    cr1,
    m1,
    M,
    [18500, 19450],
    'entregue',
    37810,
    95,
    'saca',
    2.6,
    [['Diesel (abastecimento)', 650]],
    true,
    14.5
  );
  fr(
    -6,
    c1,
    'Fazenda Boa Esperança – Sinop/MT',
    'Terminal Miritituba – Itaituba/PA',
    cv2,
    cr2,
    m2,
    M,
    [24000, 25010],
    'entregue',
    48850,
    1010,
    'ton',
    235,
    [
      ['Diesel (abastecimento)', 8200],
      ['Pedágio', 980],
      ['Chapa / descarga', 300]
    ],
    false,
    14
  );
  fr(
    -2,
    c3,
    'Fazenda Santa Rita – Sorriso/MT',
    'Armazém Agro Norte – Lucas do Rio Verde/MT',
    cv1,
    cr1,
    m1,
    S,
    [18390, 19420],
    'entregue',
    37700,
    95,
    'saca',
    2.6,
    [['Diesel (abastecimento)', 640]],
    false,
    13
  );
  fr(
    0,
    c1,
    'Fazenda Boa Esperança – Sinop/MT',
    'Terminal Miritituba – Itaituba/PA',
    cv2,
    cr2,
    m2,
    S,
    [23900, 24950],
    'transito',
    '',
    1010,
    'ton',
    245,
    [],
    false
  );
  fr(
    1,
    c2,
    'Fazenda Santa Rita – Sorriso/MT',
    'Armazém Agro Norte – Lucas do Rio Verde/MT',
    cv1,
    cr1,
    m1,
    M,
    [18500, 19500],
    'programado',
    '',
    95,
    'saca',
    2.6,
    [],
    false
  );
  let mn = 1;
  const mf = (dias, v, km, tipo, cats, desc, ofic, pecas, mao, proxKm, proxData) =>
    db.manutfrota.push({
      id: uid(),
      numero: mn++,
      criado: Date.now(),
      veiculoId: v.id,
      data: addDays(t, dias),
      km,
      tipo,
      categorias: cats,
      descricao: desc,
      oficina: ofic,
      nf: '',
      pecas: pecas.map(([nome, qtd, valor]) => ({ nome, qtd, valor })),
      maoObra: mao,
      outros: 0,
      pago: true,
      formaPag: 'pix',
      proxKm,
      proxData,
      obs: ''
    });
  mf(
    -90,
    cv1,
    178000,
    'preventiva',
    ['Troca de óleo do motor', 'Filtros (óleo, ar, combustível)'],
    'Troca de óleo e filtros',
    'Diesel Center Sorriso',
    [
      ['Óleo de motor 15W40 (litro)', 40, 32],
      ['Filtro de óleo', 2, 95],
      ['Filtro de combustível', 1, 120],
      ['Filtro separador de água', 1, 140]
    ],
    350,
    198000,
    ''
  );
  mf(
    -45,
    cr1,
    '',
    'corretiva',
    ['Lona / enlonamento', 'Assoalho, tampas e fueiros'],
    'Lona nova e troca de 2 fueiros',
    'Lonas Mato Grosso',
    [
      ['Lona de cobertura', 2, 1650],
      ['Fueiro', 2, 180]
    ],
    400,
    '',
    addMonths(t, 8)
  );
  mf(
    -20,
    cv2,
    268000,
    'corretiva',
    ['Freios'],
    'Troca de lonas do 2º eixo',
    'Freios Nortão',
    [
      ['Lona de freio', 8, 85],
      ['Catraca de freio', 1, 320]
    ],
    600,
    '',
    addMonths(t, 4)
  );
  mf(
    -5,
    cv1,
    196500,
    'preventiva',
    ['Pneus'],
    '2 pneus novos no eixo de tração',
    'Pneus BR-163',
    [['Pneu 295/80 R22.5', 2, 2450]],
    120,
    '',
    ''
  );
  db.config.seqManutF = mn;
  db.config.seqFrete = n;
  db.config.transp = { tolerancia: 0.25, precoFalta: 120, comissao: 12, cobranca: 'ton', valorUnit: 245 };
  save();
  closeSheet();
  go('inicio');
  toast('Dados de exemplo (transporte de grãos) carregados');
}
