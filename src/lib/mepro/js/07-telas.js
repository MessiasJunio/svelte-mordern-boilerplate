/* ================= TELAS ================= */
function vSemEmpresa() {
  if (!isMaster())
    return empty(
      'users',
      'Sua empresa não foi encontrada. Fale com o administrador.',
      `<br><button class="btn" onclick="logout()">Sair</button>`
    );
  return (
    cardMigracao() +
    `<div class="card"><b>Bem-vindo, ${esc(st.user.nome)}!</b><div class="hint" style="font-size:14px;margin-top:4px">Cadastre a primeira empresa para começar. Você poderá cadastrar outras empresas depois e alternar entre elas tocando no nome da empresa no topo da tela.</div>
  <button class="btn w" style="margin-top:12px" onclick="formEmpresa()">${ic('plus')}Cadastrar empresa</button></div>`
  );
}
/* logo da empresa selecionada no cabeçalho (ao lado do nome); sem logo, mantém o símbolo do MEPRO APP */
function hdrLogo() {
  const box = $('hlogo'),
    im = $('hlogoImg');
  if (!box || !im) return;
  const e = empAtual && acessoLiberado() ? emp() : null;
  if (!e || !e.logo) {
    box.classList.remove('emp');
    im.style.backgroundImage = '';
    im.removeAttribute('aria-label');
    return;
  }
  const r = e.logoW && e.logoH ? e.logoW / e.logoH : 1,
    w = Math.round(Math.max(38, Math.min(92, 38 * r)));
  im.style.width = w + 'px';
  im.style.backgroundImage = `url("${e.logo}")`;
  im.setAttribute('aria-label', 'Logo ' + (e.nome || ''));
  box.classList.add('emp');
}
function vInicio() {
  const t = today();
  const m = manutencoes();
  const hoje = db.agendamentos
    .filter(a => a.data === t && a.status === 'agendado')
    .sort((a, b) => (a.hora || '').localeCompare(b.hora || ''));
  const atras = m.filter(x => x.status === 'atrasada' && !x.agendado).length;
  const prox = m.filter(x => x.status === 'proxima' && !x.agendado).length;
  const pend = db.orcamentos.filter(o => o.status === 'pendente').length;
  const mes = t.slice(0, 7);
  const fat = servsFeitos()
    .filter(s => s.data.startsWith(mes))
    .reduce((a, s) => a + (Number(s.valor) || 0), 0);
  const receber = servsFeitos()
    .filter(s => !s.pago)
    .reduce((a, s) => a + svAberto(s), 0);
  let h = '';
  h += cardMigracao();
  if (!isMaster()) {
    const li = licInfo(emp());
    if (li.status === 'ativa' && li.dias <= 15)
      h += `<div class="warnbar">🔑 A licença desta empresa vence ${li.dias === 0 ? '<b>hoje</b>' : `em <b>${li.dias} dia${li.dias === 1 ? '' : 's'}</b>`} (${fdate(li.ate)}). Procure o suporte do aplicativo para renovar e evitar o bloqueio.${isGestor() ? ' <button class="mutlink" onclick="openSettings()">Ver contato</button>' : ''}</div>`;
  }
  if (!storageOk)
    h += `<div class="warnbar">Este navegador não está permitindo salvar dados. Use o backup em Configurações para não perder informações.</div>`;
  if (ehAcademia()) return h + vInicioAcad();
  if (ehTransporte()) return h + vInicioTransp();
  if (!db.clientes.length)
    h += `<div class="card"><b>Bem-vindo ao MEPRO APP!</b><div class="hint" style="font-size:14px;margin-top:4px">Comece cadastrando seu primeiro cliente, ou carregue dados de exemplo para conhecer o app.</div><div class="btns"><button class="btn" onclick="formCliente()">Cadastrar cliente</button>${isMaster() ? '<button class="btn sec" onclick="loadSample()">Dados de exemplo</button>' : ''}</div></div>`;
  {
    const est = recOn('produtos') ? (db.produtos || []).filter(p => estSit(p) === 'zero' || estSit(p) === 'baixo') : [];
    if (est.length)
      h += `<div class="estalerta" onclick="st.f.produtos='alerta';go('produtos')"><div class="ei">📦</div><div class="b"><b>${est.length} produto${est.length === 1 ? ' precisa' : 's precisam'} de reposição</b><div class="hint" style="margin:0">Toque para ver os produtos com estoque baixo ou zerado</div></div><span class="ev">ver ›</span></div>`;
  }
  {
    const qb = [
      ['clientes', `<button onclick="formCliente()">${ic('users')}Cliente</button>`],
      ['orcamentos', `<button onclick="formOrc()">${ic('doc')}Orçamento</button>`],
      ['agenda', `<button onclick="formAgenda()">${ic('cal')}Agendar</button>`],
      ['servicos', `<button onclick="formServico()">${ic('tool')}Serviço</button>`],
      ['produtos', `<button onclick="go('produtos')">${ic('box')}Produtos</button>`],
      ['motivos', `<button onclick="abrirMotivos()">${ic('lista')}Motivos</button>`]
    ].filter(x => recOn(x[0]));
    if (qb.length)
      h += `<div class="quick" style="grid-template-columns:repeat(${qb.length === 4 ? 2 : Math.min(qb.length, 3)},1fr)">${qb.map(x => x[1]).join('')}</div>`;
  }
  h += `<div class="stats">
   ${
     ehAcademia() && recOn('mensal')
       ? (() => {
           const at = mensais().filter(x => mnSit(x) === 'atrasada'),
             ab = mensais().filter(x => x.competencia === mesAtual() && mnSit(x) === 'aberta');
           return `<div class="stat ${at.length ? 'bad' : ''}" onclick="st.f.mensal='atrasadas';go('mensal')"><div class="n">${at.length}</div><div class="l">Mensalidades atrasadas</div></div>
   <div class="stat ${ab.length ? 'warn' : ''}" onclick="st.mesM=mesAtual();st.f.mensal='receber';go('mensal')"><div class="n">${ab.length}</div><div class="l">A receber no mês</div></div>`;
         })()
       : ''
   }
   ${
     recOn('manut') && !ehAcademia()
       ? `<div class="stat ${atras ? 'bad' : ''}" onclick="st.f.manut='atrasada';go('manut')"><div class="n">${atras}</div><div class="l">Manutenções atrasadas</div></div>
   <div class="stat ${prox ? 'warn' : ''}" onclick="st.f.manut='proxima';go('manut')"><div class="n">${prox}</div><div class="l">Vencem em 30 dias</div></div>`
       : ''
   }
   ${recOn('orcamentos') ? `<div class="stat" onclick="st.f.orcamentos='pendente';go('orcamentos')"><div class="n">${pend}</div><div class="l">Orçamentos pendentes</div></div>` : ''}
   ${pode('financeiro') && recOn('relatorios') ? `<div class="stat ok" onclick="go('relatorios')"><div class="n" style="font-size:19px;padding:3px 0 2px">${money(fat)}</div><div class="l">Serviços no mês</div></div>` : !recOn('agenda') ? '' : `<div class="stat" onclick="go('agenda')"><div class="n">${db.agendamentos.filter(a => a.status === 'agendado' && a.data >= today()).length}</div><div class="l">Atendimentos agendados</div></div>`}</div>`;
  if (receber > 0 && pode('financeiro') && recOn('relatorios'))
    h += `<div class="hint" style="margin:0 4px 6px">A receber (serviços não pagos): <b style="color:var(--warn)">${money(receber)}</b></div>`;
  if (pode('financeiro') && recOn('receber') && !ehAcademia() && svTemProm()) {
    const pa = parcelasServ().filter(p => p.i >= 0),
      pv = pa.filter(p => p.venc < t),
      p7 = pa.filter(p => p.venc >= t && diffDays(t, p.venc) <= 7);
    if (pv.length || p7.length)
      h +=
        `<h2>Promissórias ${pv.length ? 'vencidas e ' : ''}vencendo em 7 dias</h2>` +
        [...pv, ...p7].slice(0, 6).map(itemParcelaSv).join('') +
        `<button class="btn sec w" style="margin:4px 0 10px" onclick="st.f.receber='abertas';go('receber')">💰 Ver todas as contas a receber</button>`;
  }
  if (recOn('agenda')) {
    const nA = hoje.filter(a => atrasoAgenda(a)).length;
    h += `<h2>Atendimentos de hoje${nA ? ` <span class="tag bad" style="vertical-align:3px">${nA} atrasado${nA > 1 ? 's' : ''}</span>` : ''}</h2>`;
  }
  if (recOn('agenda'))
    h += hoje.length
      ? hoje.map(itemAgenda).join('')
      : `<div class="card" style="color:var(--mut);font-size:14px">Nenhum atendimento agendado para hoje.</div>`;
  const alertas = recOn('manut') && !ehAcademia() ? m.filter(x => x.status !== 'emdia' && !x.agendado).slice(0, 5) : [];
  if (alertas.length) {
    h += `<h2>Clientes para chamar</h2>` + alertas.map(itemManut).join('');
    if (atras + prox > 5)
      h += `<button class="mutlink" style="margin:4px" onclick="st.f.manut='alerta';go('manut')">Ver todas (${atras + prox}) →</button>`;
  }
  const prox7 = db.agendamentos
    .filter(a => a.status === 'agendado' && a.data > t && a.data <= addDays(t, 7))
    .sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora));
  if (prox7.length && recOn('agenda')) h += `<h2>Próximos 7 dias</h2>` + prox7.map(itemAgenda).join('');
  return h;
}

