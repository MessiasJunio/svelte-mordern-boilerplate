/* ================= RELATÓRIOS / DASHBOARD ================= */
const C1 = '#2a78d6',
  C2 = '#eb6834',
  C_OK = '#0ca30c',
  C_WARN = '#fab219';
const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const MESES_L = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro'
];
const CAT_DESP_OF = [
  'Peças e materiais',
  'Óleos e lubrificantes',
  'Pneus',
  'Peças de motor (pistões, bronzinas, juntas)',
  'Usinagem / retífica (terceiros)',
  'Serviços de terceiros (torno, solda…)',
  'Ferramentas e equipamentos',
  'Combustível / transporte',
  'Salários / comissões',
  'Aluguel',
  'Impostos e taxas',
  'Alimentação',
  'Outros'
];
const catDesp = () => (ehOficina() ? CAT_DESP_OF : ehBarbearia() ? CAT_DESP_BARB : CAT_DESP);
const CAT_DESP = [
  'Peças e materiais',
  'Gás refrigerante',
  'Combustível / transporte',
  'Ferramentas e equipamentos',
  'Salários / comissões',
  'Aluguel',
  'Impostos e taxas',
  'Alimentação',
  'Outros'
];
const PER_TIPOS = [
  ['dia', 'Diário'],
  ['semana', 'Semanal'],
  ['mes', 'Mensal'],
  ['tri', 'Trimestral'],
  ['sem', 'Semestral'],
  ['ano', 'Anual']
];
st.rel = { tipo: 'mes', ref: today() };
function lastDay(y, m) {
  return new Date(y, m + 1, 0).getDate();
}
function ymd(y, m, d) {
  return y + '-' + String(m + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
}
function periodo(tipo, ref) {
  const d = parse(ref),
    y = d.getFullYear(),
    m = d.getMonth();
  if (tipo === 'dia')
    return {
      ini: ref,
      fim: ref,
      label: dayLabel(ref) + (['Hoje', 'Amanhã', 'Ontem'].includes(dayLabel(ref)) ? ' · ' + fdate(ref) : '')
    };
  if (tipo === 'semana') {
    const ini = addDays(ref, -((d.getDay() + 6) % 7)),
      fim = addDays(ini, 6);
    return { ini, fim, label: fdateShort(ini) + ' a ' + fdate(fim) };
  }
  if (tipo === 'mes') return { ini: ymd(y, m, 1), fim: ymd(y, m, lastDay(y, m)), label: MESES_L[m] + ' ' + y };
  if (tipo === 'tri') {
    const q = Math.floor(m / 3);
    return { ini: ymd(y, q * 3, 1), fim: ymd(y, q * 3 + 2, lastDay(y, q * 3 + 2)), label: q + 1 + 'º trimestre ' + y };
  }
  if (tipo === 'sem') {
    const h = m < 6 ? 0 : 1;
    return { ini: ymd(y, h * 6, 1), fim: ymd(y, h * 6 + 5, lastDay(y, h * 6 + 5)), label: h + 1 + 'º semestre ' + y };
  }
  return { ini: ymd(y, 0, 1), fim: ymd(y, 11, 31), label: 'Ano ' + y };
}
function moverPeriodo(n) {
  const t = st.rel.tipo,
    r = st.rel.ref;
  const first = r.slice(0, 8) + '01';
  st.rel.ref =
    t === 'dia'
      ? addDays(r, n)
      : t === 'semana'
        ? addDays(r, 7 * n)
        : addMonths(first, n * { mes: 1, tri: 3, sem: 6, ano: 12 }[t]);
  render();
}
function buckets(tipo, P) {
  if (tipo === 'semana')
    return Array.from({ length: 7 }, (_, i) => {
      const d = addDays(P.ini, i);
      return {
        ini: d,
        fim: d,
        label: ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'][i],
        full: WD[parse(d).getDay()] + ' ' + fdate(d)
      };
    });
  if (tipo === 'mes') {
    const out = [];
    let d = P.ini,
      k = 1;
    while (d <= P.fim) {
      const f = addDays(d, 6) > P.fim ? P.fim : addDays(d, 6);
      out.push({ ini: d, fim: f, label: 'Sem ' + k, full: fdateShort(d) + ' a ' + fdateShort(f) });
      d = addDays(f, 1);
      k++;
    }
    return out;
  }
  if (tipo === 'dia') return [{ ini: P.ini, fim: P.fim, label: fdateShort(P.ini), full: fdate(P.ini) }];
  const out = [];
  let d = P.ini;
  while (d <= P.fim) {
    const dt = parse(d),
      y = dt.getFullYear(),
      m = dt.getMonth();
    out.push({ ini: d, fim: ymd(y, m, lastDay(y, m)), label: MESES[m], full: MESES_L[m] + ' ' + y });
    d = addMonths(d, 1);
  }
  return out;
}
const inR = (d, P) => !!d && d >= P.ini && d <= P.fim;
const soma = (arr, f = x => x.valor) => arr.reduce((a, x) => a + (Number(f(x)) || 0), 0);
function caixa(P) {
  const servs = servsFeitos().filter(s => inR(s.data, P));
  const receb = servsFeitos()
    .filter(s => s.pago && !ehPromSv(s) && inR(s.pagoEm || s.data, P))
    .concat(recebPromServ(P));
  const desp = (db.despesas || []).filter(x => inR(x.data, P));
  const entradas = soma(receb),
    saidas = soma(desp);
  return {
    servs,
    receb,
    desp,
    entradas,
    saidas,
    saldo: entradas - saidas,
    faturado: soma(servs),
    pagos: servs.filter(s => s.pago),
    pend: servs.filter(s => !s.pago),
    vPagos: soma(servs.filter(s => s.pago)),
    vPend: soma(
      servs.filter(s => !s.pago),
      svAberto
    )
  };
}
function agStats(P) {
  const t = today(),
    ags = db.agendamentos.filter(a => inR(a.data, P));
  const ativos = ags.filter(a => a.status !== 'cancelado');
  const r = {
    agendadas: ativos.length,
    concluidos: ags.filter(a => a.status === 'concluido').length,
    atrasados: ags.filter(a => atrasoAgenda(a)).length,
    futuros: ags.filter(a => a.status === 'agendado' && !atrasoAgenda(a)).length,
    cancelados: ags.filter(a => a.status === 'cancelado').length,
    realizadas: servsFeitos().filter(s => inR(s.data, P)).length
  };
  const base = r.agendadas - r.futuros;
  r.taxa = base > 0 ? Math.round((r.concluidos / base) * 100) : null;
  const prev = servsFeitos().filter(s => inR(s.proxima, P));
  r.previstas = prev.length;
  r.prevFeitas = prev.filter(s =>
    servsFeitos().some(
      o =>
        o.id !== s.id &&
        o.clienteId === s.clienteId &&
        (orcEquipIds(s).length ? orcEquipIds(s).some(i => orcEquipIds(o).includes(i)) : !orcEquipIds(o).length) &&
        o.data > s.data
    )
  ).length;
  r.prevAtrasadas = prev.filter(s => s.proxima < t).length - 0;
  r.prevAbertas = r.previstas - r.prevFeitas;
  return r;
}
function moneyK(v) {
  const a = Math.abs(v);
  return a >= 1e6
    ? 'R$ ' + (v / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mi'
    : a >= 1e3
      ? 'R$ ' + (v / 1e3).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mil'
      : 'R$ ' + Math.round(v);
}
function niceMax(v) {
  if (v <= 0) return 1;
  const e = Math.pow(10, Math.floor(Math.log10(v))),
    f = v / e;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * e;
}
window._charts = {};
function barChart(id, labels, full, series, fmt) {
  window._charts[id] = { full, series, fmt };
  const W = 340,
    H = 180,
    pl = 48,
    pr = 4,
    pt = 8,
    pb = 22,
    n = labels.length,
    ns = series.length;
  const _m = Math.max(0, ...series.flatMap(x => x.vals)),
    max = fmt === money ? niceMax(_m) : Math.max(4, Math.ceil(_m / 4) * 4),
    ih = H - pt - pb,
    gw = (W - pl - pr) / n;
  const bw = Math.max(3, Math.min(16, (gw * 0.72 - (ns - 1) * 2) / ns));
  let g = '';
  for (let k = 0; k <= 4; k++) {
    const v = (max * k) / 4,
      y = pt + ih - (ih * k) / 4;
    g += `<line x1="${pl}" x2="${W - pr}" y1="${y}" y2="${y}" stroke="${k ? '#e8edf0' : '#c9d3d9'}" stroke-width="1"/><text x="${pl - 6}" y="${y + 4}" text-anchor="end" font-size="10" fill="#61727c">${fmt === money ? moneyK(v) : Math.round(v * 10) / 10}</text>`;
  }
  const step = n > 8 ? Math.ceil(n / 6) : 1;
  labels.forEach((l, i) => {
    const cx = pl + gw * i + gw / 2;
    if (i % step === 0)
      g += `<text x="${cx}" y="${H - 6}" text-anchor="middle" font-size="10.5" fill="#61727c">${esc(l)}</text>`;
    const tot = ns * bw + (ns - 1) * 2;
    series.forEach((se, k) => {
      const v = se.vals[i] || 0;
      const h = v > 0 ? Math.max(2, (v / max) * ih) : 0;
      if (!h) return;
      const x = cx - tot / 2 + k * (bw + 2),
        y = pt + ih - h,
        r = Math.min(4, bw / 2, h);
      g += `<path d="M${x},${pt + ih}V${y + r}Q${x},${y} ${x + r},${y}H${x + bw - r}Q${x + bw},${y} ${x + bw},${y + r}V${pt + ih}Z" fill="${se.cor}"/>`;
    });
    g += `<rect x="${pl + gw * i}" y="0" width="${gw}" height="${H}" fill="transparent" style="cursor:pointer" onpointerenter="ctip('${id}',${i},this)" onclick="ctip('${id}',${i},this)" onpointerleave="ctipHide('${id}')"/>`;
  });
  return `<div class="legend">${series.map(x => `<span><i style="background:${x.cor}"></i>${x.nome}</span>`).join('')}</div>
  <div class="chartbox" id="${id}"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(series.map(x => x.nome).join(' e '))} por período">${g}</svg><div class="ctip"></div></div>
  <details class="tv"><summary>Ver em tabela</summary><table class="ttab"><tr><th>Período</th>${series.map(x => `<th>${x.nome}</th>`).join('')}</tr>${full.map((l, i) => `<tr><td>${esc(l)}</td>${series.map(x => `<td>${fmt(x.vals[i] || 0)}</td>`).join('')}</tr>`).join('')}</table></details>`;
}
function ctip(id, i, el) {
  const c = window._charts[id];
  const box = $(id);
  if (!c || !box) return;
  const t = box.querySelector('.ctip');
  t.innerHTML =
    `<b>${esc(c.full[i])}</b><br>` +
    c.series.map(x => `<i style="background:${x.cor}"></i>${x.nome}: <b>${c.fmt(x.vals[i] || 0)}</b>`).join('<br>');
  const r = el.getBoundingClientRect(),
    b = box.getBoundingClientRect();
  let cx = r.left - b.left + r.width / 2;
  t.style.display = 'block';
  const w = t.offsetWidth;
  cx = Math.max(w / 2, Math.min(b.width - w / 2, cx));
  t.style.left = cx + 'px';
  t.style.top = '2px';
}
function ctipHide(id) {
  const b = $(id);
  if (b) b.querySelector('.ctip').style.display = 'none';
}
function kpi(l, v, cls = '', wide = false) {
  return `<div class="kpi ${wide ? 'wide' : ''}"><div class="v ${cls}">${v}</div><div class="l">${l}</div></div>`;
}

function vRelatorios() {
  if (ehAcademia()) return vRelAcad();
  if (ehTransporte()) return vRelTransp();
  const T = st.rel.tipo,
    P = periodo(T, st.rel.ref),
    B = buckets(T, P),
    fin = pode('financeiro');
  let h = `<div class="chips">${PER_TIPOS.map(([k, l]) => `<button class="chip ${T === k ? 'on' : ''}" onclick="st.rel.tipo='${k}';render()">${l}</button>`).join('')}</div>`;
  h += `<div class="perbar"><button onclick="moverPeriodo(-1)" aria-label="Período anterior">‹</button><div class="lbl">${esc(P.label)}</div><button onclick="moverPeriodo(1)" aria-label="Próximo período">›</button></div>`;
  h += `<div class="expbar"><span>Exportar:</span><button class="btn sec" onclick="exportarPDF()"><svg viewBox="0 0 24 24"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/></svg>PDF</button><button class="btn sec" onclick="exportarXLSX()"><svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/></svg>Excel</button></div>`;
  if (st.rel.ref !== today() && !inR(today(), P))
    h += `<div style="text-align:center;margin:-4px 0 10px"><button class="mutlink" onclick="st.rel.ref=today();render()">Voltar para o período atual</button></div>`;
  const A = agStats(P);
  if (fin) {
    const C = caixa(P);
    h += `<div class="kpis">${kpi('Entradas (recebido)', money(C.entradas), 'pos')}${kpi('Saídas (despesas)', money(C.saidas), C.saidas ? 'neg' : '')}
      ${kpi('Saldo do período', money(C.saldo), C.saldo < 0 ? 'neg' : 'pos', true)}
      ${kpi(rbT('Faturado em serviços', 'Faturado em atendimentos'), money(C.faturado))}${kpi('Pendente de pagamento', money(C.vPend), C.vPend ? 'neg' : '')}</div>`;
    // fluxo de caixa
    h += `<div class="sect"><h3>Fluxo de caixa</h3><div class="sub">Entradas = pagamentos recebidos · Saídas = despesas lançadas</div>`;
    if (T !== 'dia') {
      const bc = B.map(b => caixa(b));
      h += barChart(
        'chCaixa',
        B.map(b => b.label),
        B.map(b => b.full),
        [
          { nome: 'Entradas', cor: C1, vals: bc.map(x => x.entradas) },
          { nome: 'Saídas', cor: C2, vals: bc.map(x => x.saidas) }
        ],
        money
      );
    }
    const mov = [
      ...C.receb.map(s => ({
        d: s.pagoEm || s.data,
        t: (cli(s.clienteId)?.nome || 'Cliente') + ' · ' + s.tipo,
        v: Number(s.valor) || 0,
        id: s.id,
        k: 's'
      })),
      ...C.desp.map(x => ({
        d: x.data,
        t: x.descricao + (x.categoria ? ' · ' + x.categoria : ''),
        v: -(Number(x.valor) || 0),
        id: x.id,
        k: 'd'
      }))
    ].sort((a, b) => b.d.localeCompare(a.d));
    h +=
      `<div style="margin-top:12px;font-weight:600;font-size:13.5px">Movimentações (${mov.length})</div>` +
      (mov
        .slice(0, 40)
        .map(
          m =>
            `<div class="rowl" style="cursor:pointer" onclick="${m.k === 's' ? `verServico('${m.id}')` : `formDespesa('${m.id}')`}"><span>${fdateShort(m.d)} · ${esc(m.t)}</span><b class="${m.v < 0 ? 'neg' : 'pos'}">${m.v < 0 ? '−' : '+'} ${money(Math.abs(m.v))}</b></div>`
        )
        .join('') || '<div class="hint">Nenhuma movimentação neste período.</div>') +
      (mov.length > 40 ? `<div class="hint">Mostrando as 40 mais recentes.</div>` : '');
    h += `<button class="btn sec w" style="margin-top:10px" onclick="formDespesa()">${ic('plus')}Lançar despesa</button></div>`;
    // resumo por períodos
    h += `<div class="sect"><h3>Caixa por período</h3><div class="sub">Períodos atuais, contados até hoje</div><table class="ttab"><tr><th>Período</th><th>Entradas</th><th>Saídas</th><th>Saldo</th></tr>${PER_TIPOS.map(
      ([k, l]) => {
        const c = caixa(periodo(k, today()));
        return `<tr><td>${l}</td><td>${moneyK(c.entradas)}</td><td>${moneyK(c.saidas)}</td><td class="${c.saldo < 0 ? 'neg' : ''}">${moneyK(c.saldo)}</td></tr>`;
      }
    ).join('')}</table>
      <details class="tv"><summary>Valores exatos e pendências</summary><table class="ttab"><tr><th>Período</th><th>Faturado</th><th>Recebido</th><th>Pendente</th></tr>${PER_TIPOS.map(
        ([k, l]) => {
          const c = caixa(periodo(k, today()));
          return `<tr><td>${l}</td><td>${money(c.faturado)}</td><td>${money(c.entradas)}</td><td>${money(c.vPend)}</td></tr>`;
        }
      ).join('')}</table></details></div>`;
    // recebido por forma de pagamento
    {
      const porF = {};
      C.receb.forEach(x => {
        const k = x.formaPag || '_';
        porF[k] = porF[k] || { n: 0, v: 0 };
        porF[k].n++;
        porF[k].v += Number(x.valor) || 0;
      });
      const lin = [...FORMAS_VEN.map(([k, l]) => [l, porF[k]]), ['Não informada', porF['_']]].filter(x => x[1]);
      if (lin.length)
        h += `<div class="sect"><h3>Recebido por forma de pagamento</h3><div class="sub">Pagamentos recebidos no período</div>${lin.map(([l, o]) => `<div class="rowl"><span>${l} <span style="color:var(--mut)">(${o.n})</span></span><b>${money(o.v)}${C.entradas ? ` · ${Math.round((o.v / C.entradas) * 100)}%` : ''}</b></div>`).join('')}</div>`;
    }
    // pagos x pendentes
    const tot = C.vPagos + C.vPend;
    h += `<div class="sect"><h3>${rbT('Serviços', 'Atendimentos')} pagos x pendentes</h3><div class="sub">${rbT('Serviços realizados', 'Atendimentos realizados')} no período: ${C.servs.length}</div>
      ${tot ? `<div class="sbar" role="img" aria-label="Pagos ${money(C.vPagos)}, pendentes ${money(C.vPend)}"><div style="width:${(C.vPagos / tot) * 100}%;background:${C_OK}"></div><div style="width:${(C.vPend / tot) * 100}%;background:${C_WARN}"></div></div>` : ''}
      <div class="rowl"><span><i style="display:inline-block;width:10px;height:10px;border-radius:3px;background:${C_OK};margin-right:6px"></i>✓ Pagos (${C.pagos.length})</span><b>${money(C.vPagos)}${tot ? ` · ${Math.round((C.vPagos / tot) * 100)}%` : ''}</b></div>
      <div class="rowl"><span><i style="display:inline-block;width:10px;height:10px;border-radius:3px;background:${C_WARN};margin-right:6px"></i>⚠ Pendentes (${C.pend.length})</span><b>${money(C.vPend)}${tot ? ` · ${Math.round((C.vPend / tot) * 100)}%` : ''}</b></div>`;
    const promAb = servsFeitos().filter(x => ehPromSv(x) && !x.pago),
      pendAll = servsFeitos()
        .filter(x => !x.pago && !ehPromSv(x))
        .sort((a, b) => a.data.localeCompare(b.data));
    h += `<div style="margin-top:12px;font-weight:600;font-size:13.5px">Todas as pendências de pagamento (${pendAll.length}) · ${money(soma(pendAll))}</div>`;
    h +=
      pendAll
        .map(x => {
          const c = cli(x.clienteId),
            dd = diffDays(x.data, today());
          const msg = `Olá ${c ? c.nome.split(' ')[0] : ''}! Tudo bem? Passando para lembrar do pagamento de ${money(x.valor)} referente ${rbT('ao serviço', 'ao atendimento')} de ${x.tipo.toLowerCase()} realizado em ${fdate(x.data)}.${emp().nome ? ' – ' + emp().nome : ''} Qualquer dúvida estou à disposição.`;
          return `<div class="eq" style="margin-top:6px"><div class="b" style="cursor:pointer" onclick="verServico('${x.id}')"><b>${esc(c ? c.nome : '—')}</b><div class="hint" style="margin:0">${fdate(x.data)} · ${esc(x.tipo)} · <span class="${dd > 30 ? 'neg' : ''}">há ${dd} dia${dd === 1 ? '' : 's'}</span></div></div><div style="text-align:right"><b>${money(x.valor)}</b><div style="display:flex;gap:4px;justify-content:flex-end;margin-top:4px">${c && c.telefone ? `<a class="btn sec" style="padding:5px 8px;font-size:12px" target="_blank" rel="noopener" href="${waLink(c.telefone, msg)}">Cobrar</a>` : ''}<button class="btn ok" style="padding:5px 8px;font-size:12px" onclick="marcarPago('${x.id}',true)">Pago</button></div></div></div>`;
        })
        .join('') || '<div class="hint">Nenhuma pendência. 👍</div>';
    if (promAb.length)
      h += `<div class="rowl" style="cursor:pointer;margin-top:10px" onclick="go('receber')"><span>📝 Promissórias em aberto (${promAb.length} serviço${promAb.length > 1 ? 's' : ''}) · ver em Receber ›</span><b>${money(soma(promAb, svAberto))}</b></div>`;
    h += `</div>`;
  } else {
    h += `<div class="card" style="font-size:13.5px;color:var(--mut)">Os relatórios financeiros (caixa e pagamentos) aparecem apenas para quem tem a permissão de ver o financeiro.</div>`;
  }
  if (ehBarbearia()) {
    h += relBarbHtml(P, A, B, T, fin);
    h += `<button class="btn sec w" onclick="copyText(relTexto())">${ic('copy')}Copiar resumo do relatório</button><div class="hint" style="text-align:center">Para colar no WhatsApp ou e-mail.</div>`;
    return h;
  }
  // manutenções
  h += `<div class="sect"><h3>Manutenções agendadas x realizadas</h3><div class="sub">Agendadas = atendimentos na agenda (sem cancelados) · Realizadas = serviços registrados</div>
    <div class="kpis">${kpi('Agendadas', A.agendadas)}${kpi('Realizadas', A.realizadas)}${kpi('Agendamentos concluídos', A.concluidos)}${kpi('Taxa de realização', A.taxa === null ? '—' : A.taxa + '%')}</div>
    <div class="rowl"><span>Concluídos</span><b>${A.concluidos}</b></div>
    <div class="rowl"><span>Atrasados (horário passou, não concluídos)</span><b class="${A.atrasados ? 'neg' : ''}">${A.atrasados}</b></div>
    <div class="rowl"><span>A realizar (futuros)</span><b>${A.futuros}</b></div>
    <div class="rowl"><span>Cancelados</span><b>${A.cancelados}</b></div>`;
  if (T !== 'dia') {
    const ba = B.map(b => agStats(b));
    h +=
      `<div style="margin-top:12px"></div>` +
      barChart(
        'chManut',
        B.map(b => b.label),
        B.map(b => b.full),
        [
          { nome: 'Agendadas', cor: C1, vals: ba.map(x => x.agendadas) },
          { nome: 'Realizadas', cor: C2, vals: ba.map(x => x.realizadas) }
        ],
        v => String(v)
      );
  }
  h += `<div style="margin-top:12px;font-weight:600;font-size:13.5px">Manutenções previstas para o período</div>
    <div class="rowl"><span>Previstas (próxima manutenção)</span><b>${A.previstas}</b></div>
    <div class="rowl"><span>Já realizadas (cliente voltou)</span><b class="pos">${A.prevFeitas}</b></div>
    <div class="rowl"><span>Em aberto</span><b class="${A.prevAbertas ? 'neg' : ''}">${A.prevAbertas}</b></div>
    ${A.prevAbertas ? `<button class="mutlink" style="margin-top:8px" onclick="st.f.manut='alerta';go('manut')">Ver clientes para chamar →</button>` : ''}</div>`;
  h += `<button class="btn sec w" onclick="copyText(relTexto())">${ic('copy')}Copiar resumo do relatório</button><div class="hint" style="text-align:center">Para colar no WhatsApp ou e-mail.</div>`;
  return h;
}
function relTexto() {
  const P = periodo(st.rel.tipo, st.rel.ref),
    A = agStats(P);
  let t = `*Relatório ${PER_TIPOS.find(x => x[0] === st.rel.tipo)[1].toLowerCase()} – ${P.label}*${emp().nome ? '\n' + emp().nome : ''}\n`;
  if (pode('financeiro')) {
    const C = caixa(P);
    t += `\n💰 *Caixa*\nEntradas: ${money(C.entradas)}\nSaídas: ${money(C.saidas)}\nSaldo: ${money(C.saldo)}\n\n🧾 *${rbT('Serviços', 'Atendimentos')}*\nFaturado: ${money(C.faturado)} (${C.servs.length} ${rbT('serviços', 'atendimentos')})\nPagos: ${money(C.vPagos)} (${C.pagos.length})\nPendentes: ${money(C.vPend)} (${C.pend.length})\n`;
  }
  if (ehBarbearia()) return t + relBarbTexto(P, A);
  t += `\n🛠️ *Manutenções*\nAgendadas: ${A.agendadas}\nRealizadas: ${A.realizadas}\nConcluídos da agenda: ${A.concluidos}\nAtrasados: ${A.atrasados}\nTaxa de realização: ${A.taxa === null ? '—' : A.taxa + '%'}\nPrevistas no período: ${A.previstas} (realizadas ${A.prevFeitas}, em aberto ${A.prevAbertas})`;
  return t;
}
function formDespesa(id) {
  const x = id ? (db.despesas || []).find(d => d.id === id) : { data: today(), categoria: 'Peças e materiais' };
  openSheet(
    id ? 'Editar despesa' : 'Lançar despesa',
    `
  <label>Descrição *</label><input class="in" id="dDesc" value="${esc(x.descricao)}" placeholder="${ehOficina() ? 'Ex: Compra de pastilhas de freio' : 'Ex: Compra de capacitores'}">
  <div class="row"><div><label>Valor (R$) *</label><input class="in" id="dVal" inputmode="decimal" value="${x.valor !== undefined ? String(x.valor).replace('.', ',') : ''}" placeholder="0,00"></div><div><label>Data *</label><input class="in" type="date" id="dData" value="${x.data}"></div></div>
  <label>Categoria</label><select class="in" id="dCat">${catDesp()
    .map(c => `<option ${c === x.categoria ? 'selected' : ''}>${c}</option>`)
    .join('')}</select>
  <label>Observação</label><input class="in" id="dObs" value="${esc(x.obs)}">
  ${x.por ? `<div class="hint">Lançado por ${esc(x.por)}</div>` : ''}
  <div class="btns"><button class="btn full" onclick="saveDespesa('${id || ''}')">${ic('check')}Salvar despesa</button>${id ? `<button class="btn ghost full" onclick="delDespesa('${id}')">${ic('trash')}Excluir despesa</button>` : ''}</div>`
  );
}
function saveDespesa(id) {
  const d = {
    descricao: val('dDesc'),
    valor: num(val('dVal')),
    data: val('dData'),
    categoria: val('dCat'),
    obs: val('dObs')
  };
  if (!d.descricao || !d.valor || !d.data) {
    toast('Preencha descrição, valor e data');
    return;
  }
  db.despesas = db.despesas || [];
  if (id)
    Object.assign(
      db.despesas.find(x => x.id === id),
      d
    );
  else db.despesas.push(Object.assign({ id: uid(), criado: Date.now(), por: st.user.nome }, d));
  save();
  closeSheet();
  render();
  toast('Despesa salva');
}
function delDespesa(id) {
  askConfirm(
    'Excluir esta despesa?',
    () => {
      db.despesas = db.despesas.filter(x => x.id !== id);
      save();
      closeSheet();
      render();
    },
    'Excluir'
  );
}

/* ---------- Barbearia: relatório no contexto do ramo (profissional, serviços, clientes) ---------- */
const CAT_DESP_BARB = [
  'Produtos (pomadas, shampoo, lâminas…)',
  'Produtos para revenda',
  'Máquinas, tesouras e equipamentos',
  'Comissões / salários',
  'Aluguel',
  'Água, luz e internet',
  'Limpeza e descartáveis',
  'Marketing / divulgação',
  'Impostos e taxas',
  'Alimentação',
  'Outros'
];
const rbT = (a, b) => (ehBarbearia() ? b : a);
function barbStats(P) {
  const todos = servsFeitos(),
    sv = todos.filter(s => inR(s.data, P)),
    fat = soma(sv);
  const prof = {},
    serv = {},
    prod = {},
    cl = {},
    add = (o, k, n, v) => {
      o[k] = o[k] || { n: 0, v: 0 };
      o[k].n += n;
      o[k].v += v;
    };
  sv.forEach(s => {
    const v = Number(s.valor) || 0;
    add(prof, (s.tecnico || '').trim() || 'Não informado', 1, v);
    const its = (s.itens || []).filter(i => i && String(i.desc || '').trim());
    its
      .filter(i => tipoIt(i) === 'produto')
      .forEach(i => {
        const q = Number(i.qtd) || 1;
        add(prod, i.desc.trim(), q, q * (Number(i.valor) || 0));
      });
    const mao = its.filter(i => tipoIt(i) === 'mao');
    if (mao.length)
      mao.forEach(i => {
        const q = Number(i.qtd) || 1;
        add(serv, i.desc.trim(), q, q * (Number(i.valor) || 0));
      });
    else {
      const ns = String(s.tipo || '')
        .split(' + ')
        .map(x => x.trim())
        .filter(Boolean);
      ns.forEach(k => add(serv, k, 1, v / ns.length));
    }
    if (s.clienteId) add(cl, s.clienteId, 1, v);
  });
  const ord = o =>
    Object.entries(o)
      .map(([k, x]) => ({ k, n: x.n, v: x.v }))
      .sort((a, b) => b.v - a.v || b.n - a.n);
  const ids = Object.keys(cl),
    novos = ids.filter(id => !todos.some(s => s.clienteId === id && s.data < P.ini)).length;
  const topCli = ids
    .map(id => ({ c: cli(id), n: cl[id].n, v: cl[id].v }))
    .filter(x => x.c)
    .sort((a, b) => b.n - a.n || b.v - a.v)
    .slice(0, 5);
  /* clientes sem voltar há mais de 30 dias (último atendimento) e sem horário marcado */
  const ult = {};
  todos.forEach(s => {
    if (s.clienteId && s.data && (!ult[s.clienteId] || s.data > ult[s.clienteId])) ult[s.clienteId] = s.data;
  });
  const t = today(),
    marcado = new Set(
      (db.agendamentos || []).filter(a => a.status === 'agendado' && a.data >= t).map(a => a.clienteId)
    );
  const sumidos = Object.entries(ult)
    .map(([id, d]) => ({ c: cli(id), d, dias: diffDays(d, t) }))
    .filter(x => x.c && !ehFunc(x.c) && x.dias > 30 && !marcado.has(x.c.id))
    .sort((a, b) => a.dias - b.dias);
  return {
    n: sv.length,
    fat,
    ticket: sv.length ? fat / sv.length : 0,
    prof: ord(prof),
    serv: ord(serv),
    prod: ord(prod),
    clientes: ids.length,
    novos,
    recorrentes: ids.length - novos,
    voltaram: ids.filter(id => cl[id].n > 1).length,
    topCli,
    sumidos
  };
}
function relBarbHtml(P, A, B, T, fin) {
  const X = barbStats(P),
    pc = (v, tot) => (tot ? ` · ${Math.round((v / tot) * 100)}%` : '');
  const linha = (l, n, v, tot) =>
    `<div class="rowl"><span>${esc(l)} <span style="color:var(--mut)">(${n})</span></span><b>${fin ? money(v) + pc(v, tot) : n}</b></div>`;
  let h = `<div class="sect"><h3>💈 Atendimentos</h3><div class="sub">Agendados = horários na agenda (sem cancelados) · Realizados = atendimentos registrados</div>
    <div class="kpis">${kpi('Realizados', X.n)}${kpi('Agendados', A.agendadas)}${fin ? kpi('Ticket médio', money(X.ticket)) : kpi('Taxa de comparecimento', A.taxa === null ? '—' : A.taxa + '%')}${kpi('Clientes atendidos', X.clientes)}</div>
    <div class="rowl"><span>Agendamentos concluídos</span><b>${A.concluidos}</b></div>
    <div class="rowl"><span>Horário passou sem atendimento</span><b class="${A.atrasados ? 'neg' : ''}">${A.atrasados}</b></div>
    <div class="rowl"><span>Horários marcados (futuros)</span><b>${A.futuros}</b></div>
    <div class="rowl"><span>Cancelados</span><b>${A.cancelados}</b></div>
    ${fin ? `<div class="rowl"><span>Taxa de comparecimento</span><b>${A.taxa === null ? '—' : A.taxa + '%'}</b></div>` : ''}`;
  if (T !== 'dia') {
    const ba = B.map(b => agStats(b));
    h +=
      `<div style="margin-top:12px"></div>` +
      barChart(
        'chManut',
        B.map(b => b.label),
        B.map(b => b.full),
        [
          { nome: 'Agendados', cor: C1, vals: ba.map(x => x.agendadas) },
          { nome: 'Realizados', cor: C2, vals: ba.map(x => x.realizadas) }
        ],
        v => String(v)
      );
  }
  h += `</div>`;
  h += `<div class="sect"><h3>Por profissional</h3><div class="sub">Atendimentos realizados no período${fin ? ' · valor faturado' : ''}</div>${X.prof.map(p => linha(p.k, p.n, p.v, X.fat)).join('') || '<div class="hint">Nenhum atendimento no período.</div>'}</div>`;
  h += `<div class="sect"><h3>Serviços mais feitos</h3><div class="sub">Corte, barba e demais serviços do período</div>${
    X.serv
      .slice(0, 10)
      .map(s => linha(s.k, s.n, s.v, 0))
      .join('') || '<div class="hint">Nenhum serviço no período.</div>'
  }${X.serv.length > 10 ? `<div class="hint">Mostrando os 10 principais de ${X.serv.length}.</div>` : ''}</div>`;
  if (X.prod.length)
    h += `<div class="sect"><h3>Produtos vendidos no atendimento</h3>${X.prod
      .slice(0, 10)
      .map(s => linha(s.k, s.n, s.v, 0))
      .join('')}</div>`;
  h += `<div class="sect"><h3>Clientes</h3><div class="sub">Atendidos no período</div>
    <div class="rowl"><span>Clientes atendidos</span><b>${X.clientes}</b></div>
    <div class="rowl"><span>Novos (1º atendimento)</span><b class="pos">${X.novos}</b></div>
    <div class="rowl"><span>Já eram clientes</span><b>${X.recorrentes}</b></div>
    <div class="rowl"><span>Vieram 2 vezes ou mais no período</span><b>${X.voltaram}</b></div>
    ${X.topCli.length ? `<div style="margin-top:12px;font-weight:600;font-size:13.5px">Clientes mais frequentes</div>` + X.topCli.map(x => `<div class="rowl" style="cursor:pointer" onclick="verCliente('${x.c.id}')"><span>${esc(x.c.nome)} <span style="color:var(--mut)">(${x.n})</span></span><b>${fin ? money(x.v) : x.n + '×'}</b></div>`).join('') : ''}</div>`;
  h +=
    `<div class="sect"><h3>Clientes para chamar (${X.sumidos.length})</h3><div class="sub">Último atendimento há mais de 30 dias e sem horário marcado</div>` +
    X.sumidos
      .slice(0, 15)
      .map(x => {
        const msg = `Olá ${x.c.nome.split(' ')[0]}! Tudo bem? Já faz ${x.dias} dias do seu último atendimento${emp().nome ? ' na ' + emp().nome : ''}. Bora marcar um horário? 💈`;
        return `<div class="eq" style="margin-top:6px"><div class="b" style="cursor:pointer" onclick="verCliente('${x.c.id}')"><b>${esc(x.c.nome)}</b><div class="hint" style="margin:0">Último: ${fdate(x.d)} · <span class="${x.dias > 60 ? 'neg' : ''}">há ${x.dias} dias</span></div></div>${x.c.telefone ? `<a class="btn sec" style="padding:5px 8px;font-size:12px" target="_blank" rel="noopener" href="${waLink(x.c.telefone, msg)}">Chamar</a>` : ''}</div>`;
      })
      .join('') +
    (X.sumidos.length > 15 ? `<div class="hint">Mostrando os 15 mais recentes.</div>` : '') +
    (X.sumidos.length ? '' : '<div class="hint">Nenhum cliente sumido. 👍</div>') +
    `</div>`;
  return h;
}
function relBarbTexto(P, A) {
  const X = barbStats(P),
    fin = pode('financeiro');
  return (
    `\n💈 *Atendimentos*\nRealizados: ${X.n}\nAgendados: ${A.agendadas}\nHorário passou sem atendimento: ${A.atrasados}\nCancelados: ${A.cancelados}\nTaxa de comparecimento: ${A.taxa === null ? '—' : A.taxa + '%'}${fin ? '\nTicket médio: ' + money(X.ticket) : ''}` +
    (X.prof.length
      ? `\n\n✂️ *Por profissional*\n` + X.prof.map(p => `${p.k}: ${p.n}${fin ? ' · ' + money(p.v) : ''}`).join('\n')
      : '') +
    (X.serv.length
      ? `\n\n📋 *Serviços mais feitos*\n` +
        X.serv
          .slice(0, 5)
          .map(s => `${s.k}: ${s.n}${fin ? ' · ' + money(s.v) : ''}`)
          .join('\n')
      : '') +
    `\n\n👥 *Clientes*\nAtendidos: ${X.clientes} (novos ${X.novos})\nPara chamar (30+ dias sem vir): ${X.sumidos.length}`
  );
}
