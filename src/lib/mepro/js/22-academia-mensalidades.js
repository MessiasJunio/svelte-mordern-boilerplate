/* ================= MENSALIDADES (academias) ================= */
const ehAcademia = e => {
  e = e || emp();
  return setorEmp(e) === 'servicos' && e && e.segmento === 'academia';
};
const PER_PLANO = [
  [1, 'Mensal'],
  [2, 'Bimestral'],
  [3, 'Trimestral'],
  [6, 'Semestral'],
  [12, 'Anual']
];
const perNome = m => (PER_PLANO.find(p => p[0] === +m) || [0, (+m || 1) + ' meses'])[1];
const planos = () => (Array.isArray(db.config.planos) ? db.config.planos : []);
const plano = id => planos().find(p => p.id === id);
const mensais = () => db.mensalidades || (db.mensalidades = []);
const mesAtual = () => today().slice(0, 7);
const mesNome = ym => {
  if (!ym) return '—';
  const [y, m] = ym.split('-');
  return ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'][+m - 1] + '/' + y;
};
const mesNomeLongo = ym => {
  const [y, m] = ym.split('-');
  return (
    [
      'janeiro',
      'fevereiro',
      'março',
      'abril',
      'maio',
      'junho',
      'julho',
      'agosto',
      'setembro',
      'outubro',
      'novembro',
      'dezembro'
    ][+m - 1] +
    ' de ' +
    y
  );
};
const mesSoma = (ym, n) => addMonths(ym + '-01', n).slice(0, 7);
const vencDe = (ym, dia) => {
  const [y, m] = ym.split('-').map(Number),
    ult = new Date(y, m, 0).getDate();
  return ym + '-' + String(Math.min(Math.max(+dia || 10, 1), ult)).padStart(2, '0');
};
const mnTotal = m => Math.max(0, nv(m.valor) - nv(m.desconto) + nv(m.juros));
function mnSit(m) {
  if (m.status === 'paga') return 'paga';
  if (m.status === 'cancelada') return 'cancelada';
  return m.venc < today() ? 'atrasada' : 'aberta';
}
const MN_ST = {
  aberta: ['Em aberto', 'pri'],
  atrasada: ['Atrasada', 'bad'],
  paga: ['Paga', 'ok'],
  cancelada: ['Cancelada', '']
};
const podeMens = () => pode('servicos');
function mnGuard() {
  if (!ehAcademia()) {
    toast('Mensalidades estão disponíveis para empresas do ramo Academia');
    return false;
  }
  if (!recGuard('mensal')) return false;
  if (!podeMens()) {
    toast('Você não tem permissão para isso');
    return false;
  }
  return true;
}

