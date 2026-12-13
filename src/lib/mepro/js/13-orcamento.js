/* ---------- ORÇAMENTO ---------- */
let orcItens = [];
function formOrc(id, pre = {}) {
  if (!recGuard('orcamentos')) return;
  if (needClient()) return;
  const o = id
    ? db.orcamentos.find(x => x.id === id)
    : Object.assign({ data: today(), validade: addDays(today(), 15), desconto: 0, itens: [] }, pre);
  orcItens = JSON.parse(JSON.stringify(o.itens || [])).map(i =>
    Object.assign(i, {
      tipo: tipoIt(i),
      qtd: String(i.qtd).replace('.', ','),
      valor: typeof i.valor === 'number' ? moneyIn(i.valor) : i.valor
    })
  );
  openSheet(
    id ? 'Editar orçamento #' + o.numero : 'Novo orçamento',
    `
  <label>Cliente *</label>${cliPicker('oCli', 'oEq', o.clienteId)}
  <div${eqHide()}><label>${tEq(1, 1)} <span style="font-weight:400;color:var(--mut)">(marque um ou mais)</span></label><div id="oEq" data-multi="1">${eqChecks(o.clienteId, orcEquipIds(o), o.eqRel)}</div></div>
  <div class="row"><div><label>Data</label><input class="in" type="date" id="oData" value="${o.data}"></div><div><label>Válido até</label><input class="in" type="date" id="oVal" value="${o.validade || ''}"></div></div>
  <div class="obloco produto"><div class="obh">📦 Produtos</div>
   <div class="pdv"><input class="in" id="oPBusca" type="search" autocomplete="off" placeholder="🔎 Buscar produto cadastrado (nome ou código)" oninput="orcBuscar('produto')" onfocus="orcBuscar('produto')" onblur="orcFechar('produto')" onkeydown="if(event.key==='Enter'){event.preventDefault();orcEnter('produto')}"><div id="oPRes" class="pdvres"></div></div>
   <div id="oItensP"></div><div class="isub" id="oSubP"></div></div>
  <div class="obloco mao"><div class="obh">🛠️ Serviços</div>
   <div class="pdv" style="${recOn('maoobra') ? '' : 'display:none'}"><input class="in" id="oMBusca" type="search" autocomplete="off" placeholder="🔎 Buscar serviço cadastrado" oninput="orcBuscar('mao')" onfocus="orcBuscar('mao')" onblur="orcFechar('mao')" onkeydown="if(event.key==='Enter'){event.preventDefault();orcEnter('mao')}"><div id="oMRes" class="pdvres"></div></div>
   <div id="oMChips"></div>
   <div id="oItensM"></div><div class="isub" id="oSubM"></div>
   <button type="button" class="mutlink" style="margin-top:4px" onclick="orcItens.push({tipo:'mao',desc:'',qtd:'1',valor:''});drawItens();setTimeout(()=>{const l=document.querySelectorAll('#oItensM .irow input');l.length&&l[l.length-3].focus()},50)">＋ Item avulso (não cadastrado)</button></div>
  <label>Desconto (R$)</label><input class="in" id="oDesc" inputmode="decimal" value="${o.desconto || ''}" oninput="drawTotal()">
  ${pagCampos('op', o.formaPag || '', o.parcelas || 2, 'orcTotalForm()', true)}
  ${!o.formaPag && o.pagamento && id ? `<div class="hint" id="opAntigo">Informado antes: ${esc(o.pagamento)}</div>` : ''}
  <label>Observações / garantia</label><textarea class="in" id="oObs" placeholder="Ex: Garantia de 90 dias para o serviço.">${esc(o.obs ?? 'Garantia de 90 dias para os serviços.')}</textarea>
  <div class="itot" id="oTotGr"></div>
  <div class="total"><span>Total</span><span id="oTot"></span></div>
  <div class="btns"><button class="btn full" onclick="saveOrc('${id || ''}')">${ic('check')}Salvar orçamento</button></div>`
  );
  drawItens();
  eqContar();
}
function num(v) {
  return Number(String(v).replace(/\./g, '').replace(',', '.')) || 0;
}
function drawItens() {
  const linha = (it, i) => {
    const p = it.tipo === 'produto' && it.produtoId ? prod(it.produtoId) : null,
      est = p && p.estoqueOn ? nv(p.estoque) : null;
    return `<div class="irow"><input class="in" value="${esc(it.desc)}" placeholder="${it.tipo === 'produto' ? 'Produto' : 'Descrição do serviço'}" oninput="orcItens[${i}].desc=this.value"><input class="in" inputmode="decimal" value="${esc(it.qtd)}" oninput="orcItens[${i}].qtd=this.value;drawTotal();orcEstAviso(${i})"><input class="in" inputmode="decimal" value="${esc(it.valor)}" placeholder="0,00" oninput="orcItens[${i}].valor=this.value;drawTotal()"><button class="del" onclick="orcItens.splice(${i},1);drawItens()" aria-label="Remover">${ic('trash')}</button></div>${est !== null ? `<div class="hint iest" id="oEst${i}" style="margin:-3px 2px 6px"></div>` : ''}`;
  };
  const cab = `<div class="irow ihead"><span>Descrição</span><span>Qtd</span><span>Valor un.</span><span></span></div>`;
  ['produto', 'mao'].forEach(k => {
    const el = $(k === 'produto' ? 'oItensP' : 'oItensM');
    const h = orcItens.map((it, i) => (it.tipo === k ? linha(it, i) : '')).join('');
    el.innerHTML = h
      ? cab + h
      : `<div class="hint" style="margin:6px 2px">${k === 'produto' ? ((db.produtos || []).length ? 'Nenhum produto no orçamento.' : 'Nenhum produto cadastrado ainda (cadastre em Produtos).') : 'Nenhum serviço no orçamento.'}</div>`;
  });
  orcItens.forEach((it, i) => {
    if (it.tipo === 'produto') orcEstAviso(i);
  });
  const ch = $('oMChips');
  if (ch && !recOn('maoobra')) ch.innerHTML = '';
  else if (ch) {
    const ms = (db.maoobra || [])
      .filter(m => m.ativo !== false)
      .sort((a, b) => a.nome.localeCompare(b.nome))
      .slice(0, 10);
    ch.innerHTML = (db.maoobra || []).length
      ? ''
      : `<div class="hint" style="margin:6px 2px">Nenhum serviço cadastrado. ${pode('produtos') ? `<button type="button" class="mutlink" onclick="closeSheet();st.f.catalogo='mao';go('produtos')">Cadastrar agora</button>` : ''}</div>`;
  }
  drawTotal();
}
function orcEstAviso(i) {
  const it = orcItens[i],
    el = $('oEst' + i);
  if (!el) return;
  const p = prod(it.produtoId);
  if (!p) return;
  const q = num(it.qtd),
    e = nv(p.estoque);
  el.innerHTML =
    e <= 0
      ? '<span style="color:var(--bad)">⚠️ Produto sem estoque no momento</span>'
      : q > e
        ? `<span style="color:var(--warn)">⚠️ Estoque atual: ${fmtQtd(e)} ${esc(p.unidade || 'un')} (menor que a quantidade orçada)</span>`
        : `Estoque: ${fmtQtd(e)} ${esc(p.unidade || 'un')}`;
}
function orcLista(k, q) {
  const n = semAcento(q).trim();
  const base =
    k === 'produto'
      ? (db.produtos || []).filter(p => p.ativo !== false)
      : (db.maoobra || []).filter(m => m.ativo !== false);
  return base
    .filter(
      x =>
        !n ||
        semAcento(x.nome + ' ' + (x.codigo || '') + ' ' + (x.codInterno || '') + ' ' + (x.categoria || '')).includes(n)
    )
    .sort((a, b) => a.nome.localeCompare(b.nome));
}
function orcBuscar(k, pre = 'o', add = 'orcAdd') {
  const el = $(pre + (k === 'produto' ? 'PRes' : 'MRes'));
  if (!el) return;
  const q = val(pre + (k === 'produto' ? 'PBusca' : 'MBusca')),
    l = orcLista(k, q);
  if (!l.length) {
    el.innerHTML = `<div class="hint" style="margin:6px">${(k === 'produto' ? db.produtos : db.maoobra || []).length ? 'Nada encontrado.' : k === 'produto' ? 'Nenhum produto cadastrado.' : 'Nenhum serviço cadastrado.'}</div>`;
    return;
  }
  el.innerHTML =
    l
      .slice(0, 8)
      .map(x =>
        k === 'produto'
          ? `<button type="button" class="pdvp" onmousedown="event.preventDefault()" onclick="${add}('produto','${x.id}')">${x.foto ? `<span class="pthumb" style="background-image:url('${x.foto}')"></span>` : ''}<span class="pn"><b>${esc(x.nome)}</b><small>${[x.codInterno ? esc(x.codInterno) : '', x.codigo ? 'Cód. ' + esc(x.codigo) : '', x.estoqueOn ? `<span style="color:var(--${nv(x.estoque) <= 0 ? 'bad' : 'mut'})">estoque ${fmtQtd(x.estoque)} ${esc(x.unidade || 'un')}</span>` : ''].filter(Boolean).join(' · ')}</small></span><span class="pp">${money(x.preco)}<small>/${esc(x.unidade || 'un')}</small></span><span class="pa">＋</span></button>`
          : `<button type="button" class="pdvp" onmousedown="event.preventDefault()" onclick="${add}('mao','${x.id}')"><span class="pn"><b>${esc(x.nome)}</b><small>${[x.categoria ? esc(x.categoria) : '', x.tempo ? '⏱ ' + esc(x.tempo) : ''].filter(Boolean).join(' · ')}</small></span><span class="pp">${money(x.valor)}<small>/${unMao(x.unidade)}</small></span><span class="pa">＋</span></button>`
      )
      .join('') +
    (l.length > 8
      ? `<div class="hint" style="margin:4px 6px">Mostrando 8 de ${l.length}. Digite para filtrar.</div>`
      : '');
}
function orcFechar(k, pre = 'o') {
  setTimeout(() => {
    const el = $(pre + (k === 'produto' ? 'PRes' : 'MRes')),
      inp = $(pre + (k === 'produto' ? 'PBusca' : 'MBusca'));
    if (el && inp && document.activeElement !== inp) el.innerHTML = '';
  }, 200);
}
function orcEnter(k, pre = 'o', add = orcAdd) {
  const q = val(pre + (k === 'produto' ? 'PBusca' : 'MBusca')),
    l = orcLista(k, q);
  if (l.length === 1 || (l[0] && [l[0].codigo, l[0].codInterno].some(c => c && semAcento(c) === semAcento(q).trim())))
    add(k, l[0].id);
  else if (!l.length) toast('Nada encontrado');
}
function orcAdd(k, id) {
  const x = k === 'produto' ? prod(id) : mao(id);
  if (!x) return;
  const ex = orcItens.find(i => i.tipo === k && (k === 'produto' ? i.produtoId === id : i.maoId === id));
  if (ex) ex.qtd = fmtQtd(num(ex.qtd) + 1);
  else
    orcItens.push(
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
  const b = $(k === 'produto' ? 'oPBusca' : 'oMBusca');
  if (b) b.value = '';
  const r = $(k === 'produto' ? 'oPRes' : 'oMRes');
  if (r) r.innerHTML = '';
  drawItens();
  toast(`${x.nome} adicionado${ex ? ' (+1)' : ''}`);
}
/* ---- itens rápidos do orçamento (por empresa, salvos na nuvem) ---- */
let rapEditando = false;
function itensRapidos() {
  return Array.isArray(db.config.itensRapidos)
    ? db.config.itensRapidos
    : modelosItens().map(([desc, valor]) => ({ desc, valor }));
}
function rapRender() {
  const el = $('oRap');
  if (!el) return;
  const l = itensRapidos();
  if (!rapEditando) {
    el.innerHTML = `<div class="raphead"><span class="hint" style="margin:0">Itens rápidos (toque para adicionar):</span>${pode('orcamentos') ? `<button type="button" class="mutlink" onclick="rapEditando=true;rapRender()">✎ Editar</button>` : ''}</div>
    <div class="chips" style="flex-wrap:wrap">${l.map((it, i) => `<button type="button" class="chip" onclick="addModelo(${i})">${esc(it.desc)}</button>`).join('') || '<span class="hint">Nenhum item rápido. Toque em ✎ Editar para criar.</span>'}</div>`;
    return;
  }
  el.innerHTML = `<div class="rapbox"><div class="raphead"><b style="font-size:14px">Editar itens rápidos</b><button type="button" class="btn" style="padding:6px 12px" onclick="rapEditando=false;rapRender()">Concluir</button></div>
    <div class="hint" style="margin:2px 0 8px">Toque no × para remover. Os itens valem para todos os orçamentos desta empresa.</div>
    <div class="chips" style="flex-wrap:wrap">${l.map((it, i) => `<span class="chip rapchip">${esc(it.desc)} · ${money(it.valor)}<button type="button" aria-label="Remover ${esc(it.desc)}" onclick="rapDel(${i})">×</button></span>`).join('') || '<span class="hint">Nenhum item.</span>'}</div>
    <label style="margin-top:10px">Novo item rápido</label>
    <input class="in" id="rapDesc" placeholder="Descrição (ex: ${ehOficina() ? 'Troca de pastilhas de freio' : 'Limpeza split 30.000 BTUs'})" onkeydown="if(event.key==='Enter'){event.preventDefault();$('rapVal').focus()}">
    <div class="row" style="margin-top:6px"><input class="in" id="rapVal" inputmode="decimal" placeholder="Valor (R$)" onkeydown="if(event.key==='Enter'){event.preventDefault();rapAdd()}"><button type="button" class="btn" style="flex:0 0 auto" onclick="rapAdd()">${ic('plus')}Adicionar</button></div>
    <button type="button" class="mutlink" style="margin-top:10px" onclick="rapPadrao()">Restaurar itens padrão</button></div>`;
}
function rapSalvar(l) {
  db.config.itensRapidos = l;
  save();
  rapRender();
}
function rapAdd() {
  const desc = val('rapDesc'),
    v = num(val('rapVal'));
  if (!desc) {
    toast('Informe a descrição do item');
    $('rapDesc').focus();
    return;
  }
  if (itensRapidos().some(x => semAcento(x.desc) === semAcento(desc))) {
    toast('Já existe um item com essa descrição');
    return;
  }
  rapSalvar([...itensRapidos(), { desc, valor: v }]);
  toast('Item rápido adicionado');
  setTimeout(() => $('rapDesc') && $('rapDesc').focus(), 50);
}
function rapDel(i) {
  const l = itensRapidos().slice(),
    it = l[i];
  if (!it) return;
  askConfirm(
    `Remover o item rápido "${it.desc}"?`,
    () => {
      l.splice(i, 1);
      rapSalvar(l);
      toast('Item removido');
    },
    'Remover'
  );
}
function rapPadrao() {
  askConfirm(
    'Voltar para a lista padrão de itens rápidos? Os itens personalizados serão substituídos.',
    () => {
      rapSalvar(modelosItens().map(([desc, valor]) => ({ desc, valor })));
      toast('Itens padrão restaurados');
    },
    'Restaurar'
  );
}
function addModelo(i) {
  const rq = itensRapidos()[i];
  if (!rq) return;
  const d = rq.desc,
    v = Number(rq.valor) || 0;
  const empty = orcItens.findIndex(x => !x.desc && !x.valor);
  const it = { tipo: 'mao', desc: d, qtd: '1', valor: String(v).replace('.', ',') };
  if (empty >= 0) orcItens[empty] = it;
  else orcItens.push(it);
  drawItens();
  toast('Item adicionado – ajuste o valor se precisar');
}
function orcTotalForm() {
  const sub = orcItens.reduce((a, i) => a + num(i.qtd) * num(i.valor), 0);
  return Math.max(0, sub - num(val('oDesc')));
}
function drawTotal() {
  const t = orcTotalForm(),
    sub = k => orcItens.filter(i => i.tipo === k).reduce((a, i) => a + num(i.qtd) * num(i.valor), 0),
    sp = sub('produto'),
    sm = sub('mao'),
    dc = num(val('oDesc'));
  if ($('oSubP'))
    $('oSubP').innerHTML = orcItens.some(i => i.tipo === 'produto')
      ? `<span>Subtotal produtos</span><b>${money(sp)}</b>`
      : '';
  if ($('oSubM'))
    $('oSubM').innerHTML = orcItens.some(i => i.tipo === 'mao')
      ? `<span>Subtotal serviços</span><b>${money(sm)}</b>`
      : '';
  if ($('oTotGr'))
    $('oTotGr').innerHTML =
      `<div><span>📦 Produtos</span><span>${money(sp)}</span></div><div><span>🛠️ Serviços</span><span>${money(sm)}</span></div>${dc ? `<div><span>Desconto</span><span>- ${money(dc)}</span></div>` : ''}`;
  $('oTot').textContent = money(t);
  if ($('opParcInfo')) pagParcInfo('op', t);
}
function saveOrc(id) {
  if (!formEmpOk()) return;
  const itens = orcItens
    .filter(i => i.desc.trim() || num(i.valor))
    .map(i => {
      const r = { tipo: i.tipo || 'mao', desc: i.desc.trim() || 'Item', qtd: num(i.qtd) || 1, valor: num(i.valor) };
      if (i.produtoId) r.produtoId = i.produtoId;
      if (i.maoId) r.maoId = i.maoId;
      if (i.unidade) r.unidade = i.unidade;
      return r;
    });
  const eqs = eqMarcados();
  const d = {
    clienteId: val('oCli'),
    equipIds: eqs,
    equipId: eqs[0] || '',
    eqRel: eqRelLer(),
    data: val('oData') || today(),
    validade: val('oVal'),
    itens,
    desconto: num(val('oDesc')),
    obs: val('oObs')
  };
  {
    const pg = lerPag('op'),
      ant = id ? db.orcamentos.find(x => x.id === id) : null;
    d.formaPag = pg.formaPag;
    d.parcelas = pg.parcelas;
    d.pagamento = pg.formaPag
      ? pagTextoOrc(pg.formaPag, pg.parcelas, orcTotalForm())
      : ant && !ant.formaPag
        ? ant.pagamento || ''
        : '';
  }
  if (!d.clienteId) {
    toast('Selecione o cliente');
    return;
  }
  if (!itens.length) {
    toast('Adicione pelo menos um item');
    return;
  }
  if (id)
    Object.assign(
      db.orcamentos.find(x => x.id === id),
      d
    );
  else {
    const o = Object.assign(
      { id: uid(), numero: db.config.seqOrc++, status: 'pendente', criado: Date.now(), por: st.user.nome },
      d
    );
    db.orcamentos.push(o);
    id = o.id;
  }
  save();
  render();
  verOrc(id);
  toast('Orçamento salvo');
}
function cabEmpresa() {
  const e = emp();
  return [
    e.nome,
    docEmp(e) ? docEmp(e).tipo + ': ' + docEmp(e).num : '',
    enderecoCompleto(e),
    e.telefone ? 'Tel: ' + e.telefone : ''
  ]
    .filter(Boolean)
    .map(x => '\n' + x)
    .join('');
}
function orcTexto(o) {
  const c = cli(o.clienteId);
  const es = orcEquips(o);
  let t = `*ORÇAMENTO #${o.numero}*${cabEmpresa()}\n\nCliente: ${c ? c.nome : ''}\nData: ${fdate(o.data)}${es.length === 1 ? '\n' + tEq(1) + ': ' + equipName(es[0]) : es.length ? '\n' + tEq(1, 1) + ':\n' + es.map(e => '  - ' + equipName(e)).join('\n') : ''}\n\n`;
  t += itensTexto(o.itens, o.desconto);
  t += `\n\n*TOTAL: ${money(orcTotal(o))}*`;
  if (o.pagamento) t += `\nPagamento: ${o.pagamento}`;
  if (o.validade) t += `\nVálido até: ${fdate(o.validade)}`;
  if (o.obs) t += `\n\n${o.obs}`;
  t += eqRelTexto(o);
  return t;
}
function verOrc(id) {
  const o = db.orcamentos.find(x => x.id === id);
  if (!o) return closeSheet();
  const c = cli(o.clienteId);
  const es = orcEquips(o);
  const [sl, sc] = ORC_ST[o.status];
  openSheet(
    'Orçamento #' + o.numero,
    `
  <div class="card">
   <div class="kv"><span>Cliente</span><span><button class="mutlink" onclick="verCliente('${o.clienteId}')">${esc(c ? c.nome : '—')}</button></span></div>
   <div class="kv"><span>Data</span><span>${fdate(o.data)}</span></div>
   ${o.validade ? `<div class="kv"><span>Validade</span><span>${fdate(o.validade)}${o.status === 'pendente' && o.validade < today() ? ' <span class="tag bad">vencido</span>' : ''}</span></div>` : ''}
   ${es.length ? `<div class="kv"><span>${es.length > 1 ? tEq(1, 1) + ' (' + es.length + ')' : tEq(1)}</span><span style="text-align:right">${es.map(e => esc(equipName(e))).join('<br>')}</span></div>` : ''}
   <div class="kv"><span>Status</span><span class="tag ${sc}">${sl}</span></div>
  </div>
  <div class="card">
   ${itensHtml(o.itens, o.desconto, orcTotal(o))}
   ${o.pagamento ? `<div class="hint">Pagamento: ${esc(o.pagamento)}</div>` : ''}${o.obs ? `<div class="hint">${esc(o.obs)}</div>` : ''}
  </div>
  ${eqRelHtml(o)}
  ${o.status === 'pendente' ? `<div class="btns" style="margin-top:0"><button class="btn ok" onclick="setOrc('${id}','aprovado')">${ic('check')}Aprovado</button><button class="btn bad" onclick="setOrc('${id}','recusado')">Recusado</button></div>` : ''}
  ${(() => {
    const os = osDoOrc(id);
    return os
      ? `<div class="osorig" onclick="verServico('${os.id}')" style="cursor:pointer">🔧 Serviço nº ${os.numero} gerado a partir deste orçamento (nº ${o.numero}) · <span class="tag ${OS_ST[osSit(os)][1]}">${OS_ST[osSit(os)][0]}</span><span style="float:right">ver ›</span></div>`
      : '';
  })()}
  ${
    o.status === 'aprovado'
      ? `<div class="btns" style="margin-top:0">${(() => {
          const os = osDoOrc(id),
            ag = os && agendaDaOS(os);
          return os && osSit(os) === 'pendente'
            ? `<button class="btn" onclick="agendarOS('${os.id}')">${ic('cal')}${ag ? 'Reagendar' : 'Agendar'}</button>`
            : !os
              ? `<button class="btn" onclick="closeSheet();formAgenda(null,{clienteId:'${o.clienteId}',equipId:'${o.equipId || ''}',orcId:'${id}',tipo:'${tipoDoOrc(o)}'})">${ic('cal')}Agendar</button>`
              : '';
        })()}${(() => {
          const os = osDoOrc(id);
          return !os
            ? `<button class="btn ok" onclick="execOrc('${id}')">${ic('tool')}Executado</button>`
            : osSit(os) === 'pendente'
              ? `<button class="btn ok" onclick="iniciarOS('${os.id}')">▶ Iniciar serviço ${os.numero}</button>`
              : `<button class="btn ok" onclick="execOrc('${id}')">${ic('check')}Finalizar serviço ${os.numero}</button>`;
        })()}</div>`
      : ''
  }
  <div class="btns">${c && c.telefone ? `<a class="btn sec" target="_blank" rel="noopener" href="${waLink(c.telefone, orcTexto(o))}">${ic('wa')}Enviar</a>` : ''}<button class="btn sec ${c && c.telefone ? '' : 'full'}" onclick="copyText(orcTexto(db.orcamentos.find(x=>x.id==='${id}')))">${ic('copy')}Copiar texto</button>
  <button class="btn full" onclick="exportarPdfOrc('${id}')">📄 Exportar PDF com assinaturas</button>
  <button class="btn sec" onclick="formOrc('${id}')">${ic('edit')}Editar</button><button class="btn sec" onclick="dupOrc('${id}')">${ic('copy')}Duplicar</button>
  ${o.status !== 'pendente' ? `<button class="btn sec full" onclick="setOrc('${id}','pendente')">Voltar para pendente</button>` : ''}
  <button class="btn ghost full" onclick="delOrc('${id}')">${ic('trash')}Excluir</button></div>`
  );
}
function tipoDoOrc(o) {
  return (
    tiposServ().find(t => o.itens.some(i => i.desc.toLowerCase().includes(t.split(' ')[0].toLowerCase()))) ||
    servPadrao()
  );
}
function gerarOSdoOrc(o) {
  const es = orcEquips(o);
  const os = {
    id: uid(),
    numero: proxNumOS(),
    criado: Date.now(),
    por: st.user.nome,
    status: 'pendente',
    orcId: o.id,
    orcNumero: o.numero,
    clienteId: o.clienteId,
    equipId: orcEquipIds(o)[0] || '',
    equipIds: orcEquipIds(o),
    eqRel: Object.assign({}, o.eqRel),
    dataInicio: '',
    data: '',
    valor: orcTotal(o),
    tipo: tipoDoOrc(o),
    itens: JSON.parse(JSON.stringify(o.itens || [])),
    desconto: Number(o.desconto) || 0,
    descricao: es.length > 1 ? tEq(1, 1) + ': ' + es.map(equipName).join('; ') : '',
    pago: false,
    formaPag: o.formaPag || '',
    parcelas: o.parcelas || 0,
    intervalo: String(db.config.intervaloPadrao),
    proxima: '',
    garantia: '90 dias',
    tecnico: ''
  };
  db.servicos.push(os);
  return os;
}
function setOrc(id, s) {
  const o = db.orcamentos.find(x => x.id === id);
  const ant = o.status;
  o.status = s;
  let msg = 'Status: ' + ORC_ST[s][0];
  if (s === 'aprovado') {
    let os = osDoOrc(id);
    if (!os) {
      os = gerarOSdoOrc(o);
      msg = `✓ Orçamento aprovado · Serviço nº ${os.numero} gerado a partir do orçamento nº ${o.numero}`;
      save();
      render();
      toast(msg);
      return posAprovacao(o.id, os.id);
    }
  } else if (ant === 'aprovado') {
    const os = osDoOrc(id);
    if (os && osSit(os) === 'pendente') {
      db.servicos = db.servicos.filter(x => x !== os);
      msg += ` · serviço nº ${os.numero} cancelado`;
    } else if (os && osSit(os) === 'andamento') msg += ` · atenção: o serviço nº ${os.numero} já está em andamento`;
  }
  save();
  render();
  verOrc(id);
  toast(msg);
}
function posAprovacao(oid, sid) {
  const o = db.orcamentos.find(x => x.id === oid),
    s = db.servicos.find(x => x.id === sid);
  if (!o || !s) return;
  openSheet(
    '✓ Orçamento aprovado',
    `
  <div class="card osstat pendente" style="margin-top:0"><b>Serviço nº ${s.numero} gerado</b><div class="hint" style="margin:4px 0 0">A partir do orçamento nº ${o.numero} · ${esc(cli(s.clienteId)?.nome || '')} · ${money(s.valor)}</div>
   <div style="margin-top:8px"><span class="tag warn">Pendente</span> <span class="hint">O serviço fica pendente até você iniciar o atendimento.</span></div></div>
  <div class="hint" style="margin:4px 2px 10px">Deseja agendar a data do atendimento agora?</div>
  <div class="btns"><button class="btn full" onclick="agendarOS('${sid}')">${ic('cal')}Agendar atendimento</button>
  <button class="btn sec full" onclick="verServico('${sid}')">${ic('tool')}Ver serviço nº ${s.numero}</button>
  <button class="btn sec full" onclick="verOrc('${oid}')">Agora não</button></div>`
  );
}
function execOrc(id) {
  const o = db.orcamentos.find(x => x.id === id);
  {
    const os = osDoOrc(id);
    if (os) {
      if (osFeita(os)) return verServico(os.id);
      return formServico(os.id, { finalizar: true });
    }
  }
  const es = orcEquips(o);
  formServico(null, {
    clienteId: o.clienteId,
    equipId: orcEquipIds(o)[0] || '',
    equipIds: orcEquipIds(o),
    eqRel: Object.assign({}, o.eqRel),
    data: today(),
    valor: orcTotal(o),
    orcId: id,
    orcNumero: o.numero,
    formaPag: o.formaPag || '',
    parcelas: o.parcelas || 2,
    itens: JSON.parse(JSON.stringify(o.itens || [])),
    desconto: Number(o.desconto) || 0,
    descricao: es.length > 1 ? tEq(1, 1) + ': ' + es.map(equipName).join('; ') : '',
    tipo:
      tiposServ().find(t => o.itens.some(i => i.desc.toLowerCase().includes(t.split(' ')[0].toLowerCase()))) ||
      servPadrao()
  });
}
function dupOrc(id) {
  const o = db.orcamentos.find(x => x.id === id);
  const n = Object.assign(JSON.parse(JSON.stringify(o)), {
    id: uid(),
    numero: db.config.seqOrc++,
    status: 'pendente',
    data: today(),
    validade: addDays(today(), 15),
    criado: Date.now()
  });
  db.orcamentos.push(n);
  save();
  render();
  verOrc(n.id);
  toast('Orçamento duplicado');
}
function delOrc(id) {
  askConfirm(
    'Excluir este orçamento?',
    () => {
      db.orcamentos = db.orcamentos.filter(x => x.id !== id);
      save();
      closeSheet();
      render();
    },
    'Excluir'
  );
}