const ehFunc = c => c && c.tipoCad === 'funcionario';
/* isolamento por empresa: um cadastro marcado com outra empresa nunca é exibido nem usado */
const daEmpresa = x => !!x && (!x.empresaId || x.empresaId === empAtual);
function isolarEmpresa() {
  if (!empAtual || !db) return;
  ['clientes'].forEach(k => {
    if (Array.isArray(db[k]) && db[k].some(x => !daEmpresa(x))) db[k] = db[k].filter(daEmpresa);
  });
  if (db.config && Array.isArray(db.config.motivos) && db.config.motivos.some(m => !daEmpresa(m)))
    db.config.motivos = db.config.motivos.filter(daEmpresa);
}
const tagFunc = c =>
  ehFunc(c)
    ? `<span class="tag" style="background:#ede7f6;color:#5e35b1;font-size:10.5px">👷 Funcionário${c.cargo ? ' · ' + esc(c.cargo) : ''}</span>`
    : '';
/* resumo do aluno na lista (academia): treino e mensalidades */
function acSubAluno(c) {
  if (ehFunc(c)) return '';
  const tr = recOn('treinos')
    ? treinos().find(t => t.clienteId === c.id && ['ativo', 'avencer'].includes(trSit(t)))
    : null;
  return tr ? ' · 🏋️ ' + esc(tr.nome) : '';
}
function acTagAluno(c) {
  if (ehFunc(c) || !recOn('mensal')) return '';
  const at = mensais().filter(m => m.clienteId === c.id && mnSit(m) === 'atrasada').length;
  return at
    ? `<span class="tag bad">${at} atrasada${at === 1 ? '' : 's'}</span>`
    : mensais().some(m => m.clienteId === c.id && m.status !== 'cancelada')
      ? '<span class="tag ok">Em dia</span>'
      : '';
}
function vClientes() {
  const q = st.q.clientes || '',
    ft = st.f.cadTipo || 'todos';
  const nF = db.clientes.filter(ehFunc).length,
    nC = db.clientes.length - nF;
  const l = db.clientes
    .filter(
      c =>
        match(
          q,
          c.nome,
          c.telefone,
          c.endereco,
          c.bairro,
          c.cargo,
          (c.equipamentos || []).map(e => [e.placa, (e.placa || '').replace('-', ''), e.modelo].join(' ')).join(' ')
        ) &&
        (ft === 'todos' || (ft === 'funcionario') === ehFunc(c))
    )
    .sort((a, b) => a.nome.localeCompare(b.nome));
  const m = manutencoes();
  const ac = ehAcademia();
  return (
    searchBox('clientes', ac ? 'Buscar aluno por nome ou telefone' : 'Buscar por nome, telefone ou endereço') +
    (recOn('funcionarios') || nF
      ? `<div class="chips">${[
          ['todos', `Todos (${db.clientes.length})`],
          ['cliente', `${tCli(1, 1)} (${nC})`],
          ['funcionario', `Funcionários (${nF})`]
        ]
          .map(
            ([k, t]) =>
              `<button class="chip ${ft === k ? 'on' : ''}" onclick="st.f.cadTipo='${k}';render()">${t}</button>`
          )
          .join('')}</div>`
      : '') +
    (l.length
      ? l
          .map(c => {
            const mm = m.filter(x => x.cliente.id === c.id)[0];
            return `<div class="item" onclick="verCliente('${c.id}')">${avatar(c.nome, typeof fotoValida === 'function' && fotoValida(c.foto) ? c.foto : '')}<div class="b"><div class="t">${esc(c.nome)} ${tagFunc(c)}</div><div class="s">${esc(fmtTel(c.telefone) || '')}${c.bairro ? ' · ' + esc(c.bairro) : ''}${
              ehFunc(c)
                ? ''
                : setorEmp(emp()) === 'vendas'
                  ? (() => {
                      const n = (db.vendas || []).filter(v => v.clienteId === c.id && v.status === 'concluida').length;
                      return ` · ${n} compra${n === 1 ? '' : 's'}`;
                    })()
                  : usaEquip()
                    ? ` · ${(c.equipamentos || []).length} ${ehOficina() ? 'veíc.' : 'equip.'}`
                    : ac
                      ? acSubAluno(c)
                      : ''
            }</div></div><div class="r">${ac ? acTagAluno(c) : mm ? manutTag(mm) : ''}${!ac && c.telefone && mvVencidas(c.id, m).length ? `<button type="button" class="tag mvbtn" onclick="event.stopPropagation();avisarManutVencida('${c.id}')">${ic('wa')}Avisar</button>` : ''}</div></div>`;
          })
          .join('')
      : empty(
          'users',
          q || ft !== 'todos'
            ? ft === 'funcionario'
              ? 'Nenhum funcionário encontrado.'
              : `Nenhum ${tCli()} encontrado.`
            : `Nenhum ${tCli()} cadastrado ainda.`,
          q ? '' : `<br><button class="btn" onclick="formCliente()">Cadastrar ${tCli()}</button>`
        ))
  );
}