function vMensal() {
  const f = st.f.mensal || 'receber',
    ym = st.mesM || (st.mesM = mesAtual()),
    all = mensais(),
    t = today();
  const doMes = all.filter(m => m.competencia === ym && m.status !== 'cancelada');
  const recMes = all.filter(m => m.status === 'paga' && (m.pagoEm || '').slice(0, 7) === ym);
  const atras = all.filter(m => mnSit(m) === 'atrasada');
  const prev = doMes.reduce((a, m) => a + mnTotal(m), 0),
    recebido = recMes.reduce((a, m) => a + nv(m.valorPago), 0),
    emAtraso = atras.reduce((a, m) => a + mnTotal(m), 0);
  let h = `<div class="mnmes"><button class="hbtn2" onclick="st.mesM=mesSoma(st.mesM,-1);render()" aria-label="Mês anterior">‹</button><b>${(t => t[0].toUpperCase() + t.slice(1))(mesNomeLongo(ym))}</b><button class="hbtn2" onclick="st.mesM=mesSoma(st.mesM,1);render()" aria-label="Próximo mês">›</button></div>
  <div class="kpis">${kpi('Previsto no mês', money(prev))}${kpi('Recebido no mês', money(recebido), 'pos')}${kpi('Em atraso (total)', money(emAtraso), emAtraso ? 'neg' : '')}${kpi('Alunos no mês', new Set(doMes.map(m => m.clienteId)).size)}</div>
  ${podeMens() ? `<div class="mnacoes"><button class="btn sec" onclick="formPlano()">💳 Cadastrar plano</button><button class="btn" onclick="formMensal()">${ic('plus')}Lançar mensalidade</button></div>` : ''}`;
  h += chips('mensal', [
    ['todas', `Todas (${all.length})`],
    [
      'receber',
      `A receber (${all.filter(m => m.competencia === ym && ['aberta', 'atrasada'].includes(mnSit(m))).length})`
    ],
    ['atrasadas', `Atrasadas (${atras.length})`],
    ['recebidas', `Recebidas (${recMes.length})`],
    ['planos', `Planos (${planos().length})`]
  ]);
  if (f === 'planos') return h + vPlanos();
  const q = st.q.mensal || '';
  h += `<input class="search" placeholder="Buscar aluno" value="${esc(q)}" oninput="st.q.mensal=this.value;clearTimeout(window._mnq);window._mnq=setTimeout(()=>{const p=this.selectionStart;render();const s=document.querySelector('.search');s.focus();s.setSelectionRange(p,p)},250)">`;
  if (f === 'todas') return h + vMensalTodas(all, q);
  let l =
    f === 'atrasadas'
      ? atras
      : f === 'recebidas'
        ? recMes
        : all.filter(m => m.competencia === ym && ['aberta', 'atrasada'].includes(mnSit(m)));
  l = l
    .filter(m => match(q, cli(m.clienteId)?.nome))
    .sort((a, b) =>
      f === 'recebidas' ? (b.pagoEm || '').localeCompare(a.pagoEm || '') : a.venc.localeCompare(b.venc)
    );
  if (f === 'recebidas' && recMes.length) {
    const porF = {};
    recMes.forEach(m => {
      const k = m.formaPag || '_';
      porF[k] = (porF[k] || 0) + nv(m.valorPago);
    });
    h += `<div class="card" style="margin-top:0"><div style="display:flex;justify-content:space-between;align-items:center"><b>Recebido em ${mesNome(ym)}</b><b style="color:var(--ok)">${money(recebido)}</b></div>${Object.entries(
      porF
    )
      .map(
        ([k, v]) =>
          `<div class="kv"><span>${k === '_' ? 'Não informada' : formaNome(k)}</span><span>${money(v)}</span></div>`
      )
      .join('')}
    <div class="btns"><button class="btn sec full" onclick="pdfRecebidas('${ym}')">📄 Exportar relatório em PDF</button></div></div>`;
  }
  if (!l.length)
    return (
      h +
      empty(
        'money',
        {
          receber: planos().length
            ? `Nenhuma mensalidade a receber em ${mesNome(ym)}.`
            : 'Comece cadastrando os planos da academia e depois lance as mensalidades dos alunos.',
          atrasadas: 'Nenhuma mensalidade atrasada. 🎉',
          recebidas: `Nenhuma mensalidade recebida em ${mesNome(ym)}.`
        }[f]
      )
    );
  return h + l.map(itemMensal).join('');
}
/* filtro "Todas": todas as mensalidades de todos os alunos, agrupadas por mês */
function vMensalTodas(all, q) {
  const fs = st.f.mnSit || 'tudo';
  const base = all.filter(m => match(q, cli(m.clienteId)?.nome, m.planoNome, m.obs));
  const cont = k =>
    base.filter(m => k === 'tudo' || mnSit(m) === k || (k === 'abertas' && ['aberta', 'atrasada'].includes(mnSit(m))))
      .length;
  const l = base
    .filter(m => fs === 'tudo' || (fs === 'abertas' ? ['aberta', 'atrasada'].includes(mnSit(m)) : mnSit(m) === fs))
    .sort(
      (a, b) =>
        b.competencia.localeCompare(a.competencia) ||
        (cli(a.clienteId)?.nome || '').localeCompare(cli(b.clienteId)?.nome || '') ||
        a.venc.localeCompare(b.venc)
    );
  const vl = base.filter(m => m.status !== 'cancelada'),
    rec = vl.filter(m => m.status === 'paga').reduce((a, m) => a + nv(m.valorPago), 0),
    ab = vl.filter(m => ['aberta', 'atrasada'].includes(mnSit(m))).reduce((a, m) => a + mnTotal(m), 0),
    at = vl.filter(m => mnSit(m) === 'atrasada').reduce((a, m) => a + mnTotal(m), 0);
  let h = `<div class="card" style="margin-top:0"><div style="display:flex;justify-content:space-between"><b>Todas as mensalidades${q ? ' (busca)' : ''}</b><span class="hint" style="margin:0">${new Set(base.map(m => m.clienteId)).size} aluno(s)</span></div>
   <div class="kv"><span>Lançadas</span><span>${vl.length} · ${money(vl.reduce((a, m) => a + mnTotal(m), 0))}</span></div>
   <div class="kv"><span>Recebido</span><span style="color:var(--ok)"><b>${money(rec)}</b></span></div>
   <div class="kv"><span>Em aberto</span><span><b>${money(ab)}</b>${at ? ` · <span style="color:var(--bad)">${money(at)} atrasado</span>` : ''}</span></div></div>
  <div class="chips" style="padding-top:0">${[
    ['tudo', 'Todas'],
    ['abertas', 'Em aberto'],
    ['atrasada', 'Atrasadas'],
    ['paga', 'Pagas'],
    ['cancelada', 'Canceladas']
  ]
    .map(
      ([k, t]) =>
        `<button class="chip ${fs === k ? 'on' : ''}" style="font-size:12.5px;padding:5px 10px" onclick="st.f.mnSit='${k}';render()">${t} (${cont(k)})</button>`
    )
    .join('')}</div>`;
  if (!l.length)
    return h + empty('money', all.length ? 'Nenhuma mensalidade encontrada.' : 'Nenhuma mensalidade lançada ainda.');
  let g = '';
  l.forEach(m => {
    if (m.competencia !== g) {
      g = m.competencia;
      const n = l.filter(x => x.competencia === g);
      h += `<div class="dgroup">${mesNomeLongo(g)} · ${n.length} · ${money(n.filter(x => x.status !== 'cancelada').reduce((a, x) => a + (x.status === 'paga' ? nv(x.valorPago) : mnTotal(x)), 0))}</div>`;
    }
    h += itemMensal(m);
  });
  return h;
}
function itemMensal(m) {
  const c = cli(m.clienteId),
    s = mnSit(m),
    [sl, sc] = MN_ST[s];
  const sub =
    s === 'paga'
      ? `Pago em ${fdate(m.pagoEm)}${m.formaPag ? ' · ' + formaNome(m.formaPag) : ''}`
      : `Vence ${fdate(m.venc)}${s === 'atrasada' ? ` · <b style="color:var(--bad)">${diasEntre(m.venc, today())} dia(s) de atraso</b>` : ''}`;
  return `<div class="item" onclick="verMensal('${m.id}')"><div class="av" style="border-radius:12px;font-size:11.5px;line-height:1.1;text-align:center">${mesNome(m.competencia).replace('/', '<br>')}</div><div class="b"><div class="t">${esc(c ? c.nome : '(aluno removido)')}</div><div class="s">${esc(m.planoNome || '')}${m.planoNome ? ' · ' : ''}${sub}</div></div><div class="r"><b>${money(s === 'paga' ? m.valorPago : mnTotal(m))}</b><span class="tag ${sc}">${sl}</span></div></div>`;
}
const diasEntre = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);

