/* ---------- AGENDAMENTO ---------- */
function formAgenda(id, pre = {}) {
  if (!recGuard('agenda')) return;
  if (needClient()) return;
  const a = id
    ? db.agendamentos.find(x => x.id === id)
    : Object.assign({ data: today(), hora: '08:00', tipo: '' }, pre);
  let osId = pre.osId || a.osId || '',
    os = osId ? db.servicos.find(x => x.id === osId) : null;
  if (!os && (pre.orcId || a.orcId)) {
    const o2 = osDoOrc(pre.orcId || a.orcId);
    if (o2) {
      os = o2;
      osId = o2.id;
    }
  }
  if (!os && id) {
    const o3 = db.servicos.find(x => x.agendaId === id);
    if (o3) {
      os = o3;
      osId = o3.id;
    }
  }
  openSheet(
    os && !id ? 'Agendar atendimento · Serviço nº ' + os.numero : id ? 'Editar agendamento' : 'Novo agendamento',
    `
  ${os ? `<div class="osorig">🔧 Agendamento vinculado ao serviço nº ${os.numero}${os.orcNumero ? ' (orçamento nº ' + os.orcNumero + ')' : ''} · <span class="tag ${OS_ST[osSit(os)][1]}">${OS_ST[osSit(os)][0]}</span></div>` : ''}
  ${os && osSit(os) === 'pendente' ? '<div class="hint" style="margin:-2px 2px 8px">O agendamento só reserva a data do atendimento. O serviço continua <b>pendente</b> até você tocar em <b>▶ Iniciar atendimento</b>.</div>' : ''}
  <label>${tCli(1)} *</label>${cliPicker('aCli', 'aEq', a.clienteId)}
  <div${eqHide()}><label>${tEq(1)}</label><select class="in" id="aEq">${eqOptions(a.clienteId, a.equipId)}</select></div>
  <div class="row"><div><label>Data *</label><input class="in" type="date" id="aData" value="${a.data}" onchange="aConflUi()"></div><div><label>Horário *</label><input class="in" type="time" id="aHora" value="${a.hora || ''}" onchange="aConflUi()"></div></div>
  <div class="row"><div><label>Duração prevista</label><select class="in" id="aDur" onchange="aConflUi()">${DUR_AG.map(([m, l]) => `<option value="${m}" ${(+a.duracao || 60) === m ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
  <div><label>${ehAcademia() ? 'Professor / personal *' : 'Executor (técnico) *'}</label><select class="in" id="aExec" onchange="aExecUi();aConflUi()">${execOpts(a.executor)}</select></div></div>
  <div id="aExecNovo" style="display:none" class="row"><div><input class="in" id="aExecOutro" placeholder="${recOn('funcionarios') ? 'Nome do novo funcionário' : 'Nome de quem vai executar'}" style="margin-top:6px" oninput="aConflUi()"></div><div style="${recOn('funcionarios') ? '' : 'display:none'}"><input class="in" id="aExecCargo" placeholder="Cargo (ex: Técnico)" style="margin-top:6px"></div></div>
  ${recOn('funcionarios') && !funcionariosExec().length ? `<div class="hint" style="margin:4px 2px 0">Só funcionários cadastrados aparecem aqui. Cadastre em <b>Clientes › Novo › Funcionário</b> ou use “➕ Cadastrar novo funcionário”.</div>` : ''}
  ${!id && recOn('aceite') ? '<div class="hint" style="margin:8px 2px 0">⏳ O agendamento é criado como <b>Pendente</b> e fica assim até ser <b>aceito</b>.</div>' : ''}
  <div id="aConfl"></div>
  ${barbServ() ? agServHtml(a) : `<label>Motivo do atendimento</label>${motivoPicker('aTipo', a.tipo)}`}
  <label>Observações</label><textarea class="in" id="aObs" placeholder="Detalhes do atendimento">${esc(a.obs)}</textarea>
  ${!os && recOn('servicos') ? `<label>Serviço vinculado</label><div id="aOsBox" data-ag="${id || ''}"></div>` : ''}
  <div class="btns"><button class="btn full" onclick="saveAgenda('${id || ''}','${pre.orcId || a.orcId || ''}','${osId}')">${ic('check')}Salvar agendamento</button></div>`
  );
  $('sheet').dataset.agid = id || '';
  aOsUi();
  aExecUi();
  aConflUi();
  if (barbServ()) agServUi();
}
/* ---- barbearia: serviços do catálogo (com preço) no lugar do motivo ---- */
const maoAtivos = () => (db.maoobra || []).filter(m => m.ativo !== false).sort((a, b) => a.nome.localeCompare(b.nome));
function minTempo(t) {
  t = String(t || '')
    .toLowerCase()
    .trim();
  if (/^\d+$/.test(t)) return +t;
  const hh = /(\d+)\s*h\s*(\d{1,2})(?!\d)/.exec(t);
  if (hh) return hh[1] * 60 + +hh[2];
  const h = /(\d+(?:[.,]\d+)?)\s*h/.exec(t),
    m = /(\d+)\s*m/.exec(t);
  return Math.round((h ? parseFloat(h[1].replace(',', '.')) * 60 : 0) + (m ? +m[1] : 0));
}
function agServHtml(a) {
  const sel = new Set((a.servs || []).map(x => x.maoId)),
    l = maoAtivos();
  if (!l.length)
    return `<label>Serviços *</label><div class="hint" style="margin:2px">Nenhum serviço cadastrado. Cadastre em <b>Produtos › Serviços</b> com nome e preço.</div>`;
  return `<label>Serviços *</label><div class="chips" id="aServs" style="margin-top:2px">${l.map(m => `<label class="chip ${sel.has(m.id) ? 'on' : ''}" style="cursor:pointer"><input type="checkbox" value="${m.id}" ${sel.has(m.id) ? 'checked' : ''} style="display:none" onchange="this.parentNode.classList.toggle('on',this.checked);agServUi(1)">${esc(m.nome)} · ${money(m.valor)}</label>`).join('')}</div><div class="hint" id="aServTot" style="margin:4px 2px 0"></div>`;
}
function agServSel() {
  return [...document.querySelectorAll('#aServs input:checked')].map(i => mao(i.value)).filter(Boolean);
}
function agServUi(dur) {
  const el = $('aServTot');
  if (!el) return;
  const l = agServSel(),
    t = l.reduce((s, m) => s + nv(m.valor), 0),
    min = l.reduce((s, m) => s + minTempo(m.tempo), 0);
  el.innerHTML = l.length
    ? `Total: <b>${money(t)}</b>${min ? ' · ⏱ ' + fmtMin(min) : ''}`
    : 'Escolha um ou mais serviços.';
  if (dur && min && $('aDur')) {
    $('aDur').value = (DUR_AG.find(([m]) => m >= min) || DUR_AG[DUR_AG.length - 1])[0];
    aConflUi();
  }
}
const servsItens = l =>
  (l || []).map(x => ({ tipo: 'mao', maoId: x.maoId, desc: x.desc, qtd: 1, valor: nv(x.valor), unidade: 'serv' }));
/* ---- executor do agendamento e conflito de horário ---- */
const DUR_AG = [
  [30, '30 min'],
  [60, '1 hora'],
  [90, '1h30'],
  [120, '2 horas'],
  [180, '3 horas'],
  [240, '4 horas'],
  [480, 'Dia todo (8h)']
];
/* executores = somente cadastros do tipo Funcionário (que podem executar atendimentos) */
function funcionariosExec() {
  return (db.clientes || [])
    .filter(c => ehFunc(c) && c.executor !== false)
    .sort((a, b) => a.nome.localeCompare(b.nome));
}
function executores() {
  if (recOn('funcionarios')) return funcionariosExec().map(c => c.nome);
  /* sem o cadastro de funcionários: proprietário, usuários da empresa e quem já executou */
  const e = emp(),
    l = [];
  const add = n => {
    if (n && !l.some(x => semAcento(x) === semAcento(n))) l.push(n);
  };
  add(e && e.proprietario);
  (root.usuarios || []).filter(u => u.empresaId === empAtual && u.ativo !== false).forEach(u => add(u.nome));
  funcionariosExec().forEach(c => add(c.nome));
  (db.agendamentos || []).forEach(a => add(a.executor));
  return l;
}
function execOpts(sel) {
  if (!recOn('funcionarios')) {
    const l = executores(),
      me = st.user && st.user.nome;
    sel = sel || l.find(x => semAcento(x) === semAcento(me || '')) || '';
    return `<option value="">Selecione…</option>${l.map(n => `<option value="${esc(n)}" ${semAcento(n) === semAcento(sel) ? 'selected' : ''}>${esc(n)}</option>`).join('')}<option value="__novo">Outra pessoa…</option>`;
  }
  const fs = funcionariosExec(),
    me = st.user && st.user.nome;
  sel = sel || (fs.find(c => semAcento(c.nome) === semAcento(me || '')) || {}).nome || '';
  const naLista = sel && fs.some(c => semAcento(c.nome) === semAcento(sel));
  return `<option value="">${fs.length ? 'Selecione o funcionário…' : 'Nenhum funcionário cadastrado'}</option>${fs.map(c => `<option value="${esc(c.nome)}" ${semAcento(c.nome) === semAcento(sel) ? 'selected' : ''}>${esc(c.nome)}${c.cargo ? ' · ' + esc(c.cargo) : ''}</option>`).join('')}${sel && !naLista ? `<option value="${esc(sel)}" selected>${esc(sel)} (não cadastrado)</option>` : ''}<option value="__novo">➕ Cadastrar novo funcionário…</option>`;
}
function aExecUi() {
  const o = $('aExecNovo');
  if (o) o.style.display = val('aExec') === '__novo' ? '' : 'none';
  if (val('aExec') === '__novo') setTimeout(() => $('aExecOutro')?.focus(), 50);
}
function execVal() {
  const v = val('aExec');
  return v === '__novo' ? val('aExecOutro') : v;
}
const mesmoExec = (a, b) => !a || !b || semAcento(a) === semAcento(b);
/* executor pelo id do funcionário (executorId); nome só p/ agendamentos antigos */
function execIdDe(nome) {
  const f = funcionariosExec().find(c => semAcento(c.nome) === semAcento(nome || ''));
  return f ? f.id : '';
}
function execNomeAg(a) {
  if (a && a.executorId) {
    const f = (db.clientes || []).find(c => c.id === a.executorId);
    if (f) return f.nome;
  }
  return (a && a.executor) || '';
}
/* pedido sem preferência aguardando aceite (sem executor): ocupa 1 vaga de qualquer funcionário, não bloqueia todos */
const agPool = a => !!a && !!a.execAuto && !a.executor && !a.executorId;
function bloqueiosExec(cs, ex) {
  const own = cs.filter(x => !agPool(x) && mesmoExec(execNomeAg(x), ex));
  if (own.length) return own;
  const pool = cs.filter(agPool);
  if (!pool.length || !ex) return [];
  const outros = funcionariosExec().filter(
    f => semAcento(f.nome) !== semAcento(ex) && !cs.some(x => !agPool(x) && mesmoExec(execNomeAg(x), f.nome))
  ).length;
  return outros >= pool.length ? [] : pool;
}
function execRenomear(fid, velho, novo) {
  let n = 0;
  (db.agendamentos || []).forEach(a => {
    if (a.executorId === fid || (!a.executorId && a.executor && semAcento(a.executor) === semAcento(velho))) {
      a.executor = novo;
      a.executorId = fid;
      n++;
    }
  });
  return n;
}
function conflitosAgenda(d, id) {
  const ini = d.hora ? msHora(d.data, d.hora) : null,
    fim = ini !== null ? ini + (+d.duracao || 60) * 60000 : null;
  return (db.agendamentos || []).filter(
    a =>
      a.id !== id &&
      a.status === 'agendado' &&
      a.data === d.data &&
      (() => {
        if (!d.hora || !a.hora) return true;
        const i2 = msHora(a.data, a.hora),
          f2 = i2 + (+a.duracao || 60) * 60000;
        return ini < f2 && i2 < fim;
      })()
  );
}
function aConflUi() {
  const el = $('aConfl');
  if (!el) return;
  const d = { data: val('aData'), hora: val('aHora'), duracao: +val('aDur') || 60 },
    ex = execVal(),
    id = ($('aConfl').closest('#sheet') && $('sheet').dataset.agid) || '';
  if (!d.data || !d.hora) {
    el.innerHTML = '';
    return;
  }
  const cs = conflitosAgenda(d, id);
  if (!cs.length) {
    el.innerHTML = `<div class="hint" style="margin:4px 2px 8px;color:var(--ok)">✓ Horário livre${ex ? ' para ' + esc(ex) : ''}.</div>`;
    return;
  }
  const bl = bloqueiosExec(cs, ex),
    ok = cs.filter(a => !bl.includes(a));
  const li = a => {
    const c = cli(a.clienteId);
    return `<div>• ${a.hora || '--:--'}${a.duracao ? ' (' + fmtMin(a.duracao) + ')' : ''} – ${esc(c ? c.nome : 'cliente')} · 👷 ${esc(execNomeAg(a) || (agPool(a) ? 'sem preferência (definir no aceite)' : 'executor não definido'))}${agAceito(a) ? ' · ✓ aceito' : ' · ⏳ pendente'}</div>`;
  };
  el.innerHTML =
    (bl.length
      ? `<div class="conflbox bad"><b>⛔ Conflito de horário</b>${ex ? ` – ${esc(ex)} já tem atendimento nesse horário` : ''}:${bl.map(li).join('')}<div style="margin-top:4px">Escolha outro horário ou outro executor.</div></div>`
      : '') +
    (ok.length
      ? `<div class="conflbox"><b>ℹ️ Outros atendimentos no mesmo horário</b> (com outro executor – permitido):${ok.map(li).join('')}</div>`
      : '');
}
/* serviços em aberto do cliente que podem ser vinculados ao agendamento */
function osLivresCliente(cid, agId) {
  return db.servicos
    .filter(
      s =>
        s.clienteId === cid &&
        ['pendente', 'andamento'].includes(osSit(s)) &&
        (() => {
          const ag = agendaDaOS(s);
          return !ag || ag.id === agId;
        })()
    )
    .sort((a, b) => (b.numero || 0) - (a.numero || 0));
}
function aOsUi() {
  const box = $('aOsBox');
  if (!box) return;
  const cid = val('aCli');
  if (!cid) {
    box.innerHTML = '<div class="hint" style="margin:0 2px 8px">Selecione o cliente para verificar os serviços.</div>';
    return;
  }
  const l = osLivresCliente(cid, box.dataset.ag),
    prox = Math.max(+db.config.seqOS || 1, ...db.servicos.map(x => (+x.numero || 0) + 1));
  box.innerHTML =
    (l.length
      ? `<div class="osaviso">⚠️ Este cliente já tem ${l.length === 1 ? 'um serviço em aberto' : l.length + ' serviços em aberto'}. Escolha se o agendamento é para ${l.length === 1 ? 'ele' : 'um deles'} ou para um serviço novo.</div>`
      : '') +
    `<select class="in" id="aOsSel" onchange="aOsInfo()">${l.map(s => `<option value="${s.id}">🔧 Serviço nº ${s.numero} · ${esc(s.tipo || '')} · ${OS_ST[osSit(s)][0]}</option>`).join('')}<option value="">➕ Criar novo serviço (nº ${prox}) vinculado a este agendamento</option></select><div id="aOsInfo" class="hint" style="margin:4px 2px 8px"></div>`;
  aOsInfo();
}
function aOsInfo() {
  const el = $('aOsInfo');
  if (!el) return;
  const v = val('aOsSel'),
    s = v && db.servicos.find(x => x.id === v);
  el.innerHTML = s
    ? `Será vinculado ao <b>serviço nº ${s.numero}</b> (${OS_ST[osSit(s)][0].toLowerCase()}${s.dataInicio && osSit(s) === 'andamento' ? ', iniciado em ' + fdate(s.dataInicio) : ''}). <button type="button" class="mutlink" onclick="verServico('${s.id}')">ver serviço</button>`
    : 'Ao salvar, o app cria um <b>serviço pendente</b> com o cliente, ' +
      tEq() +
      ' e tipo deste agendamento. Ele fica pendente até você iniciar o atendimento.';
}
function saveAgenda(id, orcId, osId) {
  if (!formEmpOk()) return;
  const d = {
    clienteId: val('aCli'),
    equipId: val('aEq'),
    data: val('aData'),
    hora: val('aHora'),
    tipo: val('aTipo'),
    obs: val('aObs'),
    duracao: +val('aDur') || 60,
    executor: execVal().trim()
  };
  if (!d.clienteId || !d.data) {
    toast('Selecione cliente e data');
    return;
  }
  if (barbServ()) {
    const l = agServSel();
    if (!l.length) {
      toast(maoAtivos().length ? 'Escolha o serviço do atendimento' : 'Cadastre os serviços em Produtos › Serviços');
      return;
    }
    d.servs = l.map(m => ({ maoId: m.id, desc: m.nome, valor: nv(m.valor) }));
    d.valor = d.servs.reduce((s, x) => s + x.valor, 0);
    d.tipo = l.map(m => m.nome).join(' + ');
  } else {
    const er = motivoOk('aTipo', $('aTipo').closest('.cpick').dataset.orig);
    if (er) {
      toast(er);
      $('aTipo').focus();
      return;
    }
    d.tipo = val('aTipo');
  }
  if (!d.hora) {
    toast('Informe o horário do atendimento');
    $('aHora').focus();
    return;
  }
  if (!d.executor) {
    toast(
      val('aExec') === '__novo'
        ? 'Informe o nome do novo funcionário'
        : 'Selecione o funcionário que vai executar o atendimento'
    );
    (val('aExec') === '__novo' ? $('aExecOutro') : $('aExec')).focus();
    return;
  }
  const novoFunc =
    recOn('funcionarios') &&
    val('aExec') === '__novo' &&
    !funcionariosExec().some(c => semAcento(c.nome) === semAcento(d.executor));
  {
    const bl = bloqueiosExec(conflitosAgenda(d, id), d.executor);
    if (bl.length && agPool(bl[0])) {
      aConflUi();
      toast(
        `Sem vaga às ${d.hora}: há pedido(s) do WhatsApp sem preferência de profissional ocupando os outros funcionários. Aceite/defina esses pedidos antes ou escolha outro horário.`
      );
      return;
    }
    if (bl.length) {
      const a = bl[0],
        c = cli(a.clienteId);
      aConflUi();
      toast(
        `Conflito: ${d.executor} já tem atendimento às ${a.hora || '--:--'} (${c ? c.nome : 'cliente'}). Escolha outro horário ou outro executor.`
      );
      return;
    }
  }
  if (novoFunc) {
    const ex = db.clientes.find(c => semAcento(c.nome) === semAcento(d.executor));
    if (ex) {
      ex.tipoCad = 'funcionario';
      ex.executor = true;
      if (!ex.cargo) ex.cargo = val('aExecCargo');
    } else
      db.clientes.push({
        id: uid(),
        empresaId: empAtual,
        nome: d.executor,
        tipoCad: 'funcionario',
        cargo: val('aExecCargo'),
        executor: true,
        telefone: '',
        email: '',
        documento: '',
        obs: '',
        equipamentos: [],
        criado: Date.now()
      });
  }
  d.executorId = execIdDe(d.executor);
  if (orcId) d.orcId = orcId;
  let criado = null;
  if (!osId && $('aOsSel')) {
    const v = val('aOsSel');
    if (v) osId = v;
    else {
      const o = orcId ? db.orcamentos.find(x => x.id === orcId) : null;
      if (o && o.status === 'aprovado' && !osDoOrc(o.id)) criado = gerarOSdoOrc(o);
      else {
        criado = {
          id: uid(),
          numero: proxNumOS(),
          criado: Date.now(),
          por: st.user.nome,
          status: 'pendente',
          tecnico: d.executor,
          clienteId: d.clienteId,
          equipId: d.equipId,
          equipIds: d.equipId ? [d.equipId] : [],
          tipo: d.tipo,
          descricao: d.obs || '',
          valor: d.valor || 0,
          ...(d.servs ? { itens: servsItens(d.servs) } : {}),
          data: '',
          dataInicio: '',
          pago: false
        };
        if (orcId) criado.orcId = orcId;
        db.servicos.push(criado);
      }
      osId = criado.id;
    }
  }
  if (osId) d.osId = osId;
  {
    const o = osId && db.servicos.find(x => x.id === osId);
    if (o && !o.tecnico && d.executor) o.tecnico = d.executor;
  }
  if (id) {
    Object.assign(
      db.agendamentos.find(x => x.id === id),
      d
    );
  } else {
    const a = Object.assign(
      { id: uid(), status: 'agendado', aceito: !recOn('aceite'), criado: Date.now(), por: st.user.nome },
      d
    );
    db.agendamentos.push(a);
    id = a.id;
  }
  let msg = agAceito(db.agendamentos.find(x => x.id === id))
    ? 'Agendamento salvo'
    : 'Agendamento criado · pendente até ser aceito';
  const os = osId ? db.servicos.find(x => x.id === osId) : null;
  if (os) {
    os.agendaId = id;
    if (osSit(os) === 'pendente') {
      os.inicioAgendado = d.data + (d.hora ? ' ' + d.hora : '');
      msg = criado
        ? `Agendamento salvo · serviço nº ${os.numero} criado e vinculado (pendente até iniciar o atendimento)`
        : `Atendimento do serviço nº ${os.numero} agendado para ${fdate(d.data)}${d.hora ? ' às ' + d.hora : ''} · o serviço continua pendente até você iniciar`;
    } else msg = `Agendamento salvo · vinculado ao serviço nº ${os.numero}`;
  }
  if (novoFunc) msg += ` · funcionário ${d.executor} cadastrado`;
  save();
  render();
  verAgenda(id);
  toast(msg);
}
/* aceite: agendamentos novos nascem pendentes (aceito:false); antigos, sem o campo, contam como aceitos */
const agAceito = a => !!a && (a.aceito !== false || !recOn('aceite'));
const agPendente = a => !!a && a.status === 'agendado' && !agAceito(a);
function aceitarAgenda(id) {
  const a = db.agendamentos.find(x => x.id === id);
  if (!a) return;
  if ((a.execAuto || !execNomeAg(a)) && funcionariosExec().length)
    return aceitarComExec(id); /* cliente sem preferência: quem aceita escolhe o executor */
  const bl = conflitosAgenda(a, id).filter(x => agAceito(x) && mesmoExec(execNomeAg(x), execNomeAg(a)));
  if (bl.length) {
    const c = cli(bl[0].clienteId);
    toast(
      `Não é possível aceitar: ${a.executor} já tem atendimento aceito às ${bl[0].hora || '--:--'} (${c ? c.nome : 'cliente'}). Edite o horário ou o executor.`
    );
    return;
  }
  const ex = execNomeAg(a),
    c = cli(a.clienteId),
    qd = `${fdate(a.data)}${a.hora ? ' às ' + a.hora : ''}`;
  const msg = ex
    ? `⚠️ Atenção: este agendamento é para o profissional ${ex} (${c ? c.nome : 'cliente'}, ${qd})${a.execAuto ? '. O cliente não tinha preferência e o robô escolheu o primeiro livre' : ''}. Confirma o aceite para ${ex}?`
    : `⚠️ Este agendamento está sem profissional definido (${qd}). Aceitar mesmo assim?`;
  askConfirm(
    msg,
    () => {
      a.aceito = true;
      a.aceitoEm = Date.now();
      a.aceitoPor = st.user.nome;
      save();
      render();
      verAgenda(id);
      toast(ex ? `Agendamento aceito para ${ex}` : 'Agendamento aceito');
      avisarRobo(a);
    },
    ex ? 'Aceitar para ' + ex.split(' ')[0] : 'Aceitar'
  );
}
/* aceite obrigando a escolher o executor (cliente sem preferência ou agendamento sem profissional) */
function aceitarComExec(id) {
  const a = db.agendamentos.find(x => x.id === id);
  if (!a) return;
  const c = cli(a.clienteId),
    qd = `${fdate(a.data)}${a.hora ? ' às ' + a.hora : ''}`;
  const cs = conflitosAgenda(a, id).filter(agAceito),
    fs = funcionariosExec().map(f => ({ f, oc: cs.find(x => mesmoExec(execNomeAg(x), f.nome)) }));
  const livres = fs.filter(x => !x.oc).length;
  openSheet(
    'Quem vai executar?',
    `<div class="osaviso">⚠️ ${a.execAuto ? 'O cliente <b>não escolheu barbeiro</b> (sem preferência)' : 'Este agendamento está <b>sem profissional</b>'}. Escolha quem vai executar para aceitar.</div>
   <div class="kv"><span>Cliente</span><span>${esc(c ? c.nome : 'cliente')}</span></div><div class="kv"><span>Quando</span><span>${qd}${a.duracao ? ' · ' + fmtMin(a.duracao) : ''}</span></div><div class="kv"><span>Serviço</span><span>${esc(a.tipo || 'Atendimento')}</span></div>
   <label>Profissional que vai executar *</label><select class="in" id="acExec"><option value="">Selecione o profissional…</option>${fs.map(({ f, oc }) => `<option value="${f.id}" ${oc ? 'disabled' : ''}>${esc(f.nome)}${f.cargo ? ' · ' + esc(f.cargo) : ''}${oc ? ` — ocupado às ${oc.hora || '--:--'}` : ''}</option>`).join('')}</select>
   ${livres ? '' : '<div class="hint" style="color:var(--bad)">Nenhum profissional livre nesse horário. Edite o horário do agendamento.</div>'}
   <div class="btns"><button class="btn ok full" onclick="aceitarComExecOk('${id}')" ${livres ? '' : 'disabled'}>${ic('check')}Aceitar agendamento</button><button class="btn sec full" onclick="verAgenda('${id}')">Voltar</button></div>`
  );
}
function aceitarComExecOk(id) {
  const a = db.agendamentos.find(x => x.id === id);
  if (!a) return;
  const fid = val('acExec'),
    f = funcionariosExec().find(x => x.id === fid);
  if (!f) {
    toast('Escolha quem vai executar o atendimento');
    $('acExec').focus();
    return;
  }
  const bl = conflitosAgenda(a, id).filter(x => agAceito(x) && mesmoExec(execNomeAg(x), f.nome));
  if (bl.length) {
    const c = cli(bl[0].clienteId);
    toast(
      `${f.nome} já tem atendimento aceito às ${bl[0].hora || '--:--'} (${c ? c.nome : 'cliente'}). Escolha outro profissional.`
    );
    return;
  }
  Object.assign(a, {
    executor: f.nome,
    executorId: f.id,
    execDefPor: st.user.nome,
    aceito: true,
    aceitoEm: Date.now(),
    aceitoPor: st.user.nome
  });
  save();
  render();
  verAgenda(id);
  toast(`Agendamento aceito para ${f.nome}`);
  avisarRobo(a);
}
const confirmarAgenda = aceitarAgenda;
function verAgenda(id) {
  const a = db.agendamentos.find(x => x.id === id);
  if (!a) return closeSheet();
  const c = cli(a.clienteId);
  const e = equip(c, a.equipId);
  const msg = `Olá ${c ? c.nome.split(' ')[0] : ''}! Confirmando seu atendimento${a.tipo ? ' (' + a.tipo.toLowerCase() + ')' : ''}${e ? ' do ' + equipName(e) : ''} no dia ${fdate(a.data)}${a.hora ? ' às ' + a.hora : ''}.${emp().nome ? ' – ' + emp().nome : ''}`;
  const osV = a.osId ? db.servicos.find(x => x.id === a.osId) : null;
  openSheet(
    'Agendamento' + (osV ? ' · Serviço nº ' + osV.numero : ''),
    `
  ${osV ? `<div class="osorig" onclick="verServico('${osV.id}')" style="cursor:pointer">🔧 Serviço nº ${osV.numero} vinculado a este agendamento${osV.orcNumero ? ' (orçamento nº ' + osV.orcNumero + ')' : ''}<span style="float:right">ver ›</span></div>` : ''}
  ${agPendente(a) ? `<div class="osaviso">⏳ Este agendamento está <b>pendente</b>${execNomeAg(a) ? ` para o profissional <b>${esc(execNomeAg(a))}</b>${a.execAuto ? ' (escolhido pelo robô: cliente sem preferência)' : ''}` : agPool(a) ? ' · cliente <b>sem preferência</b> de profissional: escolha quem vai executar ao aceitar' : ''}. Aceite para liberar o início do atendimento.</div><button class="btn ok w" style="margin-bottom:10px" onclick="aceitarAgenda('${a.id}')">${ic('check')}Aceitar agendamento</button>` : ''}
  ${osV && a.status === 'agendado' && !agPendente(a) && osSit(osV) === 'pendente' && pode('servicos') ? `<button class="btn w" style="margin-bottom:10px" onclick="iniciarOS('${osV.id}')">▶ Iniciar atendimento do serviço nº ${osV.numero}</button>` : ''}
  <div class="card">
   ${(() => {
     const os = a.osId ? db.servicos.find(x => x.id === a.osId) : null;
     return os
       ? `<div class="kv"><span>Serviço</span><span><button class="mutlink" onclick="verServico('${os.id}')">Serviço nº ${os.numero}</button> <span class="tag ${OS_ST[osSit(os)][1]}">${OS_ST[osSit(os)][0]}</span></span></div>`
       : '';
   })()}
   <div class="kv"><span>${tCli(1)}</span><span><button class="mutlink" onclick="verCliente('${a.clienteId}')">${esc(c ? c.nome : '—')}</button></span></div>
   ${a.origem === 'whatsapp' ? `<div class="kv"><span>Origem</span><span>${tagBot(a)} solicitado pelo cliente${a.criado ? ' em ' + new Date(a.criado).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : ''}</span></div>` : ''}
   ${a.status === 'cancelado' && a.canceladoPor === 'cliente' ? `<div class="kv"><span>Cancelamento</span><span>❌ pelo cliente${a.origem === 'whatsapp' ? ' no WhatsApp' : ''}${a.canceladoEm ? ' em ' + new Date(a.canceladoEm).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : ''}</span></div><div class="kv"><span>Justificativa</span><span>${a.motivoCancel ? '💬 ' + esc(a.motivoCancel) : '<span style="color:var(--mut)">não informada</span>'}</span></div>` : ''}
   <div class="kv"><span>Data</span><span>${dayLabel(a.data)}${a.data !== today() && !dayLabel(a.data).includes('/') ? ' (' + fdate(a.data) + ')' : ''}${a.hora ? ' · ' + a.hora : ''}</span></div>
   <div class="kv"><span>${a.servs ? 'Serviços' : 'Tipo'}</span><span>${esc(a.tipo)}</span></div>
   ${a.servs && a.valor ? `<div class="kv"><span>Valor</span><span><b>${money(a.valor)}</b></span></div>` : ''}
   ${a.executor ? `<div class="kv"><span>Executor</span><span>👷 ${esc(a.executor)}${a.duracao ? ' · ' + fmtMin(a.duracao) : ''}</span></div>` : ''}
   ${recOn('aceite') ? '' : '<!--'}<div class="kv"><span>Aceite</span><span>${agAceito(a) ? `<span class="tag ok">✓ Aceito</span>${a.aceitoEm ? `<div class="hint" style="margin:2px 0 0;text-align:right">${new Date(a.aceitoEm).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}${a.aceitoPor ? ' · ' + esc(a.aceitoPor) : ''}</div>` : ''}` : a.status === 'agendado' ? '<span class="tag warn">⏳ Aguardando aceite</span>' : '<span class="tag">Não aceito</span>'}</span></div>${recOn('aceite') ? '' : '-->'}
   ${e ? `<div class="kv"><span>${tEq(1)}</span><span>${esc(equipName(e))}</span></div>` : ''}
   ${c && enderecoCompleto(c) ? `<div class="kv"><span>Endereço</span><span>${esc(enderecoCompleto(c))}</span></div>` : ''}
   ${a.obs ? `<div class="kv"><span>Obs.</span><span>${esc(a.obs)}</span></div>` : ''}
   <div class="kv"><span>Status</span><span>${agPendente(a) ? '<span class="tag warn">⏳ Pendente</span>' : a.status === 'agendado' ? (atrasoAgenda(a) ? `<span class="tag bad">⏰ Atrasado há ${textoAtraso(atrasoAgenda(a))}</span>` : alvoAgenda(a) ? `<span style="text-align:right"><span class="tag pri">Agendado · faltam</span>${htmlCron(a)}</span>` : '<span class="tag pri">Agendado</span>') : a.status === 'concluido' ? '<span class="tag ok">Concluído</span>' : '<span class="tag">Cancelado</span>'}</span></div>
  </div>
  ${
    a.status === 'agendado'
      ? `${(osV && osSit(osV) === 'pendente') || agPendente(a) ? '' : `<button class="btn ok w" onclick="concluirAgenda('${id}')">${ic('check')}${a.osId ? 'Concluir e finalizar o serviço' : 'Concluir e registrar serviço'}</button>`}
  <div class="btns">${c && c.telefone ? `<a class="btn sec full" target="_blank" rel="noopener" href="${waLink(c.telefone, msg)}">${ic('wa')}Confirmar pelo WhatsApp</a>` : ''}
  ${c && enderecoCompleto(c) ? `<a class="btn sec full" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(enderecoCompleto(c))}">Abrir no mapa</a>` : ''}
  <button class="btn sec" onclick="formAgenda('${id}')">${ic('edit')}Editar</button><button class="btn ghost" onclick="cancelAgenda('${id}')">Cancelar</button></div>`
      : `<div class="btns"><button class="btn sec" onclick="reabrirAgenda('${id}')">Reabrir</button><button class="btn ghost" onclick="delAgenda('${id}')">${ic('trash')}Excluir</button></div>`
  }`
  );
}
function concluirAgenda(id) {
  const a = db.agendamentos.find(x => x.id === id);
  const o = a.orcId ? db.orcamentos.find(x => x.id === a.orcId) : null;
  {
    const os = (a.osId && db.servicos.find(x => x.id === a.osId)) || (a.orcId && osDoOrc(a.orcId));
    if (os && !osFeita(os))
      return formServico(os.id, {
        finalizar: true,
        agendaId: id,
        dataInicio: os.dataInicio || (a.data && a.data < today() ? a.data : today())
      });
  }
  formServico(null, {
    status: 'pendente',
    clienteId: a.clienteId,
    equipId: a.equipId,
    tipo: a.tipo,
    dataInicio: a.data && a.data < today() ? a.data : today(),
    data: today(),
    agendaId: id,
    orcId: a.orcId,
    valor: o ? orcTotal(o) : a.valor || '',
    formaPag: (o && o.formaPag) || '',
    parcelas: (o && o.parcelas) || 2,
    itens: o ? JSON.parse(JSON.stringify(o.itens || [])) : a.servs ? servsItens(a.servs) : undefined,
    desconto: o ? Number(o.desconto) || 0 : 0,
    orcNumero: o ? o.numero : undefined,
    descricao: o ? '' : a.obs || ''
  });
}
function cancelAgenda(id) {
  askConfirm(
    'Cancelar este agendamento?',
    () => {
      const a = db.agendamentos.find(x => x.id === id);
      Object.assign(a, { status: 'cancelado', canceladoPor: 'empresa', canceladoEm: Date.now() });
      save();
      render();
      verAgenda(id);
      avisarRobo(a);
    },
    'Cancelar agendamento'
  );
}
/* agendamento do robô aceito/cancelado no MEPRO APP: pede ao robô para avisar o cliente na hora (o robô também confere a cada 5 min) */
function avisarRobo(a) {
  if (!a || a.origem !== 'whatsapp' || !recOn('whatsbot')) return;
  const e = empAtual;
  const go = () =>
    fetch(BOT_URL + '/avisos/agora', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ empresa: e })
    }).catch(() => {});
  setTimeout(go, 2500);
  setTimeout(go, 10000);
  if (a.botWa) toast('📲 O cliente será avisado no WhatsApp em instantes');
}
function reabrirAgenda(id) {
  db.agendamentos.find(x => x.id === id).status = 'agendado';
  save();
  render();
  verAgenda(id);
}
function delAgenda(id) {
  askConfirm(
    'Excluir este agendamento?',
    () => {
      db.agendamentos = db.agendamentos.filter(x => x.id !== id);
      save();
      closeSheet();
      render();
    },
    'Excluir'
  );
}
