/* ---------- SERVIÇO REALIZADO ---------- */
function formServico(id, pre = {}) {
  if (!recGuard('servicos')) return;
  if (needClient()) return;
  const s0 = id ? db.servicos.find(x => x.id === id) : null;
  const s = id
    ? Object.assign({}, s0, pre.dataInicio && !s0.dataInicio ? { dataInicio: pre.dataInicio } : {})
    : Object.assign(
        { status: 'pendente', data: today(), tipo: '', pago: true, intervalo: String(db.config.intervaloPadrao) },
        pre
      );
  const sit = pre.finalizar ? 'concluida' : osSit(s);
  if (sit === 'concluida' && !s.data) s.data = today();
  if (sit !== 'pendente' && !s.dataInicio) s.dataInicio = sit === 'concluida' ? s.data : today();
  if (pre.finalizar && s.pago === false && s.formaPag === undefined) s.pago = false;
  const interv = id && osFeita(s0) ? s.intervalo || 'custom' : s.intervalo;
  const ini = s.dataInicio || s.data || '';
  svCarregarItens(s);
  svDescAntiga = s.relatorio ? s.descricao || '' : '';
  openSheet(
    (pre.finalizar ? 'Finalizar serviço' : id ? 'Editar serviço' : 'Novo serviço') +
      (s.numero ? ' nº ' + s.numero : ''),
    `
  ${s.orcId ? `<div class="osorig">📄 Gerada a partir do orçamento nº ${esc(String(s.orcNumero || db.orcamentos.find(o => o.id === s.orcId)?.numero || ''))}</div>` : ''}
  <label>Situação</label><select class="in" id="sSit" onchange="osSitUi()">${Object.entries(OS_ST)
    .map(([k, v]) => `<option value="${k}" ${k === sit ? 'selected' : ''}>${v[0]}</option>`)
    .join('')}</select>
  <label>${tCli(1)} *</label>${cliPicker('sCli', 'sEq', s.clienteId)}
  ${svMultiEq() ? `<div${eqHide()}><label>${ehOficina() ? 'Veículo/Cabeçotes/Motores' : tEq(1, 1)} <span style="font-weight:400;color:var(--mut)">(marque um ou mais)</span></label><div id="sEq" data-multi="1">${eqChecks(s.clienteId, orcEquipIds(s), s.eqRel)}</div></div>` : `<div${eqHide()}><label>${tEq(1)}</label><select class="in" id="sEq">${eqOptions(s.clienteId, s.equipId)}</select></div>`}
  <div id="sDatasBox"><div class="row" id="sIniBox"><div><label>Data de início *</label><input class="in" type="date" id="sIni" value="${ini}" onchange="osDatas()"></div><div><label>Hora de início</label><input class="in" type="time" id="sIniH" value="${s.horaInicio || ''}" onchange="osDatas()"></div></div>
  <div class="row" id="sFimBox"><div><label>${tSv('dEnt')} *</label><input class="in" type="date" id="sData" value="${s.data || ''}" onchange="osDatas();calcProx()"></div><div><label>${tSv('hEnt')}</label><input class="in" type="time" id="sFimH" value="${s.horaFim || (pre.finalizar ? agoraHM() : '')}" onchange="osDatas()"></div></div></div>
  <div class="hint" id="sDur" style="margin:4px 2px 0"></div>
  ${ehOficina() ? ofCampos(s) : ''}
  ${svItensBloco(s.desconto)}
  <div class="card svval" style="padding:4px 14px 12px">
   <div class="row"><div><label>Valor do serviço (R$)${id ? '' : ' *'}</label><input class="in" id="sValor" inputmode="decimal" oninput="svValorUi()" value="${svBrutoIni(s)}" placeholder="0,00"></div>
   <div><label>Desconto</label><input class="in" id="sDesconto" inputmode="decimal" oninput="svValorUi()" value="${s.descontoPct ? String(s.descontoPct).replace('.', ',') + '%' : s.desconto ? moneyIn(s.desconto) : ''}" placeholder="R$ ou %"></div></div>
   <div class="hint" id="sValHint" style="margin:6px 2px 0;display:none">Valor preenchido pelos itens acima. Você pode ajustar.</div>
   <div class="hint" id="sDescInfo" style="margin:4px 2px 0">Digite o desconto em reais (ex.: 20) ou em porcentagem (ex.: 10%).</div>
   <div class="total" style="margin-top:10px"><span>Total a cobrar</span><span id="sTotFinal">R$ 0,00</span></div>
  </div>
  ${barbServ() ? '' : `<label>Motivo do atendimento</label>${motivoPicker('sTipo', s.tipo)}`}
  <label>📝 ${tSv('rel')}</label><div class="hint" style="margin:-2px 2px 6px">${ehBarbearia() ? 'Anote o que foi feito e as preferências do cliente (tipo de corte, máquina, produtos). Sai na visualização, no WhatsApp e no PDF.' : 'Descreva tudo o que foi feito: diagnóstico, procedimentos, peças trocadas, testes e recomendações. Sai na visualização, no WhatsApp e no PDF do serviço.'}</div>
  <textarea class="in" id="sRel" style="min-height:${ehBarbearia() ? '90' : '150'}px" placeholder="${ehBarbearia() ? 'Ex.: degradê na 1, tesoura em cima, barba com navalha, pomada matte.' : 'Diagnóstico: …&#10;Procedimentos realizados: …&#10;Peças substituídas: …&#10;Testes: …&#10;Recomendações ao cliente: …'}">${esc(s.relatorio || s.descricao || '')}</textarea>
  <div class="row"><div><label>${tSv('tec')}</label><input class="in" id="sTec" value="${esc(s.tecnico || (st.user && !st.user.master ? st.user.nome : '') || db.config.tecnico || '')}"></div><div id="sGarBox"${s.garantiaOn === false || ehBarbearia() ? ' style="display:none"' : ''}><label>Garantia</label><input class="in" id="sGar" value="${esc(s.garantia || '90 dias')}"></div></div>
  <div${ehBarbearia() ? ' style="display:none"' : ''}><label>Garantia do serviço</label><div class="chips" style="margin-top:2px"><label class="chip ${s.garantiaOn !== false ? 'on' : ''}" style="cursor:pointer"><input type="radio" name="sGarOpt" id="sGarOn" value="1" ${s.garantiaOn !== false && !ehBarbearia() ? 'checked' : ''} style="display:none" onchange="svGarUi()">✅ Habilitar garantia</label><label class="chip ${s.garantiaOn === false ? 'on' : ''}" style="cursor:pointer"><input type="radio" name="sGarOpt" id="sGarOff" value="0" ${s.garantiaOn === false || ehBarbearia() ? 'checked' : ''} style="display:none" onchange="svGarUi()">🚫 Desabilitar garantia</label></div>
  <div class="hint" id="sGarHint" style="margin:0 2px 4px${s.garantiaOn === false ? ';display:none' : ''}">A garantia aparece na tela, no WhatsApp e no PDF.</div></div>
  ${id && osFeita(s0) ? `<div id="sReabBox" class="card" style="display:none;border:1.5px solid var(--warn);margin-top:12px"><b style="font-size:14px">🔄 Reabertura do serviço</b><div class="hint" style="margin:4px 0 6px">Este serviço estava concluído. Explique por que ele está sendo reaberto. A justificativa fica registrada com data, hora e usuário.</div><label style="margin-top:4px">Justificativa da reabertura *</label><textarea class="in" id="sReab" placeholder="${ehBarbearia() ? 'Ex: Cliente pediu ajuste no corte.' : 'Ex: Cliente relatou que o ' + tEq() + ' voltou a apresentar o mesmo defeito.'}"></textarea></div>` : ''}
  <div id="sConclBox">
  <label class="check"><input type="checkbox" id="sPago" ${s.pago && !ehPromSv(s) ? 'checked' : ''} onchange="svPagoTroca();$('sPagBox').style.display=this.checked?'block':'none';pagParcInfo('sp',svValorFinal())"> Pagamento recebido</label>
  <div id="sPagBox" class="card" style="display:${s.pago && !ehPromSv(s) ? 'block' : 'none'};padding:4px 14px 12px;margin-top:8px">${pagCampos('sp', ehPromSv(s) ? '' : s.formaPag || '', s.parcelas || 2, 'svValorFinal()')}</div>
  ${recOn('receber') ? svPromCampos(s) : ''}
  <div${ehBarbearia() ? ' style="display:none"' : ''}><label style="margin-top:16px">📅 Próxima manutenção</label>
  <select class="in" id="sInt" onchange="calcProx()">
   ${[
     ['', 'Não definir'],
     ['1', 'Em 1 mês'],
     ['2', 'Em 2 meses'],
     ['3', 'Em 3 meses'],
     ['4', 'Em 4 meses'],
     ['6', 'Em 6 meses'],
     ['12', 'Em 12 meses'],
     ['custom', 'Escolher data…']
   ]
     .map(([v, l]) => `<option value="${v}" ${String(interv ?? '') === v ? 'selected' : ''}>${l}</option>`)
     .join('')}
  </select>
  <div id="sProxBox" style="margin-top:6px"><input class="in" type="date" id="sProx" value="${s.proxima || ''}" onchange="$('sInt').value='custom';showProx()"></div>
  <div class="next" id="sProxTxt"></div>
  <div class="hint">${ehOficina() ? 'Dica: troca de óleo costuma ser a cada 6 meses ou 5.000 a 10.000 km (o que vier primeiro); revisão geral a cada 12 meses.' : 'Dica: limpeza/preventiva de split residencial costuma ser a cada 6 meses; ambientes comerciais ou com muito pó, a cada 3 meses.'}</div></div>
  </div>
  <label style="margin-top:16px">📷 Fotos de evidência <span style="font-weight:400">(opcional)</span></label>
  <div class="evid" id="sFotos"></div>
  <button type="button" class="btn sec w" style="margin-top:8px" onclick="$('evidIn').click()">${ic('plus')}Adicionar foto</button>
  <div class="hint">${ehBarbearia() ? 'Antes/depois do corte…' : 'Antes/depois, peças trocadas, medições…'} As fotos são compactadas e guardadas na nuvem junto com o serviço.</div>
  <div class="btns"><button class="btn full" id="sSalvar" onclick="saveServico('${id || ''}','${pre.agendaId || ''}','${pre.orcId || s.orcId || ''}')">${ic('check')}Salvar serviço</button></div>`
  );
  svDrawItens(false);
  svValorUi();
  if (!id || (pre.finalizar && !s.proxima)) calcProx();
  else showProx();
  osDatas();
  osSitUi();
  if (svMultiEq()) eqContar();
  iniciarFotosForm(id);
}
function osSitUi() {
  const v = val('sSit');
  if (!$('sSit')) return;
  $('sDatasBox').style.display = v === 'pendente' ? 'none' : '';
  $('sFimBox').style.display = v === 'concluida' ? '' : 'none';
  if (v !== 'pendente' && !val('sIniH') && !val('sIni')) $('sIniH').value = agoraHM();
  if (v === 'concluida' && !val('sFimH')) $('sFimH').value = agoraHM();
  $('sConclBox').style.display = v === 'concluida' ? '' : 'none';
  {
    const rb = $('sReabBox');
    if (rb) rb.style.display = v !== 'concluida' ? '' : 'none';
  }
  if (v !== 'pendente' && !val('sIni')) $('sIni').value = today();
  if (v === 'concluida' && !val('sData')) {
    $('sData').value = today();
    calcProx();
  }
  $('sDur').style.display = v === 'concluida' ? '' : 'none';
  const b = $('sSalvar');
  if (b)
    b.lastChild.textContent =
      v === 'concluida' ? 'Salvar serviço' : v === 'andamento' ? 'Salvar (em andamento)' : 'Salvar (pendente)';
}
function duracaoOS(a, b) {
  if (!a || !b) return '';
  const n = diffDays(a, b) + 1;
  return n <= 1 ? '1 dia' : n + ' dias';
}
function osDatas() {
  const a = val('sIni'),
    b = val('sData'),
    ha = val('sIniH'),
    hb = val('sFimH'),
    el = $('sDur');
  if (!el) return;
  if (a && b && (a > b || (ha && hb && msHora(b, hb) < msHora(a, ha)))) {
    el.innerHTML = '<span style="color:var(--bad)">⚠️ O início está depois da entrega.</span>';
    return;
  }
  const m = a && b && ha && hb ? (msHora(b, hb) - msHora(a, ha)) / 60000 : null;
  el.innerHTML =
    m !== null
      ? `⏱ Tempo de execução: <b>${fmtMin(m)}</b>${m >= 1440 ? ' (' + duracaoOS(a, b) + ')' : ''}`
      : a && b
        ? 'Duração: ' + duracaoOS(a, b) + ' · informe as horas para calcular o tempo de execução'
        : '';
}
function calcProx() {
  const iv = $('sInt').value;
  const d = $('sData').value || today();
  if (iv && iv !== 'custom') $('sProx').value = addMonths(d, iv);
  if (!iv) $('sProx').value = '';
  showProx();
}
function showProx() {
  const p = $('sProx').value;
  const iv = $('sInt').value;
  $('sProxBox').style.display = iv ? 'block' : 'none';
  $('sProxTxt').style.display = p && iv ? 'block' : 'none';
  if (p) {
    const d = diffDays(today(), p);
    $('sProxTxt').innerHTML =
      `Próxima manutenção em <b>${fdate(p)}</b> (${WD[parse(p).getDay()].toLowerCase()}) – ${d > 0 ? 'daqui a ' + d + ' dias' : d === 0 ? 'hoje' : 'há ' + -d + ' dias'}.`;
  }
}
const OS_ST = {
  pendente: ['Pendente', 'warn', 'Aguardando início do atendimento'],
  andamento: ['Em andamento', 'pri', 'Atendimento em andamento'],
  concluida: ['Concluída', 'ok', 'Concluída']
};
const osSit = s => (s && s.status) || 'concluida';
const osFeita = s => osSit(s) === 'concluida';
function servsFeitos() {
  return db.servicos.filter(osFeita);
}
function osDoOrc(oid) {
  return db.servicos.find(s => s.orcId === oid);
}
function agendaDaOS(s) {
  return db.agendamentos.find(
    a =>
      a.status === 'agendado' &&
      (a.osId === s.id || (s.agendaId && a.id === s.agendaId) || (s.orcId && a.orcId === s.orcId && !a.osId))
  );
}
function iniciarOS(id) {
  const s = db.servicos.find(x => x.id === id);
  if (!s || osSit(s) !== 'pendente') return;
  if (!pode('servicos')) {
    toast('Você não tem permissão para isso');
    return;
  }
  const ag = agendaDaOS(s);
  openSheet(
    '▶ Iniciar atendimento · Serviço nº ' + s.numero,
    `
  <div class="osorig">🔧 Serviço nº ${s.numero}${s.orcNumero ? ' (orçamento nº ' + s.orcNumero + ')' : ''} · ${esc(cli(s.clienteId)?.nome || '')}</div>
  ${ag ? `<div class="hint" style="margin:0 2px 8px">📅 Agendado para ${fdate(ag.data)}${ag.hora ? ' às ' + ag.hora : ''}</div>` : ''}
  <div class="hint" style="margin:0 2px 8px">O serviço passa para <b>Em andamento</b> e o horário de início fica registrado para calcular o tempo de execução.</div>
  <div class="row"><div><label>Data de início</label><input class="in" type="date" id="inData" value="${today()}"></div><div><label>Hora de início</label><input class="in" type="time" id="inHora" value="${agoraHM()}"></div></div>
  <div class="btns"><button class="btn ok full" onclick="confirmarInicioOS('${id}')">▶ Iniciar atendimento agora</button><button class="btn sec full" onclick="verServico('${id}')">Voltar</button></div>`
  );
}
function confirmarInicioOS(id) {
  const s = db.servicos.find(x => x.id === id);
  if (!s || osSit(s) !== 'pendente') return;
  const d = val('inData'),
    h = val('inHora');
  if (!d || !h) {
    toast('Informe a data e a hora de início');
    return;
  }
  if (msHora(d, h) > Date.now() + 60000) {
    toast('O início não pode ser no futuro – para datas futuras use Agendar');
    return;
  }
  const ag = agendaDaOS(s);
  if (ag) {
    ag.osId = s.id;
    s.agendaId = ag.id;
  }
  Object.assign(s, {
    status: 'andamento',
    dataInicio: d,
    horaInicio: h,
    inicioEm: msHora(d, h),
    iniciadoPor: st.user.nome,
    inicioAgendado: ''
  });
  save();
  render();
  verServico(id);
  toast(`Atendimento do serviço nº ${s.numero} iniciado em ${fdate(d)} às ${h}`);
}
function agendarOS(id) {
  const s = db.servicos.find(x => x.id === id);
  if (!s) return;
  const ag = agendaDaOS(s);
  if (ag) return formAgenda(ag.id, { osId: s.id });
  formAgenda(null, {
    osId: s.id,
    orcId: s.orcId || '',
    clienteId: s.clienteId,
    equipId: s.equipId,
    tipo: s.tipo || servPadrao(),
    data: addDays(today(), 1),
    hora: '08:00',
    obs: `Serviço nº ${s.numero}${s.orcNumero ? ' (orçamento nº ' + s.orcNumero + ')' : ''}`
  });
}
const fmtMin = m => {
  m = Math.round(m);
  if (!(m >= 0)) return '';
  const h = Math.floor(m / 60),
    r = m % 60;
  return h ? `${h}h${r ? ' ' + String(r).padStart(2, '0') + 'min' : ''}` : `${r}min`;
};
function minExecOS(s) {
  if (!s || !s.dataInicio || !s.data || !s.horaInicio || !s.horaFim) return null;
  const m = (msHora(s.data, s.horaFim) - msHora(s.dataInicio, s.horaInicio)) / 60000;
  return m >= 0 ? m : null;
}
function tempoOS(s) {
  const m = minExecOS(s);
  if (m !== null) return fmtMin(m) + (m >= 1440 ? ` (${duracaoOS(s.dataInicio, s.data)})` : '');
  return s.dataInicio && s.data ? duracaoOS(s.dataInicio, s.data) : '';
}
const dtHora = (d, h) => (d ? fdate(d) + (h ? ' às ' + h : '') : '—');
/* ---- produtos e mão de obra no serviço (mesma busca do orçamento) ---- */
let svItens = [],
  svOrcNum = null,
  svDescAntiga = ''; // svDescAntiga: texto antigo de "O que foi feito" (campo removido) mantido só quando já existe relatório