/* ---- atraso de atendimentos ---- */
function agoraHM() {
  const d = new Date();
  return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
}
function atrasoAgenda(a) {
  // null se não está atrasado; senão {min} (hoje) ou {dias}
  if (!a || a.status !== 'agendado') return null;
  const t = today();
  if (a.osId) {
    const os = db.servicos.find(x => x.id === a.osId);
    if (os && osSit(os) === 'andamento') return null;
  }
  if (a.data < t) return { dias: diffDays(a.data, t) };
  if (a.data === t && a.hora && a.hora < agoraHM()) {
    const [h, m] = a.hora.split(':').map(Number),
      n = new Date();
    return { min: Math.max(1, n.getHours() * 60 + n.getMinutes() - (h * 60 + m)) };
  }
  return null;
}
function textoAtraso(x) {
  if (!x) return '';
  if (x.dias) return x.dias === 1 ? '1 dia' : x.dias + ' dias';
  const h = Math.floor(x.min / 60),
    m = x.min % 60;
  return h ? h + 'h' + (m ? String(m).padStart(2, '0') : '') : m + ' min';
}
/* ---- cronômetro até o atendimento de hoje ---- */
function alvoAgenda(a) {
  // ms do horário do atendimento de hoje ainda não iniciado
  if (!a || a.status !== 'agendado' || a.data !== today() || !a.hora || atrasoAgenda(a)) return null;
  const [h, m] = a.hora.split(':').map(Number),
    d = new Date();
  d.setHours(h, m, 0, 0);
  return d.getTime() > Date.now() ? d.getTime() : null;
}
function textoCron(ms) {
  const s = Math.max(0, Math.floor(ms / 1000)),
    h = Math.floor(s / 3600),
    m = Math.floor((s % 3600) / 60),
    x = s % 60,
    p = n => String(n).padStart(2, '0');
  return (h ? h + 'h ' : '') + p(m) + 'min ' + p(x) + 's';
}
function htmlCron(a) {
  const t = alvoAgenda(a);
  if (!t) return '';
  const r = t - Date.now();
  return `<div class="cron${r <= 1800000 ? ' perto' : ''}" data-alvo="${t}">⏳ ${textoCron(r)}</div>`;
}
function tickCron() {
  const l = document.querySelectorAll('.cron[data-alvo]');
  let fim = false;
  l.forEach(el => {
    const r = +el.dataset.alvo - Date.now();
    if (r <= 0) {
      fim = true;
      el.textContent = '⏳ agora';
      return;
    }
    el.textContent = '⏳ ' + textoCron(r);
    el.classList.toggle('perto', r <= 1800000);
  });
  if (fim && !_cronT)
    _cronT = setTimeout(
      () => {
        _cronT = null;
        if (!$('sheet').classList.contains('open')) agendarRender();
      },
      61000 - (Date.now() % 60000)
    );
}
let _cronT = null;
setInterval(tickCron, 1000);
function itemAgenda(a) {
  const c = cli(a.clienteId);
  const e = equip(c, a.equipId);
  const atr = atrasoAgenda(a);
  const osA = a.osId ? db.servicos.find(x => x.id === a.osId) : null,
    emAnd = a.status === 'agendado' && osA && osSit(osA) === 'andamento';
  const tg =
    (agPendente(a) ? '<span class="tag warn">⏳ Pendente</span>' : '') +
    (a.status === 'concluido'
      ? '<span class="tag ok">Concluído</span>'
      : a.status === 'cancelado'
        ? '<span class="tag">Cancelado</span>' +
          (a.motivoCancel
            ? `<div class="atrtxt" style="color:var(--mut)" title="${esc(a.motivoCancel)}">💬 ${esc(a.motivoCancel.length > 22 ? a.motivoCancel.slice(0, 21) + '…' : a.motivoCancel)}</div>`
            : '')
        : emAnd
          ? '<span class="tag pri">🔧 Em andamento</span>'
          : atr
            ? `<span class="tag bad">⏰ Atrasado</span><div class="atrtxt">há ${textoAtraso(atr)}</div>`
            : alvoAgenda(a)
              ? `${agPendente(a) ? '' : '<span class="tag pri">Faltam</span>'}${htmlCron(a)}`
              : '');
  return `<div class="item ${atr ? 'atrasado' : ''}" onclick="verAgenda('${a.id}')"><div class="av" style="border-radius:12px;font-size:13px">${esc(a.hora || '--:--')}</div><div class="b"><div class="t">${osA && osA.numero ? `<span class="osn">Nº ${osA.numero}</span> ` : ''}${esc(c ? c.nome : '(cliente removido)')} ${tagBot(a)}</div><div class="s">${esc(a.tipo)}${e ? ' · ' + esc(equipName(e)) : ''}${c && c.bairro ? ' · ' + esc(c.bairro) : ''}</div>${a.executor ? `<div class="s">${a.executor ? '👷 ' + esc(a.executor) : ''}${a.duracao ? ' · ' + fmtMin(a.duracao) : ''}${a.status === 'agendado' && agAceito(a) && a.aceitoEm ? ' <span class="tag ok" style="font-size:10.5px">✓ aceito</span>' : ''}</div>` : ''}</div><div class="r">${tg}</div></div>`;
}
function vAgenda() {
  const t = today();
  const f = st.f.agenda;
  let l = db.agendamentos.slice();
  if (f === 'proximos') l = l.filter(a => a.status === 'agendado');
  if (f === 'aguardando') l = l.filter(agPendente);
  if (f === 'hoje') l = l.filter(a => a.data === t);
  if (f === 'concluidos') l = l.filter(a => a.status !== 'agendado');
  l.sort((a, b) => (a.data + (a.hora || '')).localeCompare(b.data + (b.hora || '')));
  if (f === 'concluidos') l.reverse();
  let h =
    (recOn('motivos') || (recOn('whatsbot') && isGestor())
      ? `<div style="display:flex;justify-content:flex-end;gap:14px;margin:-4px 2px 6px">${recOn('whatsbot') && isGestor() ? `<button class="mutlink" onclick="abrirBot()">🤖 Robô WhatsApp${botCfg().ativo ? ' · ativo' : ''}</button>` : ''}${recOn('motivos') ? `<button class="mutlink" onclick="abrirMotivos()">📋 Motivos de atendimento (${motivosCad().length})</button>` : ''}</div>`
      : '') +
    chips('agenda', [
      ['proximos', 'Em aberto'],
      ...(recOn('aceite')
        ? [
            [
              'aguardando',
              `Aguardando aceite${(() => {
                const n = db.agendamentos.filter(agPendente).length;
                return n ? ' (' + n + ')' : '';
              })()}`
            ]
          ]
        : []),
      ['hoje', 'Hoje'],
      ['concluidos', 'Concluídos/Cancelados'],
      ['todos', 'Todos']
    ]);
  if (!l.length)
    return (
      h +
      empty(
        'cal',
        'Nenhum agendamento aqui.',
        `<br><button class="btn" onclick="formAgenda()">Novo agendamento</button>`
      )
    );
  let last = '';
  for (const a of l) {
    if (a.data !== last) {
      h += `<div class="dgroup">${dayLabel(a.data)}</div>`;
      last = a.data;
    }
    h += itemAgenda(a);
  }
  return h;
}