/* ---- planos ---- */
function vPlanos() {
  const l = planos()
    .slice()
    .sort((a, b) => (b.ativo !== false) - (a.ativo !== false) || nv(a.valor) - nv(b.valor));
  if (!l.length)
    return empty(
      'money',
      'Nenhum plano cadastrado.<div class="hint" style="margin:6px 0 0">Ex.: Mensal musculação, Trimestral, Plano anual.</div>',
      `<br><button class="btn" onclick="formPlano()">Cadastrar plano</button>`
    );
  return l
    .map(p => {
      const n = new Set(
        mensais()
          .filter(m => m.planoId === p.id && m.status !== 'cancelada')
          .map(m => m.clienteId)
      ).size;
      return `<div class="item ${p.ativo === false ? 'cancel' : ''}" onclick="formPlano('${p.id}')"><div class="av" style="border-radius:12px;background:#e8f5e9;color:#2e7d32">💳</div><div class="b"><div class="t">${esc(p.nome)}${p.ativo === false ? ' <span class="tag">inativo</span>' : ''}</div><div class="s">${perNome(p.meses)} · ${n} aluno${n === 1 ? '' : 's'}${p.descricao ? ' · ' + esc(p.descricao) : ''}</div></div><div class="r"><b>${money(p.valor)}</b></div></div>`;
    })
    .join('');
}
function formPlano(id) {
  if (!mnGuard()) return;
  const p = id ? plano(id) : { meses: 1, ativo: true };
  if (!p) return;
  openSheet(
    id ? 'Editar plano' : 'Novo plano',
    `
  <label style="margin-top:0">Nome do plano *</label><input class="in" id="plNome" value="${esc(p.nome)}" placeholder="Ex: Musculação mensal">
  <div class="row"><div><label>Valor (R$) *</label><input class="in" id="plValor" inputmode="decimal" value="${p.valor ? moneyIn(p.valor) : ''}" placeholder="0,00"></div>
  <div><label>Cobrança</label><select class="in" id="plMeses">${PER_PLANO.map(([m, n]) => `<option value="${m}" ${+p.meses === m ? 'selected' : ''}>${n}</option>`).join('')}</select></div></div>
  <div class="hint" style="margin:4px 2px 0">O valor é cobrado uma vez a cada período (ex.: trimestral = 1 cobrança a cada 3 meses).</div>
  <label>Descrição</label><input class="in" id="plDesc" value="${esc(p.descricao || '')}" placeholder="Ex: Musculação + aulas coletivas">
  ${id ? `<label class="check"><input type="checkbox" id="plAtivo" ${p.ativo !== false ? 'checked' : ''}> Ativo (aparece ao lançar mensalidades)</label>` : ''}
  <div class="btns"><button class="btn full" onclick="savePlano('${id || ''}')">${ic('check')}Salvar plano</button>${id ? `<button class="btn ghost full" onclick="delPlano('${id}')">${ic('trash')}Excluir</button>` : ''}</div>`
  );
}
function savePlano(id) {
  if (!formEmpOk()) return;
  const d = {
    nome: val('plNome'),
    valor: nv(val('plValor')),
    meses: +val('plMeses') || 1,
    descricao: val('plDesc'),
    ativo: $('plAtivo') ? $('plAtivo').checked : true
  };
  if (!d.nome) {
    toast('Informe o nome do plano');
    return;
  }
  if (!(d.valor > 0)) {
    toast('Informe o valor do plano');
    return;
  }
  if (planos().some(p => p.id !== id && semAcento(p.nome) === semAcento(d.nome))) {
    toast('Já existe um plano com este nome');
    return;
  }
  db.config.planos = planos();
  if (id) Object.assign(plano(id), d);
  else db.config.planos.push(Object.assign({ id: uid(), criado: Date.now() }, d));
  save();
  closeSheet();
  st.f.mensal = 'planos';
  render();
  toast('Plano salvo');
}
function delPlano(id) {
  const n = mensais().filter(m => m.planoId === id).length;
  askConfirm(
    n
      ? `Este plano aparece em ${n} mensalidade(s), que continuam salvas com o nome do plano. Excluir mesmo assim? (Você também pode só desativá-lo.)`
      : 'Excluir este plano?',
    () => {
      db.config.planos = planos().filter(p => p.id !== id);
      save();
      closeSheet();
      render();
    },
    'Excluir'
  );
}
/* ---- mensalidades do aluno ---- */
function verAlunoMens(cid) {
  const c = cli(cid);
  if (!c) return;
  const l = mensais()
    .filter(m => m.clienteId === cid)
    .sort((a, b) => b.competencia.localeCompare(a.competencia) || b.numero - a.numero);
  const pago = l.filter(m => m.status === 'paga').reduce((a, m) => a + nv(m.valorPago), 0),
    abertas = l.filter(m => ['aberta', 'atrasada'].includes(mnSit(m))),
    deve = abertas.reduce((a, m) => a + mnTotal(m), 0),
    at = l.filter(m => mnSit(m) === 'atrasada').length;
  const ult = l.find(m => m.planoNome);
  openSheet(
    esc(c.nome),
    `<div class="card">
   ${ult ? `<div class="kv"><span>Último plano</span><span>${esc(ult.planoNome)}</span></div>` : ''}
   <div class="kv"><span>Mensalidades</span><span>${l.length} lançada${l.length === 1 ? '' : 's'}</span></div>
   <div class="kv"><span>Total pago</span><span style="color:var(--ok)"><b>${money(pago)}</b></span></div>
   <div class="kv"><span>Em aberto</span><span style="color:${deve ? 'var(--bad)' : 'inherit'}"><b>${money(deve)}</b>${at ? ` · ${at} atrasada${at === 1 ? '' : 's'}` : ''}</span></div></div>
  <h2>Mensalidades</h2>${l.length ? l.map(itemMensal).join('') : '<div class="hint">Nenhuma mensalidade lançada ainda.</div>'}
  <div class="btns">${podeMens() ? `<button class="btn full" onclick="formMensal(null,'${cid}')">${ic('plus')}Lançar mensalidade</button>` : ''}<button class="btn ghost full" onclick="verCliente('${cid}')">Ficha do aluno</button></div>`
  );
}
/* ---- mensalidades: gerar, lançar, receber ---- */
function novaMensal(c, ym, venc, valor, pl) {
  db.config.seqMens = Math.max(+db.config.seqMens || 1, ...mensais().map(m => (+m.numero || 0) + 1));
  const m = {
    id: uid(),
    numero: db.config.seqMens++,
    clienteId: c.id,
    planoId: pl ? pl.id : '',
    planoNome: pl ? pl.nome : '',
    competencia: ym,
    venc: venc || vencDe(ym, 10),
    valor: nv(valor),
    desconto: 0,
    juros: 0,
    status: 'aberta',
    criado: Date.now(),
    por: st.user.nome
  };
  mensais().push(m);
  return m;
}
function formMensal(id, cid) {
  if (!mnGuard()) return;
  const m = id ? mensais().find(x => x.id === id) : null,
    c = cli(m ? m.clienteId : cid);
  const ym = m ? m.competencia : st.mesM || mesAtual();
  openSheet(
    m ? 'Editar mensalidade' : 'Lançar mensalidade',
    `
  <label style="margin-top:0">Aluno *</label>${c ? `<input type="hidden" id="mnCli" value="${c.id}"><div class="card" style="margin:0;padding:10px 14px"><b>${esc(c.nome)}</b></div>` : cliPicker('mnCli', '', null)}
  <div class="row"><div><label>Referente a (mês) *</label><input class="in" type="month" id="mnComp" value="${ym}"></div><div><label>Vencimento *</label><input class="in" type="date" id="mnVenc" value="${m ? m.venc : vencDe(ym, mnUltDia(c))}"></div></div>
  <label>Plano</label><select class="in" id="mnPlano" onchange="mnPlanoUi()"><option value="">Sem plano (valor avulso)</option>${planos()
    .filter(p => p.ativo !== false || (m && p.id === m.planoId))
    .map(
      p =>
        `<option value="${p.id}" ${(m ? m.planoId : mnUltPlano(c)) === p.id ? 'selected' : ''}>${esc(p.nome)} · ${money(p.valor)} (${perNome(p.meses).toLowerCase()})</option>`
    )
    .join('')}</select>
  ${!planos().length && podeMens() ? `<div class="hint" style="margin:4px 2px 0">Nenhum plano cadastrado. <button type="button" class="mutlink" onclick="formPlano()">Cadastrar plano</button></div>` : ''}
  <div class="row"><div><label>Valor (R$) *</label><input class="in" id="mnValor" inputmode="decimal" value="${m ? moneyIn(m.valor) : (p => (p ? moneyIn(p.valor) : ''))(plano(mnUltPlano(c)))}"></div><div><label>Desconto (R$)</label><input class="in" id="mnDesc" inputmode="decimal" value="${m && m.desconto ? moneyIn(m.desconto) : ''}" placeholder="0,00"></div></div>
  <label>Observação</label><input class="in" id="mnObs" value="${esc((m && m.obs) || '')}" placeholder="Ex: Taxa de matrícula, avaliação física…">
  ${
    m
      ? ''
      : `<div class="card" style="margin-top:12px;padding:10px 14px"><b style="font-size:14px">📅 Gerar também os meses seguintes</b>
   <div class="row"><div><label style="margin-top:6px">Quantidade</label><select class="in" id="mnQtd" onchange="mnPrev()">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(n => `<option value="${n}">${n === 1 ? 'Só esta (1)' : n + ' meses'}</option>`).join('')}</select></div>
   <div><label style="margin-top:6px">Uma a cada</label><select class="in" id="mnInt" onchange="mnPrev()">${PER_PLANO.map(([k, l]) => `<option value="${k}" ${k === +((plano(mnUltPlano(c)) || {}).meses || 1) ? 'selected' : ''}>${k === 1 ? '1 mês' : k + ' meses'}</option>`).join('')}</select></div></div>
   <div id="mnPrev" class="hint" style="margin:6px 0 0"></div></div>`
  }
  <div class="btns"><button class="btn full" id="mnSalvar" onclick="saveMensal('${id || ''}')">${ic('check')}Salvar</button></div>`
  );
  if (!m) {
    ['mnComp', 'mnVenc', 'mnValor', 'mnDesc'].forEach(k => $(k) && $(k).addEventListener('input', mnPrev));
    mnPrev();
  }
}
/* lista de meses que serão lançados (pula os que o aluno já tem) */
function mnPlano() {
  const n = +val('mnQtd') || 1,
    int = +val('mnInt') || 1,
    ini = val('mnComp'),
    venc = val('mnVenc'),
    cid = val('mnCli');
  if (!ini || !venc) return [];
  const dia = +venc.slice(8, 10),
    dif = venc.slice(0, 7) > ini ? 1 : 0;
  return Array.from({ length: n }, (_, i) => {
    const ym = mesSoma(ini, i * int),
      v = i ? vencDe(mesSoma(ym, dif), dia) : venc;
    return {
      ym,
      venc: v,
      existe:
        n > 1 && !!cid && mensais().some(x => x.clienteId === cid && x.competencia === ym && x.status !== 'cancelada')
    };
  });
}
function mnPrev() {
  const el = $('mnPrev');
  if (!el) return;
  const l = mnPlano(),
    v = Math.max(0, nv(val('mnValor')) - nv(val('mnDesc'))),
    novos = l.filter(x => !x.existe);
  if (l.length <= 1) {
    el.innerHTML = '';
    $('mnSalvar').innerHTML = ic('check') + 'Salvar';
    return;
  }
  el.innerHTML = `Serão lançadas <b>${novos.length}</b> mensalidade(s), total <b>${money(v * novos.length)}</b>:<div style="margin-top:4px;display:flex;flex-wrap:wrap;gap:4px">${l.map(x => `<span class="tag ${x.existe ? '' : 'pri'}" title="Vence ${fdate(x.venc)}">${mesNome(x.ym)} · ${fdate(x.venc).slice(0, 5)}${x.existe ? ' (já existe)' : ''}</span>`).join('')}</div>${l.some(x => x.existe) ? '<div style="margin-top:4px">Os meses que o aluno já tem são pulados.</div>' : ''}`;
  $('mnSalvar').innerHTML = ic('check') + `Lançar ${novos.length} mensalidade${novos.length === 1 ? '' : 's'}`;
}
function saveMensal(id) {
  if (!formEmpOk()) return;
  const c = cli(val('mnCli'));
  if (!c) {
    toast('Selecione o aluno');
    return;
  }
  const pl = plano(val('mnPlano'));
  const d = {
    competencia: val('mnComp'),
    venc: val('mnVenc'),
    valor: nv(val('mnValor')),
    desconto: nv(val('mnDesc')),
    obs: val('mnObs'),
    planoId: pl ? pl.id : '',
    planoNome: pl ? pl.nome : ''
  };
  if (!d.competencia || !d.venc) {
    toast('Informe o mês e o vencimento');
    return;
  }
  if (!(d.valor > 0)) {
    toast('Informe o valor');
    return;
  }
  if (d.desconto >= d.valor) {
    toast('O desconto não pode ser maior que o valor');
    return;
  }
  if (id) {
    Object.assign(
      mensais().find(x => x.id === id),
      d
    );
    save();
    render();
    verMensal(id);
    toast('Mensalidade salva');
    return;
  }
  const ms = mnPlano().filter(x => !x.existe);
  if (!ms.length) {
    toast('O aluno já tem mensalidade em todos esses meses');
    return;
  }
  const criadas = ms.map(x => {
    const m = novaMensal(c, x.ym, x.venc, d.valor, pl);
    Object.assign(m, { desconto: d.desconto, obs: d.obs });
    return m;
  });
  save();
  render();
  if (criadas.length === 1) {
    verMensal(criadas[0].id);
    toast('Mensalidade lançada');
    return;
  }
  verAlunoMens(c.id);
  toast(
    `${criadas.length} mensalidades lançadas (${mesNome(criadas[0].competencia)} a ${mesNome(criadas[criadas.length - 1].competencia)})`
  );
}
/* sugere plano, valor e dia de vencimento a partir da última mensalidade do aluno */
const mnUlt = c =>
  c
    ? mensais()
        .filter(m => m.clienteId === c.id && m.status !== 'cancelada')
        .sort((a, b) => b.competencia.localeCompare(a.competencia))[0]
    : null;
