/* ================= ACADEMIA: tela inicial e relatórios no contexto do ramo ================= */
function vInicioAcad() {
  const t = today(),
    ym = mesAtual(),
    all = mensais(),
    fin = pode('financeiro'),
    mOn = recOn('mensal');
  let h = '';
  if (!db.clientes.filter(c => !ehFunc(c)).length)
    h += `<div class="card"><b>Bem-vindo ao MEPRO APP!</b><div class="hint" style="font-size:14px;margin-top:4px">Comece cadastrando seus alunos e os planos da academia.</div><div class="btns"><button class="btn" onclick="formCliente()">Cadastrar aluno</button>${mOn && podeMens() ? '<button class="btn sec" onclick="formPlano()">Cadastrar plano</button>' : ''}</div></div>`;
  {
    const est = recOn('produtos') ? (db.produtos || []).filter(p => estSit(p) === 'zero' || estSit(p) === 'baixo') : [];
    if (est.length)
      h += `<div class="estalerta" onclick="st.f.produtos='alerta';go('produtos')"><div class="ei">📦</div><div class="b"><b>${est.length} produto${est.length === 1 ? ' precisa' : 's precisam'} de reposição</b><div class="hint" style="margin:0">Toque para ver os produtos com estoque baixo ou zerado</div></div><span class="ev">ver ›</span></div>`;
  }
  const qb = [
    recOn('clientes') && `<button onclick="formCliente()">${ic('users')}Aluno</button>`,
    mOn && podeMens() && `<button onclick="formMensal()">${ic('money')}Mensalidade</button>`,
    mOn && `<button onclick="st.mesM=mesAtual();st.f.mensal='receber';go('mensal')">${ic('check')}Receber</button>`,
    recOn('agenda') && `<button onclick="formAgenda()">${ic('cal')}Agendar</button>`,
    recOn('motivos') && `<button onclick="abrirMotivos()">${ic('lista')}Motivos</button>`
  ].filter(Boolean);
  if (qb.length)
    h += `<div class="quick" style="grid-template-columns:repeat(${qb.length === 4 ? 2 : Math.min(qb.length, 3)},1fr)">${qb.join('')}</div>`;
  if (mOn) {
    const at = all.filter(m => mnSit(m) === 'atrasada'),
      abMes = all.filter(m => m.competencia === ym && ['aberta', 'atrasada'].includes(mnSit(m))),
      rec = all.filter(m => m.status === 'paga' && (m.pagoEm || '').slice(0, 7) === ym),
      alunos = new Set(all.filter(m => m.competencia === ym && m.status !== 'cancelada').map(m => m.clienteId)).size;
    h += `<div class="stats">
     <div class="stat ${at.length ? 'bad' : ''}" onclick="st.f.mensal='atrasadas';go('mensal')"><div class="n">${at.length}</div><div class="l">Mensalidades atrasadas${fin && at.length ? ' · ' + money(at.reduce((a, m) => a + mnTotal(m), 0)) : ''}</div></div>
     <div class="stat ${abMes.length ? 'warn' : ''}" onclick="st.mesM=mesAtual();st.f.mensal='receber';go('mensal')"><div class="n">${abMes.length}</div><div class="l">A receber no mês${fin && abMes.length ? ' · ' + money(abMes.reduce((a, m) => a + mnTotal(m), 0)) : ''}</div></div>
     ${fin ? `<div class="stat ok" onclick="${recOn('relatorios') ? "go('relatorios')" : "st.f.mensal='recebidas';go('mensal')"}"><div class="n" style="font-size:19px;padding:3px 0 2px">${money(rec.reduce((a, m) => a + nv(m.valorPago), 0))}</div><div class="l">Recebido no mês</div></div>` : ''}
     <div class="stat" onclick="st.f.mensal='todas';go('mensal')"><div class="n">${alunos}</div><div class="l">Alunos com mensalidade no mês</div></div></div>`;
    const venc7 = all
      .filter(m => mnSit(m) === 'aberta' && m.venc >= t && m.venc <= addDays(t, 7))
      .sort((a, b) => a.venc.localeCompare(b.venc));
    if (at.length) {
      h +=
        `<h2>Mensalidades atrasadas</h2>` +
        at
          .slice()
          .sort((a, b) => a.venc.localeCompare(b.venc))
          .slice(0, 5)
          .map(itemMensal)
          .join('');
      if (at.length > 5)
        h += `<button class="mutlink" style="margin:4px" onclick="st.f.mensal='atrasadas';go('mensal')">Ver todas (${at.length}) →</button>`;
    }
    h +=
      `<h2>Vencem nos próximos 7 dias</h2>` +
      (venc7.length
        ? venc7.slice(0, 6).map(itemMensal).join('') +
          (venc7.length > 6
            ? `<button class="mutlink" style="margin:4px" onclick="st.f.mensal='todas';st.f.mnSit='abertas';go('mensal')">Ver todas (${venc7.length}) →</button>`
            : '')
        : `<div class="card" style="color:var(--mut);font-size:14px">Nenhuma mensalidade vencendo nos próximos 7 dias.</div>`);
  }
  if (recOn('treinos')) {
    const ren = treinos()
      .filter(x => ['vencido', 'avencer'].includes(trSit(x)))
      .sort((a, b) => (a.validade || '').localeCompare(b.validade || ''));
    if (ren.length)
      h +=
        `<h2>Treinos para renovar</h2>` +
        ren.slice(0, 5).map(itemTreino).join('') +
        (ren.length > 5
          ? `<button class="mutlink" style="margin:4px" onclick="st.f.treinos='vencido';go('treinos')">Ver todos (${ren.length}) →</button>`
          : '');
  }
  if (recOn('agenda')) {
    const hoje = db.agendamentos
      .filter(a => a.data === t && a.status === 'agendado')
      .sort((a, b) => (a.hora || '').localeCompare(b.hora || ''));
    h +=
      `<h2>Agenda de hoje</h2>` +
      (hoje.length
        ? hoje.map(itemAgenda).join('')
        : `<div class="card" style="color:var(--mut);font-size:14px">Nenhuma aula, avaliação ou atendimento agendado para hoje.</div>`);
    const p7 = db.agendamentos
      .filter(a => a.status === 'agendado' && a.data > t && a.data <= addDays(t, 7))
      .sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora));
    if (p7.length) h += `<h2>Próximos 7 dias</h2>` + p7.map(itemAgenda).join('');
  }
  return h;
}