function vOrcamentos() {
  const q = st.q.orcamentos || '';
  const f = st.f.orcamentos;
  const l = db.orcamentos
    .filter(o => (f === 'todos' || o.status === f) && match(q, cli(o.clienteId)?.nome, o.numero))
    .sort((a, b) => b.data.localeCompare(a.data) || b.numero - a.numero);
  let h =
    chips('orcamentos', [
      ['todos', 'Todos'],
      ['pendente', 'Pendentes'],
      ['aprovado', 'Aprovados'],
      ['executado', 'Executados'],
      ['recusado', 'Recusados']
    ]) + searchBox('orcamentos', 'Buscar por cliente ou número');
  return (
    h +
    (l.length
      ? l
          .map(o => {
            const c = cli(o.clienteId);
            const [sl, sc] = ORC_ST[o.status];
            const venc = o.status === 'pendente' && o.validade && o.validade < today();
            return `<div class="item" onclick="verOrc('${o.id}')"><div class="av" style="border-radius:12px;font-size:12px">#${o.numero}</div><div class="b"><div class="t">${esc(c ? c.nome : '(cliente removido)')}</div><div class="s">${fdate(o.data)} · ${(o.itens || []).length} ite${(o.itens || []).length === 1 ? 'm' : 'ns'}${venc ? ' · <span style="color:var(--bad)">vencido</span>' : ''}</div></div><div class="r"><b>${money(orcTotal(o))}</b><br><span class="tag ${sc}">${sl}</span></div></div>`;
          })
          .join('')
      : empty(
          'doc',
          'Nenhum orçamento encontrado.',
          `<br><button class="btn" onclick="formOrc()">Novo orçamento</button>`
        ))
  );
}