function svCarregarItens(s) {
  svOrcNum = s.orcNumero || null;
  svItens = JSON.parse(JSON.stringify(s.itens || [])).map(i =>
    Object.assign(i, {
      tipo: tipoIt(i),
      desc: i.desc || '',
      qtd: String(i.qtd ?? 1).replace('.', ','),
      valor: typeof i.valor === 'number' ? moneyIn(i.valor) : i.valor || ''
    })
  );
}
function svItensBloco(desc) {
  const busca = k =>
    `<div class="pdv"${k === 'mao' && !recOn('maoobra') ? ' style="display:none"' : ''}><input class="in" id="s${k === 'produto' ? 'P' : 'M'}Busca" type="search" autocomplete="off" placeholder="🔎 Buscar ${k === 'produto' ? 'produto cadastrado (nome ou código)' : 'serviço cadastrado'}" oninput="orcBuscar('${k}','s','svAdd')" onfocus="orcBuscar('${k}','s','svAdd')" onblur="orcFechar('${k}','s')" onkeydown="if(event.key==='Enter'){event.preventDefault();orcEnter('${k}','s',svAdd)}"><div id="s${k === 'produto' ? 'P' : 'M'}Res" class="pdvres"></div></div>`;
  const bp = `<div class="obloco produto"><div class="obh">📦 Produtos utilizados</div>${busca('produto')}<div id="sItensP"></div><div class="isub" id="sSubP"></div></div>`;
  return `<label>${barbServ() ? 'Serviços realizados' : 'Produtos e serviços <span style="font-weight:400;color:var(--mut)">(opcional)</span>'}</label>
  ${barbServ() ? '' : bp}<div class="obloco mao"><div class="obh">🛠️ Serviços</div>${busca('mao')}<div id="sItensM"></div><div class="isub" id="sSubM"></div>
   <button type="button" class="mutlink" style="margin-top:4px" onclick="svItens.push({tipo:'mao',desc:'',qtd:'1',valor:''});svDrawItens(true);setTimeout(()=>{const l=document.querySelectorAll('#sItensM .irow input');l.length&&l[l.length-3].focus()},50)">＋ Item avulso (não cadastrado)</button></div>
  ${barbServ() ? bp : ''}<div class="itot" id="sTotGr"></div>`;
}
function svDrawItens(atualizarValor) {
  const linha = (it, i) => {
    const p = it.tipo === 'produto' && it.produtoId ? prod(it.produtoId) : null;
    return `<div class="irow"><input class="in" value="${esc(it.desc)}" placeholder="${it.tipo === 'produto' ? 'Produto' : 'Descrição do serviço'}" oninput="svItens[${i}].desc=this.value"><input class="in" inputmode="decimal" value="${esc(it.qtd)}" oninput="svItens[${i}].qtd=this.value;svTotal(true);svEstAviso(${i})"><input class="in" inputmode="decimal" value="${esc(it.valor)}" placeholder="0,00" oninput="svItens[${i}].valor=this.value;svTotal(true)"><button type="button" class="del" onclick="svItens.splice(${i},1);svDrawItens(true)" aria-label="Remover">${ic('trash')}</button></div>${p && p.estoqueOn ? `<div class="hint iest" id="sEst${i}" style="margin:-3px 2px 6px"></div>` : ''}`;
  };
  const cab = `<div class="irow ihead"><span>Descrição</span><span>Qtd</span><span>Valor un.</span><span></span></div>`;
  ['produto', 'mao'].forEach(k => {
    const el = $(k === 'produto' ? 'sItensP' : 'sItensM');
    if (!el) return;
    const h = svItens.map((it, i) => (it.tipo === k ? linha(it, i) : '')).join('');
    el.innerHTML = h
      ? cab + h
      : `<div class="hint" style="margin:6px 2px">${k === 'produto' ? ((db.produtos || []).length ? 'Nenhum produto neste serviço.' : 'Nenhum produto cadastrado ainda (cadastre em Produtos).') : (db.maoobra || []).length || !recOn('maoobra') ? 'Nenhum serviço adicionado.' : 'Nenhum serviço cadastrado (cadastre em Produtos › Serviços).'}</div>`;
  });
  svItens.forEach((it, i) => {
    if (it.tipo === 'produto') svEstAviso(i);
  });
  svTotal(atualizarValor);
}
function svEstAviso(i) {
  const it = svItens[i],
    el = $('sEst' + i);
  if (!el || !it) return;
  const p = prod(it.produtoId);
  if (!p) return;
  const q = num(it.qtd),
    e = nv(p.estoque);
  el.innerHTML =
    e <= 0
      ? '<span style="color:var(--bad)">⚠️ Produto sem estoque no momento</span>'
      : q > e
        ? `<span style="color:var(--warn)">⚠️ Estoque atual: ${fmtQtd(e)} ${esc(p.unidade || 'un')} (menor que a quantidade usada)</span>`
        : `Estoque: ${fmtQtd(e)} ${esc(p.unidade || 'un')}`;
}
function svTotal(atualizarValor) {
  if (!$('sTotGr')) return;
  const sub = k => svItens.filter(i => i.tipo === k).reduce((a, i) => a + num(i.qtd) * num(i.valor), 0),
    sp = sub('produto'),
    sm = sub('mao'),
    tem = svItens.length > 0;
  $('sSubP').innerHTML = svItens.some(i => i.tipo === 'produto')
    ? `<span>Subtotal produtos</span><b>${money(sp)}</b>`
    : '';
  $('sSubM').innerHTML = svItens.some(i => i.tipo === 'mao') ? `<span>Subtotal serviços</span><b>${money(sm)}</b>` : '';
  $('sTotGr').innerHTML = tem
    ? `<div><span>📦 Produtos</span><span>${money(sp)}</span></div><div><span>🛠️ Serviços</span><span>${money(sm)}</span></div><div><b>Total dos itens</b><b>${money(sp + sm)}</b></div>`
    : '';
  if ($('sValHint')) $('sValHint').style.display = tem ? '' : 'none';
  if (atualizarValor && tem && $('sValor')) $('sValor').value = moneyIn(sp + sm);
  svValorUi();
}
/* ---- valor, desconto (R$ ou %) e total ---- */
function svBrutoIni(s) {
  const b =
    s.valorBruto !== undefined && s.valorBruto !== ''
      ? nv(s.valorBruto)
      : s.valor !== undefined && s.valor !== ''
        ? nv(s.valor) + (Number(s.desconto) || 0)
        : null;
  return b === null ? '' : moneyIn(b);
}
function svDescLer(bruto) {
  const t = val('sDesconto');
  if (!t) return { v: 0, pct: 0 };
  if (t.includes('%')) {
    const p = Math.max(0, num(t.replace('%', '')));
    return { v: Math.round(bruto * p) / 100, pct: p };
  }
  return { v: Math.max(0, num(t)), pct: 0 };
}
function svValorFinal() {
  const b = num(val('sValor'));
  return Math.max(0, b - svDescLer(b).v);
}
function svValorUi() {
  const el = $('sTotFinal');
  if (!el) return;
  const b = num(val('sValor')),
    d = svDescLer(b),
    t = Math.max(0, b - d.v);
  el.textContent = money(t);
  const inf = $('sDescInfo');
  if (inf)
    inf.innerHTML =
      d.v > b && b > 0
        ? '<span style="color:var(--bad)">⚠️ O desconto é maior que o valor do serviço.</span>'
        : d.v
          ? `Desconto de <b>${money(d.v)}</b>${b > 0 ? ` (${pct((d.v / b) * 100)}%)` : ''} · de ${money(b)} por <b>${money(t)}</b>`
          : 'Digite o desconto em reais (ex.: 20) ou em porcentagem (ex.: 10%).';
  if ($('sPago') && $('sPago').checked) pagParcInfo('sp', t);
  if ($('sProm') && $('sProm').checked) svPromGerar();
}
/* ---- garantia e reabertura ---- */
function svGarUi() {
  const on = $('sGarOn').checked;
  $('sGarBox').style.display = on ? '' : 'none';
  $('sGarOn').parentNode.classList.toggle('on', on);
  $('sGarOff').parentNode.classList.toggle('on', !on);
  $('sGarHint').style.display = on ? '' : 'none';
}
const garTxt = s => (!ehBarbearia() && s && s.garantiaOn !== false && s.garantia ? s.garantia : '');
const fdh = ms => {
  const d = new Date(ms);
  return d.toLocaleDateString('pt-BR') + ' às ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
};
function registrarReabertura(s, motivo) {
  (s.reaberturas = s.reaberturas || []).push({
    em: Date.now(),
    por: (st.user && st.user.nome) || '',
    motivo,
    antes: {
      data: s.data || '',
      horaFim: s.horaFim || '',
      valor: nv(s.valor),
      pago: !!s.pago,
      pagoEm: s.pagoEm || '',
      formaPag: s.formaPag || '',
      parcelas: s.parcelas || 0,
      proxima: s.proxima || ''
    }
  });
}
function reabrirOS(id) {
  const s = db.servicos.find(x => x.id === id);
  if (!s || !osFeita(s)) return;
  openSheet(
    '🔄 Reabrir serviço nº ' + (s.numero || ''),
    `
  <div class="osorig">🔧 Serviço nº ${s.numero || '—'} · ${esc(cli(s.clienteId)?.nome || '')} · concluído em ${s.data ? fdate(s.data) : '—'}</div>
  <div class="hint" style="margin:0 2px 8px">O serviço volta para <b>Em andamento</b>. A justificativa fica registrada no histórico do serviço com data, hora e quem reabriu.</div>
  ${s.pago ? `<div class="warnbar">💳 Este serviço está marcado como <b>pago</b>. Ao reabrir, o pagamento sai do caixa e precisa ser registrado de novo quando o serviço for concluído. Os dados anteriores ficam guardados no histórico.</div>` : ''}
  <label>Justificativa da reabertura *</label><textarea class="in" id="rbMotivo" style="min-height:110px" placeholder="${ehBarbearia() ? 'Ex: Cliente pediu ajuste no corte.' : 'Ex: Cliente relatou que o ' + tEq() + ' voltou a apresentar o mesmo defeito.'}"></textarea>
  <div class="btns"><button class="btn full" onclick="confirmarReabrirOS('${id}')">🔄 Reabrir serviço</button><button class="btn sec full" onclick="verServico('${id}')">Voltar</button></div>`
  );
}
function confirmarReabrirOS(id) {
  const s = db.servicos.find(x => x.id === id);
  if (!s || !osFeita(s)) return;
  const m = val('rbMotivo');
  if (m.length < 5) {
    toast('Escreva a justificativa da reabertura');
    $('rbMotivo').focus();
    return;
  }
  registrarReabertura(s, m);
  if (s.estBaixa) svEstAplicar(s.estBaixa, -1);
  s.estBaixa = {};
  Object.assign(s, { status: 'andamento', data: '', horaFim: '', pago: false, pagoEm: '', proxima: '', minExec: null });
  if (!s.dataInicio) s.dataInicio = s.reaberturas[s.reaberturas.length - 1].antes.data || today();
  if (s.orcId) {
    const o = db.orcamentos.find(x => x.id === s.orcId);
    if (o && o.status === 'executado') o.status = 'aprovado';
  }
  save();
  render();
  verServico(id);
  toast(`Serviço nº ${s.numero || ''} reaberto`);
}
function reabHtml(s) {
  const l = s.reaberturas || [];
  if (!l.length) return '';
  return `<div class="card"><b style="font-size:14px">🔄 Histórico de reaberturas (${l.length})</b>${l
    .slice()
    .reverse()
    .map(
      r =>
        `<div class="kv" style="align-items:flex-start"><span style="min-width:120px">${fdh(r.em)}${r.por ? `<br><small style="color:var(--mut)">por ${esc(r.por)}</small>` : ''}</span><span style="white-space:pre-line;text-align:right">${esc(r.motivo)}${r.antes && r.antes.data ? `<br><small style="color:var(--mut)">estava concluído em ${fdate(r.antes.data)}${r.antes.pago ? ' · pago ' + money(r.antes.valor) : ''}</small>` : ''}</span></div>`
    )
    .join('')}</div>`;
}
function svAdd(k, id) {
  const x = k === 'produto' ? prod(id) : mao(id);
  if (!x) return;
  const ex = svItens.find(i => i.tipo === k && (k === 'produto' ? i.produtoId === id : i.maoId === id));
  if (ex) ex.qtd = fmtQtd(num(ex.qtd) + 1);
  else
    svItens.push(
      k === 'produto'
        ? {
            tipo: 'produto',
            produtoId: id,
            desc: x.nome,
            unidade: x.unidade || 'un',
            qtd: '1',
            valor: moneyIn(x.preco)
          }
        : {
            tipo: 'mao',
            maoId: id,
            desc: x.nome + (x.descricao ? ' – ' + x.descricao : ''),
            unidade: x.unidade || 'serv',
            qtd: '1',
            valor: moneyIn(x.valor)
          }
    );
  const b = $(k === 'produto' ? 'sPBusca' : 'sMBusca');
  if (b) b.value = '';
  const r = $(k === 'produto' ? 'sPRes' : 'sMRes');
  if (r) r.innerHTML = '';
  svDrawItens(true);
  toast(`${x.nome} adicionado${ex ? ' (+1)' : ''}`);
}
function svItensSalvar() {
  return svItens
    .filter(i => i.desc.trim() || num(i.valor))
    .map(i => {
      const r = { tipo: i.tipo || 'mao', desc: i.desc.trim() || 'Item', qtd: num(i.qtd) || 1, valor: num(i.valor) };
      if (i.produtoId) r.produtoId = i.produtoId;
      if (i.maoId) r.maoId = i.maoId;
      if (i.unidade) r.unidade = i.unidade;
      return r;
    });
}
/* ---- estoque do serviço: baixa ao concluir; s.estBaixa = {produtoId: qtd} do que já foi baixado ---- */
function svEstMapa(itens) {
  const m = {};
  (itens || []).forEach(i => {
    if (i.tipo === 'produto' && i.produtoId)
      m[i.produtoId] = Math.round((nv(m[i.produtoId]) + nv(i.qtd)) * 1000) / 1000;
  });
  return m;
}
function svEstAplicar(m, sinal) {
  Object.keys(m || {}).forEach(pid => {
    const p = prod(pid);
    if (p && p.estoqueOn) p.estoque = Math.round((nv(p.estoque) - sinal * nv(m[pid])) * 1000) / 1000;
  });
}
function itensTotal(itens, desc) {
  return Math.max(
    0,
    (itens || []).reduce((a, i) => a + (Number(i.qtd) || 0) * (Number(i.valor) || 0), 0) - (Number(desc) || 0)
  );
}
function proxNumOS() {
  const usados = db.servicos.map(x => +x.numero || 0);
  const n = Math.max(+db.config.seqOS || 1, usados.length ? Math.max(...usados) + 1 : 1);
  db.config.seqOS = n + 1;
  return n;
}
async function saveServico(id, agendaId, orcId) {
  try {
    return await saveServicoX(id, agendaId, orcId);
  } catch (e) {
    console.error(e);
    const b = $('sSalvar');
    if (b) b.disabled = false;
    toast('Não foi possível salvar o serviço: ' + ((e && e.message) || e));
  }
}
async function saveServicoX(id, agendaId, orcId) {
  if (!formEmpOk()) return;
  const iv = ehBarbearia() ? '' : val('sInt');
  const sit = val('sSit') || 'concluida';
  const ant0 = id ? db.servicos.find(x => x.id === id) : null,
    reabrindo = !!(ant0 && osFeita(ant0) && sit !== 'concluida'),
    motivoReab = val('sReab');
  const bruto = num(val('sValor')),
    dsc = svDescLer(bruto);
  const d = {
    status: sit,
    clienteId: val('sCli'),
    ...svEqLer(),
    dataInicio: sit === 'pendente' ? '' : val('sIni') || val('sData'),
    data: sit === 'concluida' ? val('sData') : '',
    valor: Math.max(0, bruto - dsc.v),
    valorBruto: bruto,
    desconto: dsc.v,
    descontoPct: dsc.pct,
    relatorio: val('sRel'),
    garantiaOn: $('sGarOn') ? $('sGarOn').checked : true,
    tipo: val('sTipo'),
    descricao: svDescAntiga,
    horaInicio: sit === 'pendente' ? '' : val('sIniH'),
    horaFim: sit === 'concluida' ? val('sFimH') : '',
    tecnico: val('sTec'),
    garantia: val('sGar'),
    pago: $('sPago').checked,
    intervalo: iv,
    proxima: iv ? val('sProx') : ''
  };
  {
    const ant = id ? db.servicos.find(x => x.id === id) : null;
    d.pagoEm = d.pago ? (ant && ant.pago && ant.pagoEm) || d.data : '';
  }
  if (!d.clienteId) {
    toast('Selecione o cliente');
    return;
  }
  if (dsc.v > bruto && bruto > 0) {
    toast('O desconto não pode ser maior que o valor do serviço');
    $('sDesconto').focus();
    return;
  }
  if (reabrindo && motivoReab.length < 5) {
    toast('Escreva a justificativa da reabertura do serviço');
    $('sReab').focus();
    $('sReab').scrollIntoView({ block: 'center' });
    return;
  }
  if (!id && !(bruto > 0)) {
    toast('Informe o valor do serviço — não é possível salvar um serviço novo com valor zerado');
    $('sValor').focus();
    $('sValor').scrollIntoView({ block: 'center' });
    return;
  }
  if (barbServ())
    d.tipo =
      svItens
        .filter(i => i.tipo === 'mao' && i.desc.trim())
        .map(i => i.desc.split(' – ')[0].trim())
        .join(' + ') ||
      (id && db.servicos.find(x => x.id === id)?.tipo) ||
      '';
  else {
    if (val('sTipo')) {
      const er = motivoOk('sTipo', $('sTipo').closest('.cpick').dataset.orig);
      if (er) {
        toast(er);
        $('sTipo').focus();
        return;
      }
    }
    d.tipo = val('sTipo');
  }
  if (sit === 'andamento' && !d.dataInicio) {
    toast('Informe a data de início');
    return;
  }
  if (sit === 'concluida' && !d.data) {
    toast('Informe a data de finalização');
    return;
  }
  if (sit === 'concluida' && d.dataInicio > d.data) {
    toast('A data de início não pode ser depois da entrega');
    $('sIni').focus();
    return;
  }
  if (
    sit === 'concluida' &&
    d.horaInicio &&
    d.horaFim &&
    msHora(d.data, d.horaFim) < msHora(d.dataInicio, d.horaInicio)
  ) {
    toast('A hora de entrega é antes do início');
    $('sFimH').focus();
    return;
  }
  if (sit !== 'pendente' && d.horaInicio) d.inicioEm = msHora(d.dataInicio, d.horaInicio);
  {
    const m = minExecOS(d);
    d.minExec = m === null ? null : Math.round(m);
  }
  if (sit !== 'concluida') {
    const ant = id ? db.servicos.find(x => x.id === id) : null;
    Object.assign(d, {
      pago: false,
      pagoEm: '',
      proxima: '',
      formaPag: (ant && ant.formaPag) || '',
      parcelas: (ant && ant.parcelas) || 0
    });
  } else if ($('sProm') && $('sProm').checked) {
    if (!svPromLer(d, id)) return;
  } else if (d.pago) {
    const pg = lerPag('sp');
    if (!pg.formaPag) {
      toast('Escolha a forma de pagamento');
      $('sPagBox').scrollIntoView({ block: 'center' });
      return;
    }
    Object.assign(d, pg);
  } else Object.assign(d, { formaPag: '', parcelas: 0 });
  if (sit === 'concluida' && d.formaPag !== 'promissoria')
    Object.assign(d, { promParcelas: [], promEntrada: 0, promEntForma: '' });
  if (ehOficina()) {
    d.ofic = ofLer();
    ofAtualizarVeiculo(d);
  }
  if (orcId) d.orcId = orcId;
  {
    const itens = svItensSalvar();
    d.itens = itens;
    if (svOrcNum) d.orcNumero = svOrcNum;
  }
  {
    // serviço antigo concluído sem estBaixa (antes desta versão): considera já baixados os itens que tinha
    const legado = !!(ant0 && !ant0.estBaixa && osFeita(ant0)),
      base = ant0 ? ant0.estBaixa || (legado ? svEstMapa(ant0.itens) : {}) : {},
      novo = sit === 'concluida' ? svEstMapa(d.itens) : {};
    if (!(legado && sit !== 'concluida')) {
      svEstAplicar(base, -1);
      svEstAplicar(novo, 1);
    }
    d.estBaixa = novo;
  }
  if (reabrindo) {
    registrarReabertura(ant0, motivoReab);
    if (ant0.orcId) {
      const o = db.orcamentos.find(x => x.id === ant0.orcId);
      if (o && o.status === 'executado') o.status = 'aprovado';
    }
  }
  if (id)
    Object.assign(
      db.servicos.find(x => x.id === id),
      d
    );
  else {
    const s = Object.assign({ id: uid(), numero: proxNumOS(), criado: Date.now(), por: st.user.nome }, d);
    db.servicos.push(s);
    id = s.id;
  }
  if (d.tecnico) db.config.tecnico = d.tecnico;
  {
    const sv0 = db.servicos.find(x => x.id === id);
    const aid = agendaId || (sv0 && sv0.agendaId);
    if (sit === 'concluida' && aid) {
      const a = db.agendamentos.find(x => x.id === aid);
      if (a && a.status === 'agendado') {
        a.status = 'concluido';
        a.servicoId = id;
      }
    } else if (aid) {
      const a = db.agendamentos.find(x => x.id === aid);
      if (a && a.status === 'agendado' && !a.osId) {
        a.osId = id;
        sv0.agendaId = aid;
      }
    }
  }
  if (sit === 'concluida' && orcId) {
    const o = db.orcamentos.find(x => x.id === orcId);
    if (o) o.status = 'executado';
  }
  const sv = db.servicos.find(x => x.id === id),
    fotosOk = !fotosForm.carregando;
  if (fotosOk) {
    sv.fotos = fotosForm.itens.map(f => f.id);
    sv.nFotos = sv.fotos.length;
  }
  save();
  const novas = fotosForm.itens.filter(f => f.novo),
    remover = fotosForm.remover.slice();
  if (novas.length || remover.length) {
    // não espera o envio: o Firestore guarda na fila local e manda quando der (rede lenta/offline não trava mais o formulário)
    const pf = gravarFotos(id, novas, remover).catch(e =>
      toast('Serviço salvo, mas houve erro ao enviar fotos: ' + msgErro(e))
    );
    await Promise.race([pf, new Promise(r => setTimeout(r, 300))]);
  }
  render();
  verServico(id);
  toast(
    (sit !== 'concluida'
      ? 'Serviço salvo · ' + OS_ST[sit][0].toLowerCase()
      : d.proxima
        ? 'Serviço concluído · próxima em ' + fdate(d.proxima)
        : 'Serviço concluído') + (novas.length ? ` · ${novas.length} foto${novas.length > 1 ? 's' : ''}` : '')
  );
}
/* serviço com vários equipamentos: refrigeração e oficina (veículos, motores, cabeçotes) */
const svMultiEq = () => ehRefrigeracao() || ehOficina();
/* equipamento(s) do formulário: vários na refrigeração/oficina, um nos demais ramos */
function svEqLer() {
  const multi = svMultiEq() && $('sEq') && $('sEq').dataset.multi;
  const l = multi ? eqMarcados() : val('sEq') ? [val('sEq')] : [];
  return multi ? { equipIds: l, equipId: l[0] || '', eqRel: eqRelLer() } : { equipIds: l, equipId: l[0] || '' };
}
function servTexto(s) {
  const c = cli(s.clienteId);
  const e = orcEquips(s)[0],
    eqN = orcEquipIds(s).length;
  const ini = s.dataInicio || s.data;
  return `*Serviço${s.numero ? ' nº ' + s.numero : ''}*${s.orcNumero ? ' (orçamento nº ' + s.orcNumero + ')' : ''}${cabEmpresa()}\n\nCliente: ${c ? c.nome : ''}\nSituação: ${OS_ST[osSit(s)][0]}\nInício: ${osSit(s) === 'pendente' || !ini ? '—' : dtHora(ini, s.horaInicio)}\n${tSv('ent')}: ${s.data ? dtHora(s.data, s.horaFim) : '—'}${osFeita(s) && tempoOS(s) ? '\nTempo de execução: ' + tempoOS(s) : ''}${s.tipo ? '\nServiço: ' + s.tipo : ''}${e ? '\n' + tEq(1, eqN > 1) + ': ' + eqNomes(s) : ''}${s.itens && s.itens.length ? '\n\n' + itensTexto(s.itens, s.desconto) : ''}${s.descricao ? '\n\n' + s.descricao : ''}${ofTexto(s)}${s.relatorio ? '\n\n*' + tSv('rel') + '*\n' + s.relatorio : ''}${eqRelTexto(s)}\n\n${nv(s.desconto) > 0 && !(s.itens && s.itens.length) ? `Valor do serviço: ${money(nv(s.valor) + nv(s.desconto))}\nDesconto: -${money(s.desconto)}\n` : ''}${nv(s.desconto) > 0 ? 'Total' : 'Valor'}: ${money(s.valor)}${s.pago ? ' (pago' + (pagTexto(s) ? ' – ' + pagTexto(s) : '') + ')' : ''}${svPromTexto(s)}${garTxt(s) ? '\nGarantia: ' + garTxt(s) : ''}${s.proxima ? '\n\n📅 Próxima manutenção recomendada: ' + fdate(s.proxima) : ''}\n\nObrigado pela preferência!`;
}
function verServico(id) {
  const s = db.servicos.find(x => x.id === id);
  if (!s) return closeSheet();
  const c = cli(s.clienteId);
  const e = orcEquips(s)[0],
    eqN = orcEquipIds(s).length;
  const ini = s.dataInicio || s.data,
    sit = osSit(s),
    feita = sit === 'concluida';
  const orc = s.orcId ? db.orcamentos.find(o => o.id === s.orcId) : null;
  openSheet(
    'Serviço' + (s.numero ? ' nº ' + s.numero : ''),
    `
  ${s.orcId ? `<div class="osorig" ${orc ? `onclick="verOrc('${orc.id}')" style="cursor:pointer"` : ''}>📄 Serviço nº ${s.numero} gerado a partir do orçamento nº ${esc(String(s.orcNumero || orc?.numero || ''))}${orc ? ' <span style="float:right">ver ›</span>' : ''}</div>` : ''}
  ${(() => {
    const ag = s.agendaId ? db.agendamentos.find(a => a.id === s.agendaId) : db.agendamentos.find(a => a.osId === s.id);
    return ag
      ? `<div class="osorig" onclick="verAgenda('${ag.id}')" style="cursor:pointer;background:#eef6ea;color:#2f6b1f">📅 Agendamento vinculado: ${fdate(ag.data)}${ag.hora ? ' às ' + ag.hora : ''} · ${ag.status === 'agendado' ? 'agendado' : ag.status === 'concluido' ? 'concluído' : 'cancelado'}<span style="float:right">ver ›</span></div>`
      : '';
  })()}
  ${
    !feita
      ? `<div class="card osstat ${sit}"><span class="tag ${OS_ST[sit][1]}">${OS_ST[sit][0]}</span> <b>${OS_ST[sit][2]}</b>${(s.reaberturas || []).length ? (r => `<div class="hint" style="margin:4px 0 0;color:var(--warn)">🔄 Reaberto em ${fdh(r.em)}${r.por ? ' por ' + esc(r.por) : ''}: ${esc(r.motivo)}</div>`)(s.reaberturas[s.reaberturas.length - 1]) : ''}${
          sit === 'andamento'
            ? `<div class="hint" style="margin:4px 0 0">Iniciado em ${dtHora(s.dataInicio, s.horaInicio)}${s.iniciadoPor ? ' por ' + esc(s.iniciadoPor) : ''}${s.inicioEm ? ` · <b>em execução há ${fmtMin((Date.now() - s.inicioEm) / 60000)}</b>` : ''}</div>`
            : (() => {
                const ag = agendaDaOS(s);
                return ag
                  ? `<div class="hint" style="margin:4px 0 0">📅 Atendimento agendado para <b>${fdate(ag.data)}${ag.hora ? ' às ' + ag.hora : ''}</b> · <button class="mutlink" onclick="verAgenda('${ag.id}')">ver agendamento</button></div>`
                  : '<div class="hint" style="margin:4px 0 0">Ainda sem data de atendimento agendada.</div>';
              })() +
              '<div class="hint" style="margin:2px 0 0">O serviço fica pendente até você iniciar o atendimento.</div>'
        }
    ${sit === 'pendente' && pode('servicos') ? `<div class="btns" style="margin-top:10px"><button class="btn sec" onclick="agendarOS('${id}')">${ic('cal')}${agendaDaOS(s) ? 'Reagendar' : 'Agendar'}</button><button class="btn" onclick="iniciarOS('${id}')">▶ Iniciar atendimento</button></div>` : ''}
    ${sit === 'andamento' && pode('servicos') ? `<button class="btn ok w" style="margin-top:10px" onclick="formServico('${id}',{finalizar:true})">${ic('check')}Finalizar serviço</button>` : ''}</div>`
      : ''
  }
  ${s.itens && s.itens.length ? `<div class="card osit"><b style="font-size:14px">Produtos e serviços${s.orcNumero ? ` <span class="hint" style="font-weight:400">· do orçamento nº ${esc(String(s.orcNumero))}</span>` : ''}</b><div style="margin-top:8px">${itensHtml(s.itens, s.desconto, itensTotal(s.itens, s.desconto), true)}</div>${Math.abs(itensTotal(s.itens, s.desconto) - nv(s.valor)) > 0.009 ? `<div class="hint">Valor final do serviço: <b>${money(s.valor)}</b></div>` : ''}</div>` : ''}
  <div class="card">
   <div class="kv"><span>${tCli(1)}</span><span><button class="mutlink" onclick="verCliente('${s.clienteId}')">${esc(c ? c.nome : '—')}</button></span></div>
   <div class="kv"><span>Situação</span><span class="tag ${OS_ST[sit][1]}">${OS_ST[sit][0]}</span></div>
   <div class="kv"><span>Início do atendimento</span><span>${sit === 'pendente' ? '—' : dtHora(ini, s.horaInicio)}</span></div>
   <div class="kv"><span>${tSv('entF')}</span><span>${s.data ? dtHora(s.data, s.horaFim) : '—'}</span></div>
   ${feita ? `<div class="kv"><span>Tempo de execução</span><span><b>${tempoOS(Object.assign({}, s, { dataInicio: ini })) || '—'}</b></span></div>` : ''}
   ${s.tipo ? `<div class="kv"><span>Tipo</span><span>${esc(s.tipo)}</span></div>` : ''}
   ${e ? `<div class="kv"><span>${tEq(1, eqN > 1)}</span><span>${esc(eqNomes(s))}</span></div>` : ''}
   ${s.descricao ? `<div class="kv"><span>${s.itens && s.itens.length ? 'Observações' : 'Descrição'}</span><span style="white-space:pre-line">${esc(s.descricao)}</span></div>` : ''}
   ${s.tecnico ? `<div class="kv"><span>${tSv('tec')}</span><span>${esc(s.tecnico)}</span></div>` : ''}
   ${s.por ? `<div class="kv"><span>Registrado por</span><span>${esc(s.por)}</span></div>` : ''}${garTxt(s) ? `<div class="kv"><span>Garantia</span><span>${esc(garTxt(s))}</span></div>` : ''}
   ${nv(s.desconto) > 0 && !(s.itens && s.itens.length) ? `<div class="kv"><span>Valor do serviço</span><span>${money(nv(s.valor) + nv(s.desconto))}</span></div><div class="kv"><span>Desconto${s.descontoPct ? ' (' + pct(s.descontoPct) + '%)' : ''}</span><span style="color:var(--bad)">- ${money(s.desconto)}</span></div>` : ''}
   <div class="kv"><span>${nv(s.desconto) > 0 ? 'Total' : 'Valor'}</span><span><b>${money(s.valor)}</b> ${!feita ? '' : ehPromSv(s) ? svPromTag(s) : s.pago ? '<span class="tag ok">Pago</span>' : '<span class="tag warn">A receber</span>'}</span></div>
   ${s.pago && pagTexto(s) ? `<div class="kv"><span>Pagamento</span><span>${esc(pagTexto(s))}${s.pagoEm ? ` · ${fdate(s.pagoEm)}` : ''}</span></div>` : ''}
  </div>
  ${svPromHtml(s)}
  ${typeof nfseBloco === 'function' ? nfseBloco('serv', id) : ''}
  ${ofHtml(s)}
  ${s.relatorio ? `<div class="card"><b style="font-size:14px">📝 ${tSv('rel')}</b><div style="white-space:pre-line;margin-top:8px;font-size:14px;line-height:1.5">${esc(s.relatorio)}</div></div>` : ''}
  ${eqRelHtml(s)}
  ${s.proxima && !ehBarbearia() ? `<div class="next" style="margin:0 0 10px">📅 Próxima manutenção: <b>${fdate(s.proxima)}</b></div>` : ''}
  ${reabHtml(s)}
  ${s.nFotos ? `<div class="card"><b style="font-size:14px">📷 Fotos de evidência (${s.nFotos})</b><div class="evid" id="vFotos" style="margin-top:8px">${carregando('')}</div></div>` : ''}
  ${feita && !s.pago && !ehPromSv(s) && pode('financeiro') ? `<button class="btn ok w" onclick="marcarPago('${id}')">${ic('check')}Marcar como pago</button>` : ''}
  <div class="btns">${c && c.telefone ? `<a class="btn sec" target="_blank" rel="noopener" href="${waLink(c.telefone, servTexto(s))}">${ic('wa')}${feita ? 'Enviar recibo' : 'Enviar serviço'}</a>` : ''}<button class="btn sec ${c && c.telefone ? '' : 'full'}" onclick="copyText(servTexto(db.servicos.find(x=>x.id==='${id}')))">${ic('copy')}Copiar</button>
  <button class="btn full" onclick="pdfOSOpcoes('${id}')">📄 Exportar PDF do serviço</button>
  <button class="btn sec" onclick="formServico('${id}')">${ic('edit')}Editar</button><button class="btn ghost" onclick="delServico('${id}')">${ic('trash')}Excluir</button>
  ${feita && pode('servicos') ? `<button class="btn sec full" onclick="reabrirOS('${id}')">🔄 Reabrir serviço</button>` : ''}</div>`
  );
  if (s.nFotos)
    carregarFotosServico(id)
      .then(l => {
        const el = $('vFotos');
        if (!el) return;
        window._fotosView = l;
        el.innerHTML =
          l
            .map(
              (f, i) =>
                `<button class="evth" onclick="verFoto(${i})" style="background-image:url('${f.data}')"></button>`
            )
            .join('') || '<div class="hint">Fotos não encontradas.</div>';
      })
      .catch(e => {
        const el = $('vFotos');
        if (el) el.innerHTML = `<div class="hint">${esc(msgErro(e))}</div>`;
      });
}
function delServico(id) {
  const sv = db.servicos.find(x => x.id === id);
  askConfirm(
    'Excluir este serviço' + (sv && sv.nFotos ? ` e as ${sv.nFotos} foto(s) dele` : '') + '?',
    () => {
      if (sv && sv.estBaixa) svEstAplicar(sv.estBaixa, -1);
      db.servicos = db.servicos.filter(x => x.id !== id);
      save();
      if (sv && sv.nFotos) gravarFotos(id, [], (sv.fotos || []).slice()).catch(() => {});
      closeSheet();
      render();
    },
    'Excluir'
  );
}
/* opções do PDF do serviço: baixar ou enviar no WhatsApp */
function pdfOSOpcoes(id) {
  const s = db.servicos.find(x => x.id === id);
  if (!s) return;
  const c = cli(s.clienteId);
  openSheet(
    '📄 PDF do serviço',
    `<div class="btns"><button class="btn full" onclick="exportarPdfOS('${id}',1)">${ic('wa')}Enviar PDF no WhatsApp</button>
  <button class="btn sec full" onclick="exportarPdfOS('${id}')">📄 Baixar PDF</button>
  <button class="btn ghost full" onclick="verServico('${id}')">Voltar</button></div>
  ${c && c.telefone ? '' : '<div class="hint">Este cliente não tem telefone cadastrado — o envio abre o compartilhamento do celular.</div>'}`
  );
}