function mnUltPlano(c) {
  const u = mnUlt(c);
  return u && plano(u.planoId) && plano(u.planoId).ativo !== false ? u.planoId : '';
}
function mnUltDia(c) {
  const u = mnUlt(c);
  return u ? +u.venc.slice(8, 10) : 10;
}
function mnCliUi() {
  const c = cli(val('mnCli'));
  if (!c || !$('mnPlano')) return;
  const pid = mnUltPlano(c);
  if (pid) {
    $('mnPlano').value = pid;
    mnPlanoUi();
  }
  $('mnVenc').value = vencDe(val('mnComp') || mesAtual(), mnUltDia(c));
  mnPrev();
}
function mnPlanoUi() {
  const pl = plano(val('mnPlano'));
  if (pl) {
    $('mnValor').value = moneyIn(pl.valor);
    if ($('mnInt')) $('mnInt').value = String(pl.meses || 1);
  }
  mnPrev();
}
function verMensal(id) {
  const m = mensais().find(x => x.id === id);
  if (!m) return closeSheet();
  const c = cli(m.clienteId),
    s = mnSit(m),
    [sl, sc] = MN_ST[s];
  const msgCob = `Olá ${c ? c.nome.split(' ')[0] : ''}! Passando para lembrar da mensalidade de ${mesNomeLongo(m.competencia)} (${m.planoNome || 'plano'}) no valor de ${money(mnTotal(m))}, com vencimento em ${fdate(m.venc)}.${emp().nome ? ' – ' + emp().nome : ''}`;
  openSheet(
    `Mensalidade nº ${m.numero}`,
    `<div class="card">
   <div class="kv"><span>Aluno</span><span><button class="mutlink" onclick="verAlunoMens('${m.clienteId}')">${esc(c ? c.nome : '—')}</button></span></div>
   <div class="kv"><span>Referente a</span><span>${mesNomeLongo(m.competencia)}</span></div>
   ${m.planoNome ? `<div class="kv"><span>Plano</span><span>${esc(m.planoNome)}</span></div>` : ''}
   <div class="kv"><span>Vencimento</span><span>${fdate(m.venc)}${s === 'atrasada' ? ` · <b style="color:var(--bad)">${diasEntre(m.venc, today())} dia(s) de atraso</b>` : ''}</span></div>
   <div class="kv"><span>Valor</span><span>${money(m.valor)}</span></div>
   ${m.desconto ? `<div class="kv"><span>Desconto</span><span>- ${money(m.desconto)}</span></div>` : ''}${m.juros ? `<div class="kv"><span>Multa / juros</span><span>+ ${money(m.juros)}</span></div>` : ''}
   <div class="kv"><span>Total</span><span><b>${money(mnTotal(m))}</b></span></div>
   <div class="kv"><span>Situação</span><span class="tag ${sc}">${sl}</span></div>
   ${s === 'paga' ? `<div class="kv"><span>Recebido</span><span><b style="color:var(--ok)">${money(m.valorPago)}</b> em ${fdate(m.pagoEm)}</span></div><div class="kv"><span>Forma</span><span>${formaNome(m.formaPag)}</span></div>${m.recebidoPor ? `<div class="kv"><span>Recebido por</span><span>${esc(m.recebidoPor)}</span></div>` : ''}` : ''}
   ${m.obs ? `<div class="kv"><span>Obs.</span><span>${esc(m.obs)}</span></div>` : ''}</div>
  ${typeof nfseBloco === 'function' ? nfseBloco('mens', id) : ''}
  ${podeMens() && ['aberta', 'atrasada'].includes(s) ? `<button class="btn ok w" onclick="receberMensal('${id}')">${ic('money')}Receber mensalidade</button>` : ''}
  <div class="btns">${s === 'paga' ? `<button class="btn sec full" onclick="pdfRecibo('${id}')">📄 Recibo em PDF</button>` : ''}
   ${c && c.telefone && ['aberta', 'atrasada'].includes(s) ? `<a class="btn sec full" target="_blank" rel="noopener" href="${waLink(c.telefone, msgCob)}">${ic('wa')}Cobrar pelo WhatsApp</a>` : ''}
   ${c && c.telefone && s === 'paga' ? `<a class="btn sec full" target="_blank" rel="noopener" href="${waLink(c.telefone, `Olá ${c.nome.split(' ')[0]}! Confirmamos o recebimento da mensalidade de ${mesNomeLongo(m.competencia)} no valor de ${money(m.valorPago)} em ${fdate(m.pagoEm)}. Obrigado!${emp().nome ? ' – ' + emp().nome : ''}`)}">${ic('wa')}Enviar confirmação</a>` : ''}
   ${podeMens() && s !== 'paga' && s !== 'cancelada' ? `<button class="btn sec" onclick="formMensal('${id}')">${ic('edit')}Editar</button><button class="btn ghost" onclick="cancelarMensal('${id}')">Cancelar</button>` : ''}
   ${podeMens() && s === 'paga' ? `<button class="btn ghost full" onclick="estornarMensal('${id}')">↩︎ Estornar recebimento</button>` : ''}
   ${podeMens() && s === 'cancelada' ? `<button class="btn sec" onclick="reabrirMensal('${id}')">Reabrir</button>${pode('excluir') ? `<button class="btn ghost" onclick="delMensal('${id}')">${ic('trash')}Excluir</button>` : ''}` : ''}</div>`
  );
}
function receberMensal(id) {
  if (!mnGuard()) return;
  const m = mensais().find(x => x.id === id);
  if (!m) return;
  const atr = Math.max(0, diasEntre(m.venc, today()));
  openSheet(
    'Receber mensalidade',
    `<div class="card" style="margin-top:0"><div class="kv"><span>Aluno</span><span>${esc(cli(m.clienteId)?.nome || '—')}</span></div><div class="kv"><span>Referente a</span><span>${mesNomeLongo(m.competencia)}</span></div><div class="kv"><span>Valor</span><span><b>${money(m.valor - nv(m.desconto))}</b>${atr ? ` · <span style="color:var(--bad)">${atr} dia(s) de atraso</span>` : ''}</span></div></div>
  <div class="row"><div><label>Desconto (R$)</label><input class="in" id="rmDesc" inputmode="decimal" value="${m.desconto ? moneyIn(m.desconto) : ''}" placeholder="0,00" oninput="rmTotal('${id}')"></div><div><label>Multa / juros (R$)</label><input class="in" id="rmJuros" inputmode="decimal" value="${m.juros ? moneyIn(m.juros) : ''}" placeholder="0,00" oninput="rmTotal('${id}')"></div></div>
  <label>Valor recebido (R$) *</label><input class="in" id="rmValor" inputmode="decimal" value="${moneyIn(mnTotal(m))}" style="font-weight:700;font-size:18px">
  <label>Forma de pagamento *</label><div class="chips" id="rmForma" style="flex-wrap:wrap">${FORMAS_PAG.filter(
    f => f[0] !== 'parcelado'
  )
    .map(
      ([k, l], i) =>
        `<button type="button" class="chip ${i === 1 ? 'on' : ''}" data-k="${k}" onclick="document.querySelectorAll('#rmForma .chip').forEach(b=>b.classList.toggle('on',b===this))">${l}</button>`
    )
    .join('')}</div>
  <label>Data do pagamento</label><input class="in" type="date" id="rmData" value="${today()}">
  <div class="btns"><button class="btn ok full" onclick="confirmarRecebimento('${id}')">${ic('check')}Confirmar recebimento</button><button class="btn sec full" onclick="verMensal('${id}')">Voltar</button></div>`
  );
}
function rmTotal(id) {
  const m = mensais().find(x => x.id === id);
  $('rmValor').value = moneyIn(Math.max(0, nv(m.valor) - nv(val('rmDesc')) + nv(val('rmJuros'))));
}
function confirmarRecebimento(id) {
  if (!formEmpOk()) return;
  const m = mensais().find(x => x.id === id);
  if (!m) return;
  const v = nv(val('rmValor')),
    fp = (document.querySelector('#rmForma .chip.on') || {}).dataset?.k;
  if (!(v > 0)) {
    toast('Informe o valor recebido');
    return;
  }
  if (!fp) {
    toast('Escolha a forma de pagamento');
    return;
  }
  const d = val('rmData') || today();
  if (d > today()) {
    toast('A data do pagamento não pode ser futura');
    return;
  }
  if (m.descontoOrig == null) m.descontoOrig = nv(m.desconto);
  Object.assign(m, {
    desconto: nv(val('rmDesc')),
    juros: nv(val('rmJuros')),
    valorPago: v,
    formaPag: fp,
    pagoEm: d,
    status: 'paga',
    recebidoPor: st.user.nome,
    recebidoEm: Date.now()
  });
  save();
  render();
  verMensal(id);
  toast('Mensalidade recebida · ' + money(v));
}
function estornarMensal(id) {
  askConfirm(
    'Estornar este recebimento? A mensalidade volta a ficar em aberto.',
    () => {
      const m = mensais().find(x => x.id === id);
      Object.assign(m, {
        status: 'aberta',
        valorPago: 0,
        pagoEm: '',
        formaPag: '',
        desconto: nv(m.descontoOrig),
        juros: 0,
        estornadoEm: Date.now(),
        estornadoPor: st.user.nome
      });
      save();
      render();
      verMensal(id);
      toast('Recebimento estornado');
    },
    'Estornar'
  );
}
function cancelarMensal(id) {
  askConfirm(
    'Cancelar esta mensalidade? Ela deixa de ser cobrada.',
    () => {
      const m = mensais().find(x => x.id === id);
      m.status = 'cancelada';
      m.canceladaEm = Date.now();
      save();
      render();
      verMensal(id);
    },
    'Cancelar mensalidade'
  );
}
function reabrirMensal(id) {
  const m = mensais().find(x => x.id === id);
  m.status = 'aberta';
  save();
  render();
  verMensal(id);
}
function delMensal(id) {
  askConfirm(
    'Excluir definitivamente esta mensalidade?',
    () => {
      db.mensalidades = mensais().filter(x => x.id !== id);
      save();
      closeSheet();
      render();
    },
    'Excluir'
  );
}