function vServicos() {
  const q = st.q.servicos || '';
  const fp = st.f.servicos || 'todos',
    fin = pode('financeiro');
  const base = db.servicos.filter(s =>
    match(q, cli(s.clienteId)?.nome, s.tipo, s.descricao, s.numero ? 'os ' + s.numero : '')
  );
  const feitas = base.filter(osFeita),
    abertas = base.filter(s => !osFeita(s));
  const filt = s =>
    fp === 'pagos'
      ? osFeita(s) && s.pago
      : fp === 'receber'
        ? osFeita(s) && !s.pago
        : fp === 'pendente' || fp === 'andamento'
          ? osSit(s) === fp
          : true;
  const l = base
    .filter(filt)
    .sort(
      (a, b) =>
        osFeita(a) - osFeita(b) || (b.data || '').localeCompare(a.data || '') || (b.criado || 0) - (a.criado || 0)
    );
  const nP = feitas.filter(s => s.pago).length,
    nR = feitas.length - nP,
    nPe = abertas.filter(s => osSit(s) === 'pendente').length,
    nA = abertas.length - nPe;
  let h =
    (recOn('motivos') || (fin && recOn('receber') && svTemProm())
      ? `<div style="display:flex;justify-content:flex-end;gap:14px;margin:-4px 2px 6px">${fin && recOn('receber') && svTemProm() ? `<button class="mutlink" onclick="go('receber')">💰 Promissórias a receber</button>` : ''}${recOn('motivos') ? `<button class="mutlink" onclick="abrirMotivos()">📋 Motivos de atendimento (${motivosCad().length})</button>` : ''}</div>`
      : '') +
    searchBox('servicos', 'Buscar por cliente, motivo, descrição ou nº do serviço') +
    chips('servicos', [
      ['todos', `Todos (${base.length})`],
      ['pendente', `Pendentes (${nPe})`],
      ['andamento', `Em andamento (${nA})`],
      ['pagos', `✓ Pagos (${nP})`],
      ['receber', `A receber (${nR})`]
    ]);
  if ((fp === 'pagos' || fp === 'receber') && fin && l.length) {
    const tot = l.reduce((a, x) => a + (fp === 'receber' ? svAberto(x) : Number(x.valor) || 0), 0);
    h += `<div class="card" style="display:flex;justify-content:space-between;align-items:center;padding:10px 14px;margin-bottom:8px;font-size:14px"><span>${fp === 'pagos' ? 'Total recebido' : 'Total a receber'}${q ? ' (na busca)' : ''}</span><b style="color:var(--${fp === 'pagos' ? 'ok' : 'warn'});font-size:16px">${money(tot)}</b></div>`;
  }
  if (!l.length)
    return (
      h +
      (db.servicos.length && fp !== 'todos'
        ? empty(
            'tool',
            {
              pagos: 'Nenhum serviço pago encontrado.',
              receber: 'Nenhum serviço a receber. 🎉',
              pendente: 'Nenhum serviço pendente.',
              andamento: 'Nenhum serviço em andamento.'
            }[fp]
          )
        : empty(
            'tool',
            'Nenhum serviço registrado.',
            `<br><button class="btn" onclick="formServico()">Novo serviço</button>`
          ))
    );
  let last = '';
  for (const s of l) {
    if (!osFeita(s)) {
      if (last !== 'aberta') {
        h += `<div class="dgroup">Em aberto · ${abertas.filter(filt).length}</div>`;
        last = 'aberta';
      }
      const c = cli(s.clienteId),
        sit = osSit(s);
      h += `<div class="item osaberta ${sit}" onclick="verServico('${s.id}')"><div class="av" style="border-radius:12px;font-size:18px">${sit === 'pendente' ? '⏳' : '🔧'}</div><div class="b"><div class="t">${s.numero ? `<span class="osn">Nº ${s.numero}</span> ` : ''}${esc(c ? c.nome : '(cliente removido)')}</div><div class="s">${esc(s.tipo || 'Serviço')}${s.orcNumero ? ' · do orçamento nº ' + s.orcNumero : ''}</div><div class="s">${sit === 'pendente' ? (s.inicioAgendado ? '📅 Início agendado: ' + fdate(s.inicioAgendado.slice(0, 10)) + (s.inicioAgendado.length > 10 ? ' ' + s.inicioAgendado.slice(11) : '') : 'Aguardando agendamento / início') : '▶ Iniciada em ' + dtHora(s.dataInicio, s.horaInicio)}</div></div><div class="r">${fin ? `<b>${money(s.valor)}</b><br>` : ''}<span class="tag ${OS_ST[sit][1]}">${OS_ST[sit][0]}</span></div></div>`;
      continue;
    }
    const mo = s.data.slice(0, 7);
    if (mo !== last) {
      const [y, m] = mo.split('-');
      const tot = l.filter(x => osFeita(x) && x.data.startsWith(mo)).reduce((a, x) => a + (Number(x.valor) || 0), 0);
      h += `<div class="dgroup">${['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'][m - 1]} ${y}${fin ? ' · ' + money(tot) : ''}</div>`;
      last = mo;
    }
    const c = cli(s.clienteId);
    const e = orcEquips(s)[0];
    h += `<div class="item" onclick="verServico('${s.id}')"><div class="av" style="border-radius:12px;font-size:12.5px">${fdateShort(s.data)}</div><div class="b"><div class="t">${s.numero ? `<span class="osn">Nº ${s.numero}</span> ` : ''}${esc(c ? c.nome : '(cliente removido)')}</div><div class="s">${esc(s.tipo || 'Serviço')}${e ? ' · ' + esc(eqNomes(s)) : ''}${s.nFotos ? ' · 📷 ' + s.nFotos : ''}</div><div class="s">${s.horaInicio && s.horaFim ? `${fdateShort(s.dataInicio)} ${s.horaInicio} → ${s.dataInicio !== s.data ? fdateShort(s.data) + ' ' : ''}${s.horaFim} · ⏱ ${fmtMin(minExecOS(s) ?? 0)}` : s.dataInicio && s.dataInicio !== s.data ? `Início ${fdateShort(s.dataInicio)} → Fim ${fdateShort(s.data)} (${duracaoOS(s.dataInicio, s.data)})` : `Início e fim no dia ${fdateShort(s.data)}`}</div>${s.proxima ? `<div class="s">Próxima: ${fdate(s.proxima)}</div>` : ''}</div><div class="r"><b>${money(s.valor)}</b><br>${ehPromSv(s) ? (s.pago ? '<span class="tag ok">Promissórias quitadas</span>' : '<span class="tag warn">📝 Promissória</span>') : s.pago ? '<span class="tag ok">Pago</span>' : '<span class="tag warn">A receber</span>'}</div></div>`;
  }
  return h;
}