/* ---- dados do relatório da academia ---- */
function caixaAcad(P) {
  const all = mensais(),
    receb = all.filter(m => m.status === 'paga' && inR(m.pagoEm, P)),
    desp = (db.despesas || []).filter(x => inR(x.data, P));
  const prev = all.filter(m => m.status !== 'cancelada' && inR(m.venc, P)),
    pagas = prev.filter(m => m.status === 'paga'),
    abertas = prev.filter(m => m.status !== 'paga'),
    atras = abertas.filter(m => mnSit(m) === 'atrasada');
  const vencidas = prev.filter(m => m.venc < today()),
    entradas = receb.reduce((a, m) => a + nv(m.valorPago), 0),
    saidas = soma(desp);
  const vPrev = prev.reduce((a, m) => a + mnTotal(m), 0),
    vPagas = pagas.reduce((a, m) => a + nv(m.valorPago), 0),
    vAbertas = abertas.reduce((a, m) => a + mnTotal(m), 0),
    vAtras = atras.reduce((a, m) => a + mnTotal(m), 0),
    vVencidas = vencidas.reduce((a, m) => a + mnTotal(m), 0);
  return {
    receb,
    desp,
    prev,
    pagas,
    abertas,
    atras,
    entradas,
    saidas,
    saldo: entradas - saidas,
    vPrev,
    vPagas,
    vAbertas,
    vAtras,
    inad: vVencidas > 0 ? Math.round((vAtras / vVencidas) * 100) : null
  };
}
function alunosAcad(P) {
  const all = mensais().filter(m => m.status !== 'cancelada'),
    noP = all.filter(m => inR(vencDe(m.competencia, 1), P) || inR(m.venc, P)),
    ids = new Set(noP.map(m => m.clienteId));
  const prim = {};
  all.forEach(m => {
    if (!prim[m.clienteId] || m.competencia < prim[m.clienteId]) prim[m.clienteId] = m.competencia;
  });
  const novos = [...ids].filter(
    id => inR(prim[id] + '-01', P) || (prim[id] >= P.ini.slice(0, 7) && prim[id] <= P.fim.slice(0, 7))
  );
  return { ativos: ids.size, novos: novos.length };
}
function inadimplentes() {
  const por = {};
  mensais()
    .filter(m => mnSit(m) === 'atrasada')
    .forEach(m => {
      const o = por[m.clienteId] || (por[m.clienteId] = { id: m.clienteId, n: 0, v: 0, mais: m.venc });
      o.n++;
      o.v += mnTotal(m);
      if (m.venc < o.mais) o.mais = m.venc;
    });
  return Object.values(por).sort((a, b) => b.v - a.v);
}
function porChave(l, k, v) {
  const o = {};
  l.forEach(m => {
    const c = k(m) || '_';
    o[c] = o[c] || { n: 0, v: 0 };
    o[c].n++;
    o[c].v += v(m);
  });
  return o;
}