/* ---- PDFs: recibo e relatório de recebidas ---- */
function pdfCabMens(doc, titulo, sub) {
  const e = emp(),
    M = doc.M,
    W = doc.W,
    larg = W - 2 * M;
  doc.ret(0, doc.H - 84, W, 84, '#3D5AFE');
  const dx = pdfLogoCab(doc, 84);
  doc.texto(M + dx, doc.H - 36, e.nome || 'MEPRO APP', 17, { bold: true, cor: '#ffffff', max: larg - 190 - dx });
  doc.texto(M + dx, doc.H - 52, [docTxt(e), e.telefone].filter(Boolean).join('  ·  '), 8.5, {
    cor: '#e6eaff',
    max: larg - 190 - dx
  });
  doc.texto(M + dx, doc.H - 65, enderecoCompleto(e), 8.5, { cor: '#e6eaff', max: larg - 190 - dx });
  doc.texto(W - M, doc.H - 38, titulo, 15, { bold: true, cor: '#ffffff', align: 'right' });
  doc.texto(W - M, doc.H - 55, sub, 9.5, { cor: '#e6eaff', align: 'right' });
  doc.y = doc.H - 108;
}
function pdfRecibo(id) {
  const m = mensais().find(x => x.id === id);
  if (!m || m.status !== 'paga') return;
  const c = cli(m.clienteId) || { nome: '—' };
  try {
    const doc = criarPDF(),
      M = doc.M,
      W = doc.W,
      larg = W - 2 * M;
    pdfCabMens(doc, 'RECIBO', 'Nº ' + m.numero);
    const txt = `Recebemos de ${c.nome}${c.documento ? ', ' + fmtDoc(c.documento) : ''}, a importância de ${money(m.valorPago)} referente à mensalidade de ${mesNomeLongo(m.competencia)}${m.planoNome ? ' do plano ' + m.planoNome : ''}.`;
    pdfQuebrar(txt, 11.5, larg).forEach(l => {
      doc.texto(M, doc.y - 10, l, 11.5);
      doc.y -= 17;
    });
    doc.y -= 8;
    pdfTabela(
      doc,
      [
        { t: 'Descrição', w: larg - 130 },
        { t: 'Valor', w: 130, align: 'right' }
      ],
      [{ c: ['Mensalidade ' + mesNome(m.competencia) + (m.planoNome ? ' · ' + m.planoNome : ''), money(m.valor)] }]
        .concat(m.desconto ? [{ c: ['Desconto', '- ' + money(m.desconto)] }] : [])
        .concat(m.juros ? [{ c: ['Multa / juros', '+ ' + money(m.juros)] }] : [])
        .concat([{ c: ['TOTAL RECEBIDO', money(m.valorPago)], destaque: true }])
    );
    [
      ['Vencimento', fdate(m.venc)],
      ['Data do pagamento', fdate(m.pagoEm)],
      ['Forma de pagamento', formaNome(m.formaPag)],
      ['Recebido por', m.recebidoPor || '']
    ].forEach(([k, v]) => {
      doc.texto(M, doc.y - 9, k + ':', 9.5, { cor: '#61727c' });
      doc.texto(M + 120, doc.y - 9, v || '—', 9.5);
      doc.y -= 14;
    });
    doc.y -= 70;
    const cw = (larg - 40) / 2,
      x = M + (larg - cw) / 2;
    doc.linha(x, doc.y, x + cw, doc.y, '#16232b', 0.8);
    doc.texto(x + cw / 2, doc.y - 13, emp().nome || 'Assinatura', 9.5, { bold: true, align: 'center' });
    const lim = t =>
      semAcento(t)
        .replace(/[^a-z0-9]+/gi, '-')
        .replace(/^-|-$/g, '');
    entregarArquivo(`Recibo-${m.numero}-${lim(c.nome)}.pdf`, 'application/pdf', doc.finalizar('Recibo ' + m.numero));
  } catch (e) {
    console.error(e);
    toast('Erro ao gerar o PDF');
  }
}
function pdfRecebidas(ym) {
  const l = mensais()
    .filter(m => m.status === 'paga' && (m.pagoEm || '').slice(0, 7) === ym)
    .sort((a, b) => a.pagoEm.localeCompare(b.pagoEm));
  try {
    const doc = criarPDF(),
      larg = doc.W - 2 * doc.M;
    pdfCabMens(doc, 'MENSALIDADES', 'Recebidas em ' + mesNome(ym));
    pdfSecao(
      doc,
      `Recebimentos de ${mesNomeLongo(ym)}`,
      `${l.length} mensalidade(s) · total ${money(l.reduce((a, m) => a + nv(m.valorPago), 0))}`
    );
    pdfTabela(
      doc,
      [
        { t: 'Pagamento', w: 68 },
        { t: 'Aluno', w: larg - 68 - 62 - 90 - 90 },
        { t: 'Referente', w: 62 },
        { t: 'Forma', w: 90 },
        { t: 'Valor', w: 90, align: 'right' }
      ],
      l
        .map(m => ({
          c: [
            fdate(m.pagoEm),
            cli(m.clienteId)?.nome || '—',
            mesNome(m.competencia),
            formaNome(m.formaPag),
            money(m.valorPago)
          ]
        }))
        .concat(
          l.length
            ? [{ c: ['', 'TOTAL', '', '', money(l.reduce((a, m) => a + nv(m.valorPago), 0))], destaque: true }]
            : []
        ),
      { vazio: 'Nenhuma mensalidade recebida neste mês.' }
    );
    const porF = {};
    l.forEach(m => {
      const k = m.formaPag || '_';
      porF[k] = (porF[k] || 0) + nv(m.valorPago);
    });
    if (l.length) {
      pdfSecao(doc, 'Por forma de pagamento');
      pdfTabela(
        doc,
        [
          { t: 'Forma', w: larg - 120 },
          { t: 'Total', w: 120, align: 'right' }
        ],
        Object.entries(porF).map(([k, v]) => ({ c: [k === '_' ? 'Não informada' : formaNome(k), money(v)] }))
      );
    }
    entregarArquivo(
      `Mensalidades-recebidas-${ym}.pdf`,
      'application/pdf',
      doc.finalizar('Mensalidades recebidas ' + ym)
    );
  } catch (e) {
    console.error(e);
    toast('Erro ao gerar o PDF');
  }
}