function itemManut(m) {
  return `<div class="item" onclick="verManut('${m.serv.id}')"><div class="av">${esc(initials(m.cliente.nome))}</div><div class="b"><div class="t">${esc(m.cliente.nome)}</div><div class="s">${m.equip ? esc(equipName(m.equip)) : ehOficina() ? 'Veículo não informado' : 'Equipamento geral'}</div><div class="s">Prevista: <b>${fdate(m.proxima)}</b> ${m.serv.data ? ' · último: ' + esc(m.serv.tipo || 'Serviço') : ''}</div></div><div class="r">${manutTag(m)}</div></div>`;
}
function vManut() {
  const f = st.f.manut;
  let l = manutencoes();
  if (f === 'alerta') l = l.filter(m => m.status !== 'emdia' && !m.agendado);
  if (f === 'atrasada') l = l.filter(m => m.status === 'atrasada' && !m.agendado);
  if (f === 'proxima') l = l.filter(m => m.status === 'proxima' && !m.agendado);
  if (f === 'agendada') l = l.filter(m => m.agendado);
  return (
    chips('manut', [
      ['alerta', 'Para chamar'],
      ['atrasada', 'Atrasadas'],
      ['proxima', 'Próx. 30 dias'],
      ['agendada', 'Já agendadas'],
      ['todas', 'Todas']
    ]) +
    `<div class="hint" style="margin:-4px 4px 10px">A próxima manutenção é definida ao registrar um serviço. Toque em um cliente para agendar ou enviar lembrete no WhatsApp.</div>` +
    (l.length ? l.map(itemManut).join('') : empty('bell', 'Nada por aqui. 👍'))
  );
}