function vRelAcad() {
  const T = st.rel.tipo,
    P = periodo(T, st.rel.ref),
    B = buckets(T, P),
    fin = pode('financeiro'),
    C = caixaAcad(P),
    AL = alunosAcad(P),
    A = agStats(P);
  let h = `<div class="chips">${PER_TIPOS.map(([k, l]) => `<button class="chip ${T === k ? 'on' : ''}" onclick="st.rel.tipo='${k}';render()">${l}</button>`).join('')}</div>`;
  h += `<div class="perbar"><button onclick="moverPeriodo(-1)" aria-label="Período anterior">‹</button><div class="lbl">${esc(P.label)}</div><button onclick="moverPeriodo(1)" aria-label="Próximo período">›</button></div>`;
  h += `<div class="expbar"><span>Exportar:</span><button class="btn sec" onclick="exportarRelAcad('pdf')">📄 PDF</button><button class="btn sec" onclick="exportarRelAcad('xlsx')">📊 Excel</button></div>`;
  if (st.rel.ref !== today() && !inR(today(), P))
    h += `<div style="text-align:center;margin:-4px 0 10px"><button class="mutlink" onclick="st.rel.ref=today();render()">Voltar para o período atual</button></div>`;
  if (fin) {
    h += `<div class="kpis">${kpi('Recebido (mensalidades)', money(C.entradas), 'pos')}${kpi('Despesas', money(C.saidas), C.saidas ? 'neg' : '')}${kpi('Saldo do período', money(C.saldo), C.saldo < 0 ? 'neg' : 'pos', true)}
      ${kpi('Previsto (vencimentos)', money(C.vPrev))}${kpi('Em aberto', money(C.vAbertas), C.vAbertas ? 'warn' : '')}${kpi('Em atraso', money(C.vAtras), C.vAtras ? 'neg' : '')}${kpi('Inadimplência', C.inad === null ? '—' : C.inad + '%', C.inad ? 'neg' : '')}</div>`;
    h += `<div class="sect"><h3>Fluxo de caixa</h3><div class="sub">Entradas = mensalidades recebidas · Saídas = despesas lançadas</div>`;
    if (T !== 'dia') {
      const bc = B.map(b => caixaAcad(b));
      h += barChart(
        'chAcCx',
        B.map(b => b.label),
        B.map(b => b.full),
        [
          { nome: 'Recebido', cor: C1, vals: bc.map(x => x.entradas) },
          { nome: 'Despesas', cor: C2, vals: bc.map(x => x.saidas) }
        ],
        money
      );
    }
    const mov = [
      ...C.receb.map(m => ({
        d: m.pagoEm,
        t: (cli(m.clienteId)?.nome || 'Aluno') + ' · mensalidade ' + mesNome(m.competencia),
        v: nv(m.valorPago),
        id: m.id,
        k: 'm'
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
            `<div class="rowl" style="cursor:pointer" onclick="${m.k === 'm' ? `verMensal('${m.id}')` : `formDespesa('${m.id}')`}"><span>${fdateShort(m.d)} · ${esc(m.t)}</span><b class="${m.v < 0 ? 'neg' : 'pos'}">${m.v < 0 ? '- ' : ''}${money(Math.abs(m.v))}</b></div>`
        )
        .join('') || '<div class="hint">Nenhuma movimentação no período.</div>');
    h += `<button class="btn sec w" style="margin-top:10px" onclick="formDespesa()">${ic('plus')}Lançar despesa</button></div>`;
    {
      const pf = porChave(
          C.receb,
          m => m.formaPag,
          m => nv(m.valorPago)
        ),
        lin = [...FORMAS_PAG.map(([k, l]) => [l, pf[k]]), ['Não informada', pf['_']]].filter(x => x[1]);
      if (lin.length)
        h += `<div class="sect"><h3>Recebido por forma de pagamento</h3>${lin.map(([l, o]) => `<div class="rowl"><span>${l} <span style="color:var(--mut)">(${o.n})</span></span><b>${money(o.v)}${C.entradas ? ` · ${Math.round((o.v / C.entradas) * 100)}%` : ''}</b></div>`).join('')}</div>`;
    }
    {
      const pp = porChave(
          C.receb,
          m => m.planoNome,
          m => nv(m.valorPago)
        ),
        lin = Object.entries(pp).sort((a, b) => b[1].v - a[1].v);
      if (lin.length)
        h += `<div class="sect"><h3>Recebido por plano</h3>${lin.map(([k, o]) => `<div class="rowl"><span>${k === '_' ? 'Sem plano (avulsas)' : esc(k)} <span style="color:var(--mut)">(${o.n})</span></span><b>${money(o.v)}${C.entradas ? ` · ${Math.round((o.v / C.entradas) * 100)}%` : ''}</b></div>`).join('')}</div>`;
    }
    const tot = C.vPagas + C.vAbertas;
    h += `<div class="sect"><h3>Mensalidades pagas x em aberto</h3><div class="sub">Mensalidades com vencimento no período: ${C.prev.length}</div>
      ${tot ? `<div class="sbar" role="img" aria-label="Pagas ${money(C.vPagas)}, em aberto ${money(C.vAbertas)}"><div style="width:${(C.vPagas / tot) * 100}%;background:${C_OK}"></div><div style="width:${(C.vAbertas / tot) * 100}%;background:${C_WARN}"></div></div>` : ''}
      <div class="rowl"><span><i style="display:inline-block;width:10px;height:10px;border-radius:3px;background:${C_OK};margin-right:6px"></i>✓ Pagas (${C.pagas.length})</span><b>${money(C.vPagas)}</b></div>
      <div class="rowl"><span><i style="display:inline-block;width:10px;height:10px;border-radius:3px;background:${C_WARN};margin-right:6px"></i>⏳ Em aberto (${C.abertas.length})</span><b>${money(C.vAbertas)}</b></div>
      <div class="rowl"><span>⚠ Destas, atrasadas (${C.atras.length})</span><b class="${C.atras.length ? 'neg' : ''}">${money(C.vAtras)}</b></div></div>`;
    const ina = inadimplentes();
    h +=
      `<div class="sect"><h3>Alunos inadimplentes (${ina.length})</h3><div class="sub">Todas as mensalidades atrasadas até hoje · ${money(ina.reduce((a, x) => a + x.v, 0))}</div>` +
      (ina
        .map(x => {
          const c = cli(x.id),
            dd = diasEntre(x.mais, today());
          return `<div class="eq" style="margin-top:6px"><div class="b" style="cursor:pointer" onclick="verAlunoMens('${x.id}')"><b>${esc(c ? c.nome : '—')}</b><div class="hint" style="margin:0">${x.n} mensalidade${x.n === 1 ? '' : 's'} · <span class="${dd > 30 ? 'neg' : ''}">mais antiga há ${dd} dia${dd === 1 ? '' : 's'}</span></div></div><div style="text-align:right"><b class="neg">${money(x.v)}</b>${c && c.telefone ? `<div><a class="mutlink" target="_blank" rel="noopener" href="${waLink(c.telefone, `Olá ${c.nome.split(' ')[0]}! Identificamos ${x.n} mensalidade${x.n === 1 ? '' : 's'} em aberto, no total de ${money(x.v)}. Podemos ajudar a regularizar?${emp().nome ? ' – ' + emp().nome : ''}`)}">Cobrar</a></div>` : ''}</div></div>`;
        })
        .join('') || '<div class="hint">Nenhum aluno inadimplente. 🎉</div>') +
      `</div>`;
  } else
    h += `<div class="card" style="font-size:13.5px;color:var(--mut)">Os relatórios financeiros (mensalidades e caixa) aparecem apenas para quem tem a permissão de ver o financeiro.</div>`;
  h += `<div class="sect"><h3>Alunos</h3><div class="sub">Com base nas mensalidades lançadas</div><div class="kpis">${kpi('Alunos no período', AL.ativos)}${kpi('Novos alunos', AL.novos, AL.novos ? 'pos' : '')}</div></div>`;
  if (recOn('agenda'))
    h += `<div class="sect"><h3>Agenda (aulas, avaliações e atendimentos)</h3><div class="kpis">${kpi('Agendados', A.agendadas)}${kpi('Concluídos', A.concluidos)}${kpi('Atrasados', A.atrasados, A.atrasados ? 'neg' : '')}${kpi('Cancelados', A.cancelados)}</div>
    ${
      T !== 'dia'
        ? barChart(
            'chAcAg',
            B.map(b => b.label),
            B.map(b => b.full),
            [
              { nome: 'Agendados', cor: C1, vals: B.map(b => agStats(b).agendadas) },
              { nome: 'Concluídos', cor: C2, vals: B.map(b => agStats(b).concluidos) }
            ],
            v => String(v)
          )
        : ''
    }</div>`;
  h += `<button class="btn sec w" onclick="copyText(relAcadTexto())">${ic('copy')}Copiar resumo do relatório</button><div class="hint" style="text-align:center">Para colar no WhatsApp ou e-mail.</div>`;
  return h;
}
function relAcadTexto() {
  const P = periodo(st.rel.tipo, st.rel.ref),
    C = caixaAcad(P),
    AL = alunosAcad(P),
    A = agStats(P);
  let t = `*Relatório ${PER_TIPOS.find(x => x[0] === st.rel.tipo)[1].toLowerCase()} – ${P.label}*${emp().nome ? '\n' + emp().nome : ''}\n`;
  if (pode('financeiro'))
    t += `\n💰 *Caixa*\nRecebido (mensalidades): ${money(C.entradas)}\nDespesas: ${money(C.saidas)}\nSaldo: ${money(C.saldo)}\n\n💳 *Mensalidades*\nPrevisto: ${money(C.vPrev)} (${C.prev.length})\nPagas: ${money(C.vPagas)} (${C.pagas.length})\nEm aberto: ${money(C.vAbertas)} (${C.abertas.length})\nEm atraso: ${money(C.vAtras)} (${C.atras.length})\nInadimplência: ${C.inad === null ? '—' : C.inad + '%'}\n`;
  t += `\n🏋️ *Alunos*\nNo período: ${AL.ativos}\nNovos: ${AL.novos}\n`;
  if (recOn('agenda'))
    t += `\n📅 *Agenda*\nAgendados: ${A.agendadas}\nConcluídos: ${A.concluidos}\nCancelados: ${A.cancelados}\n`;
  return t;
}
function exportarRelAcad(ext) {
  const P = periodo(st.rel.tipo, st.rel.ref),
    C = caixaAcad(P),
    AL = alunosAcad(P),
    A = agStats(P),
    fin = pode('financeiro'),
    e = emp(),
    ina = inadimplentes();
  const tit = `Relatório ${PER_TIPOS.find(x => x[0] === st.rel.tipo)[1].toLowerCase()} – ${P.label}`;
  try {
    if (ext === 'pdf') {
      const doc = criarPDF(),
        M = doc.M,
        larg = doc.W - 2 * M;
      pdfCabMens(doc, 'RELATÓRIO', P.label);
      doc.texto(
        M,
        doc.y,
        `${tit} · ${fdate(P.ini)} a ${fdate(P.fim)} · gerado em ${fdate(today())} por ${st.user.nome}`,
        8.5,
        { cor: '#61727c', max: larg }
      );
      doc.y -= 14;
      if (fin) {
        pdfSecao(doc, 'Resumo financeiro');
        pdfTabela(
          doc,
          [
            { t: 'Indicador', w: larg - 160 },
            { t: 'Valor', w: 160, align: 'right' }
          ],
          [
            ['Recebido (mensalidades)', money(C.entradas)],
            ['Despesas', money(C.saidas)],
            ['Saldo do período', money(C.saldo)],
            ['Previsto (vencimentos no período)', money(C.vPrev)],
            ['Pagas', money(C.vPagas)],
            ['Em aberto', money(C.vAbertas)],
            ['Em atraso', money(C.vAtras)],
            ['Inadimplência', C.inad === null ? '—' : C.inad + '%']
          ].map((c, i) => ({ c, destaque: i === 2 }))
        );
        pdfSecao(doc, 'Mensalidades recebidas', `${C.receb.length} recebimento(s)`);
        pdfTabela(
          doc,
          [
            { t: 'Pagamento', w: 68 },
            { t: 'Aluno', w: larg - 68 - 62 - 80 - 90 - 80 },
            { t: 'Referente', w: 62 },
            { t: 'Plano', w: 80 },
            { t: 'Forma', w: 90 },
            { t: 'Valor', w: 80, align: 'right' }
          ],
          C.receb
            .slice()
            .sort((a, b) => a.pagoEm.localeCompare(b.pagoEm))
            .map(m => ({
              c: [
                fdate(m.pagoEm),
                cli(m.clienteId)?.nome || '—',
                mesNome(m.competencia),
                m.planoNome || 'Avulsa',
                formaNome(m.formaPag) || '—',
                money(m.valorPago)
              ]
            })),
          { vazio: 'Nenhuma mensalidade recebida no período.' }
        );
        const pp = Object.entries(
          porChave(
            C.receb,
            m => m.planoNome,
            m => nv(m.valorPago)
          )
        );
        if (pp.length) {
          pdfSecao(doc, 'Recebido por plano');
          pdfTabela(
            doc,
            [
              { t: 'Plano', w: larg - 180 },
              { t: 'Qtd', w: 60, align: 'right' },
              { t: 'Total', w: 120, align: 'right' }
            ],
            pp.map(([k, o]) => ({ c: [k === '_' ? 'Sem plano (avulsas)' : k, String(o.n), money(o.v)] }))
          );
        }
        if (C.desp.length) {
          pdfSecao(doc, 'Despesas');
          pdfTabela(
            doc,
            [
              { t: 'Data', w: 70 },
              { t: 'Descrição', w: larg - 170 },
              { t: 'Valor', w: 100, align: 'right' }
            ],
            C.desp.map(x => ({
              c: [fdate(x.data), x.descricao + (x.categoria ? ' · ' + x.categoria : ''), money(x.valor)]
            }))
          );
        }
        pdfSecao(doc, 'Alunos inadimplentes', `${ina.length} aluno(s) · ${money(ina.reduce((a, x) => a + x.v, 0))}`);
        pdfTabela(
          doc,
          [
            { t: 'Aluno', w: larg - 250 },
            { t: 'Telefone', w: 110 },
            { t: 'Mensalidades', w: 60, align: 'right' },
            { t: 'Total', w: 80, align: 'right' }
          ],
          ina.map(x => {
            const c = cli(x.id) || {};
            return { c: [c.nome || '—', c.telefone || '', String(x.n), money(x.v)] };
          }),
          { vazio: 'Nenhum aluno inadimplente.' }
        );
      }
      pdfSecao(doc, 'Alunos e agenda');
      pdfTabela(
        doc,
        [
          { t: 'Indicador', w: larg - 120 },
          { t: 'Quantidade', w: 120, align: 'right' }
        ],
        [
          ['Alunos no período', AL.ativos],
          ['Novos alunos', AL.novos]
        ]
          .concat(
            recOn('agenda')
              ? [
                  ['Agendamentos', A.agendadas],
                  ['Concluídos', A.concluidos],
                  ['Cancelados', A.cancelados]
                ]
              : []
          )
          .map(([a, b]) => ({ c: [a, String(b)] }))
      );
      return entregarArquivo(nomeArquivo('pdf'), 'application/pdf', doc.finalizar(tit));
    }
    const cab = t => t.map(v => ({ v, s: 1 })),
      R = v => ({ v: Math.round((Number(v) || 0) * 100) / 100, s: 2 }),
      RB = v => ({ v: Math.round((Number(v) || 0) * 100) / 100, s: 3 }),
      Bd = v => ({ v, s: 4 }),
      abas = [];
    const res = [
      [{ v: e.nome || 'MEPRO APP', s: 5 }],
      [tit],
      [`Período: ${fdate(P.ini)} a ${fdate(P.fim)}`],
      [`Gerado em ${fdate(today())} por ${st.user.nome}`],
      []
    ];
    if (fin)
      res.push(
        cab(['Financeiro', 'Valor']),
        ['Recebido (mensalidades)', R(C.entradas)],
        ['Despesas', R(C.saidas)],
        [Bd('Saldo do período'), RB(C.saldo)],
        ['Previsto (vencimentos)', R(C.vPrev)],
        ['Pagas', R(C.vPagas)],
        ['Em aberto', R(C.vAbertas)],
        ['Em atraso', R(C.vAtras)],
        ['Inadimplência', C.inad === null ? '—' : { v: C.inad / 100, s: 7 }],
        []
      );
    res.push(cab(['Alunos e agenda', 'Quantidade']), ['Alunos no período', AL.ativos], ['Novos alunos', AL.novos]);
    if (recOn('agenda'))
      res.push(['Agendamentos', A.agendadas], ['Concluídos', A.concluidos], ['Cancelados', A.cancelados]);
    abas.push({ nome: 'Resumo', larg: [36, 18], linhas: res });
    if (fin) {
      abas.push({
        nome: 'Recebidas',
        larg: [12, 32, 12, 24, 20, 14],
        linhas: [
          cab(['Pagamento', 'Aluno', 'Referente', 'Plano', 'Forma', 'Valor']),
          ...C.receb.map(m => [
            dataExcel(m.pagoEm),
            cli(m.clienteId)?.nome || '—',
            mesNome(m.competencia),
            m.planoNome || 'Avulsa',
            formaNome(m.formaPag) || '',
            R(m.valorPago)
          ]),
          [Bd('Total'), '', '', '', '', RB(C.entradas)]
        ]
      });
      abas.push({
        nome: 'Mensalidades do período',
        larg: [12, 32, 12, 24, 14, 14],
        linhas: [
          cab(['Vencimento', 'Aluno', 'Referente', 'Plano', 'Situação', 'Valor']),
          ...C.prev.map(m => [
            dataExcel(m.venc),
            cli(m.clienteId)?.nome || '—',
            mesNome(m.competencia),
            m.planoNome || 'Avulsa',
            MN_ST[mnSit(m)][0],
            R(mnTotal(m))
          ])
        ]
      });
      abas.push({
        nome: 'Inadimplentes',
        larg: [32, 18, 14, 14],
        linhas: [
          cab(['Aluno', 'Telefone', 'Mensalidades', 'Total']),
          ...ina.map(x => {
            const c = cli(x.id) || {};
            return [c.nome || '—', c.telefone || '', x.n, R(x.v)];
          })
        ]
      });
      if (C.desp.length)
        abas.push({
          nome: 'Despesas',
          larg: [12, 40, 16],
          linhas: [
            cab(['Data', 'Descrição', 'Valor']),
            ...C.desp.map(x => [dataExcel(x.data), x.descricao + (x.categoria ? ' · ' + x.categoria : ''), R(x.valor)])
          ]
        });
    }
    entregarArquivo(
      nomeArquivo('xlsx'),
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      montarXLSX(abas)
    );
  } catch (err) {
    console.error(err);
    toast('Erro ao gerar o arquivo');
  }
}
