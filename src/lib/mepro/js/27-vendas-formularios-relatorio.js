/* ---- vendas ---- */
function itemVenda(v) {
  const c = cli(v.clienteId),
    [sl, sc] = VEN_ST[v.status] || ['', ''];
  const nI = (v.itens || []).length;
  const pg =
    v.status !== 'concluida'
      ? `<span class="tag ${sc}">${sl}</span>`
      : v.formaPag === 'promissoria'
        ? (() => {
            const ab = (v.parcelas || []).filter(p => !p.pago);
            return ab.length
              ? `<span class="tag ${ab.some(p => p.venc < today()) ? 'bad' : 'warn'}">Promissória ${v.parcelas.length - ab.length}/${v.parcelas.length}</span>`
              : '<span class="tag ok">Quitada</span>';
          })()
        : v.pago
          ? '<span class="tag ok">Pago</span>'
          : '<span class="tag warn">A receber</span>';
  return `<div class="item ${v.status === 'cancelada' ? 'cancel' : ''}" onclick="verVenda('${v.id}')"><div class="av" style="border-radius:12px;font-size:12.5px">${fdateShort(v.data)}</div><div class="b"><div class="t"><span class="osn">Nº ${v.numero}</span> ${esc(c ? c.nome : 'Consumidor')}</div><div class="s">${nI} ite${nI === 1 ? 'm' : 'ns'}: ${esc(
    (v.itens || [])
      .map(i => i.desc)
      .slice(0, 2)
      .join(', ')
  )}${nI > 2 ? '…' : ''}</div>${v.status === 'concluida' && v.formaPag ? `<div class="s">${esc(formaVenNome(v.formaPag))}</div>` : ''}</div><div class="r"><b>${money(totalVenda(v))}</b><br>${pg}</div></div>`;
}
function vVendas() {
  const q = st.q.vendas || '',
    f = st.f.vendas || 'todos',
    fin = pode('financeiro');
  const base = (db.vendas || []).filter(v =>
    match(q, cli(v.clienteId)?.nome, 'nº ' + v.numero, ...(v.itens || []).map(i => i.desc))
  );
  const aRec = v =>
    v.status === 'concluida' && (v.formaPag === 'promissoria' ? (v.parcelas || []).some(p => !p.pago) : !v.pago);
  const flt = {
    todos: v => v.status !== 'cancelada',
    pedido: v => v.status === 'pedido',
    concluida: v => v.status === 'concluida',
    receber: aRec,
    cancelada: v => v.status === 'cancelada'
  };
  const l = base
    .filter(flt[f])
    .sort(
      (a, b) =>
        (a.status === 'pedido' ? 0 : 1) - (b.status === 'pedido' ? 0 : 1) ||
        b.data.localeCompare(a.data) ||
        (b.criado || 0) - (a.criado || 0)
    );
  let h =
    searchBox('vendas', 'Buscar por cliente, produto ou nº') +
    chips('vendas', [
      ['todos', `Todas (${base.filter(flt.todos).length})`],
      ['pedido', `Em aberto (${base.filter(flt.pedido).length})`],
      ['concluida', `Concluídas (${base.filter(flt.concluida).length})`],
      ['receber', `A receber (${base.filter(aRec).length})`],
      ['cancelada', 'Canceladas']
    ]);
  if (!l.length)
    return (
      h +
      empty(
        'tool',
        (db.vendas || []).length ? 'Nenhuma venda neste filtro.' : 'Nenhuma venda registrada.',
        `<br><button class="btn" onclick="formVenda()">Nova venda</button>`
      )
    );
  let last = '';
  for (const v of l) {
    const g = v.status === 'pedido' ? 'aberto' : v.data.slice(0, 7);
    if (g !== last) {
      if (g === 'aberto') h += `<div class="dgroup">Em aberto</div>`;
      else {
        const [y, m] = g.split('-');
        const tot = soma(
          l.filter(x => x.status === 'concluida' && x.data.startsWith(g)),
          totalVenda
        );
        h += `<div class="dgroup">${['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'][m - 1]} ${y}${fin ? ' · ' + money(tot) : ''}</div>`;
      }
      last = g;
    }
    h += itemVenda(v);
  }
  return h;
}
let venItens = [],
  venReserva = {};
/* estoque disponível para esta venda (devolve o que a própria venda já baixou ao editar) */
function venDisp(p) {
  return p && p.estoqueOn ? Math.round((nv(p.estoque) + nv(venReserva[p.id])) * 1000) / 1000 : Infinity;
}
function venNoCarrinho(pid, excK) {
  return venItens.reduce((a, i, k) => a + (i.produtoId === pid && k !== excK ? nv(i.qtd) : 0), 0);
}
function venSemEstoqueMsg(p, d) {
  return d <= 0
    ? `${p.nome} está sem estoque`
    : `Estoque insuficiente: ${p.nome} tem só ${fmtQtd(d)} ${p.unidade || 'un'} disponível`;
}
function formVenda(id, pre = {}) {
  if (!recGuard('vendas')) return;
  const ativos = (db.produtos || []).filter(p => p.ativo !== false);
  if (!ativos.length) {
    toast('Cadastre um produto primeiro');
    formProduto();
    return;
  }
  const v = id
    ? (db.vendas || []).find(x => x.id === id)
    : Object.assign({ data: today(), status: 'concluida', itens: [], desconto: 0, formaPag: '', pago: true }, pre);
  const sit = pre.concluir ? 'concluida' : v.status;
  venItens = JSON.parse(JSON.stringify(v.itens || []));
  venReserva = {};
  if (id && v.status === 'concluida')
    (v.itens || []).forEach(i => {
      venReserva[i.produtoId] = nv(venReserva[i.produtoId]) + nv(i.qtd);
    });
  openSheet(
    pre.concluir ? `Concluir venda nº ${v.numero}` : id ? `Editar venda nº ${v.numero}` : 'Nova venda',
    `
  <label>Situação</label><select class="in" id="vSit" onchange="venSitUi()"><option value="pedido" ${sit === 'pedido' ? 'selected' : ''}>Em aberto (pedido / reserva)</option><option value="concluida" ${sit === 'concluida' ? 'selected' : ''}>Concluída (venda realizada)</option></select>
  <label>Cliente <span style="font-weight:400;color:var(--mut)">(opcional – vazio = consumidor)</span></label>${cliPicker('vCli', '', v.clienteId)}
  <label>Data da venda *</label><input class="in" type="date" id="vData" value="${v.data}">
  <label>Produtos *</label>
  <div class="pdv"><input class="in" id="vBusca" type="search" autocomplete="off" placeholder="🔎 Buscar produto por nome ou código" oninput="venBuscar()" onfocus="venBuscar()" onblur="setTimeout(()=>{if(!val('vBusca')&&$('vRes')&&document.activeElement!==$('vBusca'))$('vRes').innerHTML=''},250)" onkeydown="if(event.key==='Enter'){event.preventDefault();venEnter()}">
  <div id="vRes" class="pdvres"></div></div>
  <div id="vItens"></div>
  <label>Desconto (R$)</label><input class="in" id="vDesc" inputmode="decimal" value="${v.desconto || ''}" oninput="venTotal()">
  <div class="total" style="margin-top:10px"><span>Total</span><span id="vTot">R$ 0,00</span></div>
  <div id="vPagBox">
   <label>Forma de pagamento *</label>
   <div class="pagops" id="vpFormas">${FORMAS_VEN.map(([k, l]) => `<button type="button" class="chip ${v.formaPag === k ? 'on' : ''}" data-k="${k}" onclick="venForma('${k}')">${l}</button>`).join('')}</div>
   <input type="hidden" id="vForma" value="${v.formaPag || ''}">
   <div id="vCartBox" style="display:${v.formaPag === 'parcelado' ? '' : 'none'}"><label>Parcelas no cartão</label><select class="in" id="vParcCart" onchange="venTotal()">${[2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(n => `<option ${n === (+v.parcCartao || 2) ? 'selected' : ''}>${n}</option>`).join('')}</select><div class="hint" id="vCartInfo"></div></div>
   <label class="check" id="vPagoLbl" style="display:${v.formaPag === 'promissoria' ? 'none' : ''}"><input type="checkbox" id="vPago" ${v.pago !== false || v.status !== 'concluida' ? 'checked' : ''}> Pagamento recebido</label>
   <div id="vPromBox" class="card" style="display:${v.formaPag === 'promissoria' ? '' : 'none'};padding:4px 14px 12px;margin-top:8px">
    <div class="row"><div><label>Entrada (R$)</label><input class="in" id="vEnt" inputmode="decimal" value="${v.entrada || ''}" oninput="venPromGerar()"></div>
    <div><label>Nº de parcelas</label><select class="in" id="vNParc" onchange="venPromGerar()">${Array.from(
      { length: 24 },
      (_, i) => i + 1
    )
      .map(n => `<option ${n === ((v.parcelas || []).length || 3) ? 'selected' : ''}>${n}</option>`)
      .join('')}</select></div></div>
    <div class="row"><div><label>1º vencimento</label><input class="in" type="date" id="vVenc1" value="${(v.parcelas && v.parcelas[0] && v.parcelas[0].venc) || addMonths(v.data || today(), 1)}" onchange="venPromGerar()"></div>
    <div><label>Intervalo</label><select class="in" id="vInterv" onchange="venPromGerar()"><option value="30" ${v.intervaloDias == 30 || !v.intervaloDias ? 'selected' : ''}>Mensal</option><option value="15" ${v.intervaloDias == 15 ? 'selected' : ''}>Quinzenal</option><option value="7" ${v.intervaloDias == 7 ? 'selected' : ''}>Semanal</option></select></div></div>
    <div id="vParcs" style="margin-top:8px"></div>
   </div>
  </div>
  <label>Observações</label><textarea class="in" id="vObs" placeholder="Entrega, garantia, observações…">${esc(v.obs)}</textarea>
  <div class="btns"><button class="btn full" id="vSalvar" onclick="saveVenda('${id || ''}')">${ic('check')}Salvar venda</button></div>`
  );
  venRender();
  venSitUi();
}
/* ---- PDV: busca de produto, carrinho com quantidade item a item ---- */
const fmtQtd = q => String(Math.round(nv(q) * 1000) / 1000).replace('.', ',');
function venAchar(q) {
  const n = semAcento(q).trim();
  const at = (db.produtos || []).filter(p => p.ativo !== false);
  if (!n) return at.slice().sort((a, b) => a.nome.localeCompare(b.nome));
  return at
    .filter(p =>
      semAcento(p.nome + ' ' + (p.codigo || '') + ' ' + (p.codInterno || '') + ' ' + (p.categoria || '')).includes(n)
    )
    .sort(
      (a, b) =>
        (semAcento(a.codigo || '') === n || semAcento(a.codInterno || '') === n ? 0 : 1) -
          (semAcento(b.codigo || '') === n || semAcento(b.codInterno || '') === n ? 0 : 1) ||
        a.nome.localeCompare(b.nome)
    );
}
function venBuscar() {
  const el = $('vRes');
  if (!el) return;
  const l = venAchar(val('vBusca'));
  el.innerHTML = l.length
    ? l
        .slice(0, 8)
        .map(p => {
          const noCar = venItens.find(i => i.produtoId === p.id);
          const disp = venDisp(p) - venNoCarrinho(p.id),
            semEst = p.estoqueOn && venDisp(p) <= 0,
            esgot = p.estoqueOn && disp <= 0;
          return `<button type="button" class="pdvp ${esgot ? 'sem' : ''}" ${esgot ? 'aria-disabled="true"' : ''} onclick="venAddProd('${p.id}')">${p.foto ? `<span class="pthumb" style="background-image:url('${p.foto}')"></span>` : ''}<span class="pn"><b>${esc(p.nome)}</b><small>${[p.codInterno ? esc(p.codInterno) : '', p.codigo ? 'Cód. ' + esc(p.codigo) : '', p.estoqueOn ? `<span style="color:var(--${semEst ? 'bad' : 'mut'})">estoque ${fmtQtd(p.estoque)} ${esc(p.unidade || 'un')}</span>` : ''].filter(Boolean).join(' · ')}${noCar ? ` · <b style="color:var(--pri)">${fmtQtd(noCar.qtd)} no carrinho</b>` : ''}</small></span><span class="pp">${money(p.preco)}<small>/${esc(p.unidade || 'un')}</small></span>${esgot ? `<span class="tag bad" style="white-space:nowrap">${semEst ? 'Sem estoque' : 'Esgotado no carrinho'}</span>` : '<span class="pa">＋</span>'}</button>`;
        })
        .join('') +
      (l.length > 8
        ? `<div class="hint" style="margin:4px 6px">Mostrando 8 de ${l.length}. Digite para filtrar.</div>`
        : '')
    : '<div class="hint" style="margin:6px">Nenhum produto encontrado.</div>';
}
function venEnter() {
  const l = venAchar(val('vBusca'));
  if (
    l.length === 1 ||
    (l[0] && [l[0].codigo, l[0].codInterno].some(c => c && semAcento(c) === semAcento(val('vBusca')).trim()))
  )
    venAddProd(l[0].id);
  else if (!l.length) toast('Produto não encontrado');
}
function venAddProd(id) {
  const p = prod(id);
  if (!p) return;
  const ex = venItens.find(i => i.produtoId === p.id),
    d = venDisp(p);
  if (venNoCarrinho(p.id) + 1 > d) {
    toast(
      venNoCarrinho(p.id) > 0 && d > 0
        ? `Estoque insuficiente: ${p.nome} tem só ${fmtQtd(d)} ${p.unidade || 'un'} e já está tudo no carrinho`
        : venSemEstoqueMsg(p, d)
    );
    return;
  }
  if (ex) ex.qtd = nv(ex.qtd) + 1;
  else venItens.push({ produtoId: p.id, desc: p.nome, unidade: p.unidade || 'un', qtd: 1, valor: nv(p.preco) });
  $('vBusca').value = '';
  $('vRes').innerHTML = '';
  venRender();
  toast(`${p.nome} · ${money(p.preco)} adicionado`);
}
function venQtd(k, d) {
  const i = venItens[k];
  if (!i) return;
  const q = Math.round((nv(i.qtd) + d) * 1000) / 1000;
  if (q <= 0) {
    venItens.splice(k, 1);
    venRender();
    return;
  }
  const p = prod(i.produtoId);
  if (d > 0 && p && q + venNoCarrinho(p.id, k) > venDisp(p)) {
    toast(`Estoque insuficiente: ${p.nome} tem só ${fmtQtd(venDisp(p))} ${p.unidade || 'un'} disponível`);
    return;
  }
  i.qtd = q;
  const e = $('vQ' + k);
  if (e) e.value = fmtQtd(q);
  venTotal();
}
function venQtdDig(k, v) {
  let q = nv(v);
  const p = prod(venItens[k].produtoId);
  if (p && p.estoqueOn) {
    const max = Math.max(0, venDisp(p) - venNoCarrinho(p.id, k));
    if (q > max) {
      q = max;
      const e = $('vQ' + k);
      if (e) e.value = fmtQtd(max);
      toast(`Estoque insuficiente: máximo ${fmtQtd(max)} ${p.unidade || 'un'} de ${p.nome}`);
    }
  }
  venItens[k].qtd = q;
  venTotal();
}
function venPrecoEd(k) {
  venItens[k]._ed = !venItens[k]._ed;
  venRender();
  if (venItens[k]._ed) {
    const e = $('vP' + k);
    e && e.focus();
    e && e.select();
  }
}
function venRender() {
  const n = venItens.reduce((a, i) => a + nv(i.qtd), 0);
  $('vItens').innerHTML = venItens.length
    ? `<div class="cartcab"><span>🛒 Carrinho · ${venItens.length} produto${venItens.length === 1 ? '' : 's'} (${fmtQtd(n)} ite${n === 1 ? 'm' : 'ns'})</span><button type="button" class="mutlink" onclick="askConfirm('Limpar o carrinho?',()=>{venItens=[];venRender()},'Limpar')">Limpar</button></div>` +
      venItens
        .map(
          (i, k) => `<div class="vit pdvi">
   <div class="l1"><b>${esc(i.desc)}</b><button type="button" class="qdel" onclick="venItens.splice(${k},1);venRender()" aria-label="Remover ${esc(i.desc)}">✕</button></div>
   <div class="l2"><span class="pu">${i._ed ? `<input class="in" id="vP${k}" inputmode="decimal" value="${String(nv(i.valor).toFixed(2)).replace('.', ',')}" oninput="venItens[${k}].valor=nv(this.value);venTotal()" onblur="venItens[${k}]._ed=false;venRender()" aria-label="Valor unitário">` : `${money(i.valor)} <small>/${esc(i.unidade || 'un')}</small> <button type="button" class="mutlink" onclick="venPrecoEd(${k})">alterar</button>`}</span>
   <span class="qty"><button type="button" onclick="venQtd(${k},-1)" aria-label="Diminuir">−</button><input id="vQ${k}" inputmode="decimal" value="${fmtQtd(i.qtd)}" oninput="venQtdDig(${k},this.value)" onblur="if(!(nv(this.value)>0)){venItens.splice(${k},1)};venRender()" aria-label="Quantidade"><button type="button" onclick="venQtd(${k},1)" aria-label="Aumentar">+</button></span>
   <b class="vsub" id="vSub${k}"></b></div></div>`
        )
        .join('')
    : '<div class="cartvazio">🛒 Carrinho vazio – busque e toque nos produtos para adicionar.</div>';
  venTotal();
}
function venTotalForm() {
  return Math.max(0, venItens.reduce((a, i) => a + nv(i.qtd) * nv(i.valor), 0) - nv(val('vDesc')));
}
function venTotal() {
  const ct = $('vItens');
  if (ct) {
    const c = ct.querySelector('.cartcab span');
    if (c) {
      const n = venItens.reduce((a, i) => a + nv(i.qtd), 0);
      c.textContent = `🛒 Carrinho · ${venItens.length} produto${venItens.length === 1 ? '' : 's'} (${fmtQtd(n)} ite${n === 1 ? 'm' : 'ns'})`;
    }
  }
  venItens.forEach((i, k) => {
    const e = $('vSub' + k);
    if (e) e.textContent = money(nv(i.qtd) * nv(i.valor));
  });
  const t = venTotalForm();
  $('vTot').textContent = money(t);
  if ($('vCartInfo')) $('vCartInfo').textContent = `${val('vParcCart')}x de ${money(t / (+val('vParcCart') || 1))}`;
  if (val('vForma') === 'promissoria') venPromGerar();
}
function venForma(k) {
  $('vForma').value = k;
  document.querySelectorAll('#vpFormas .chip').forEach(c => c.classList.toggle('on', c.dataset.k === k));
  $('vCartBox').style.display = k === 'parcelado' ? '' : 'none';
  $('vPromBox').style.display = k === 'promissoria' ? '' : 'none';
  $('vPagoLbl').style.display = k === 'promissoria' ? 'none' : '';
  venTotal();
}
function venSitUi() {
  const c = val('vSit') === 'concluida';
  $('vPagBox').style.display = c ? '' : 'none';
  const b = $('vSalvar');
  if (b) b.lastChild.textContent = c ? 'Salvar venda' : 'Salvar pedido em aberto';
}
let venParcEdit = null;
function venPromGerar() {
  const t = venTotalForm(),
    ent = Math.min(nv(val('vEnt')), t),
    n = +val('vNParc') || 1,
    d1 = val('vVenc1') || addMonths(today(), 1),
    iv = +val('vInterv') || 30;
  const resto = Math.round((t - ent) * 100),
    base = Math.floor(resto / n);
  const ps = Array.from({ length: n }, (_, i) => ({
    venc: iv === 30 ? addMonths(d1, i) : addDays(d1, i * iv),
    valor: (base + (i < resto - base * n ? 1 : 0)) / 100
  }));
  venParcEdit = ps;
  $('vParcs').innerHTML =
    `<div class="hint" style="margin:0 0 4px">${ent ? 'Entrada ' + money(ent) + ' + ' : ''}${n}x · total ${money(t)}</div>` +
    ps
      .map(
        (p, i) =>
          `<div class="rowl"><span>Parcela ${i + 1}/${n} · vence ${fdate(p.venc)}</span><b>${money(p.valor)}</b></div>`
      )
      .join('');
}
function baixarEstoque(v, sinal) {
  (v.itens || []).forEach(i => {
    const p = prod(i.produtoId);
    if (p && p.estoqueOn) p.estoque = Math.round((nv(p.estoque) - sinal * nv(i.qtd)) * 1000) / 1000;
  });
}
function saveVenda(id) {
  const sit = val('vSit');
  const d = {
    status: sit,
    clienteId: val('vCli'),
    data: val('vData'),
    itens: venItens
      .map(i => ({ produtoId: i.produtoId, desc: i.desc, unidade: i.unidade, qtd: nv(i.qtd), valor: nv(i.valor) }))
      .filter(i => i.qtd > 0),
    desconto: nv(val('vDesc')),
    obs: val('vObs')
  };
  if (!d.data) {
    toast('Informe a data da venda');
    return;
  }
  if (!d.itens.length) {
    toast('Adicione pelo menos um produto');
    return;
  }
  {
    const req = {};
    d.itens.forEach(i => {
      if (i.produtoId) req[i.produtoId] = nv(req[i.produtoId]) + i.qtd;
    });
    const falta = Object.keys(req)
      .map(pid => {
        const p = prod(pid);
        return p && p.estoqueOn && req[pid] > venDisp(p) + 1e-9
          ? `${p.nome} (pedido ${fmtQtd(req[pid])}, disponível ${fmtQtd(Math.max(0, venDisp(p)))})`
          : null;
      })
      .filter(Boolean);
    if (falta.length) {
      toast('Estoque insuficiente: ' + falta.join('; '));
      return;
    }
  }
  const t = totalVenda(d);
  if (sit === 'concluida') {
    const f = val('vForma');
    if (!f) {
      toast('Escolha a forma de pagamento');
      $('vPagBox').scrollIntoView({ block: 'center' });
      return;
    }
    d.formaPag = f;
    d.parcCartao = f === 'parcelado' ? +val('vParcCart') : 0;
    if (f === 'promissoria') {
      if (!d.clienteId) {
        toast('Promissória exige um cliente cadastrado');
        return;
      }
      venPromGerar();
      d.entrada = Math.min(nv(val('vEnt')), t);
      d.intervaloDias = +val('vInterv');
      const ant = id ? db.vendas.find(x => x.id === id).parcelas || [] : [];
      d.parcelas = venParcEdit.map((p, i) =>
        ant[i] && ant[i].pago && ant[i].valor === p.valor && ant[i].venc === p.venc
          ? ant[i]
          : Object.assign({ pago: false, pagoEm: '' }, p)
      );
      d.pago = !d.parcelas.some(p => !p.pago);
      d.pagoEm = d.pago ? today() : '';
    } else {
      d.pago = $('vPago').checked;
      d.entrada = 0;
      d.parcelas = [];
      const ant = id ? db.vendas.find(x => x.id === id) : null;
      d.pagoEm = d.pago ? (ant && ant.pago && ant.pagoEm) || d.data : '';
    }
  } else Object.assign(d, { pago: false, pagoEm: '' });
  db.vendas = db.vendas || [];
  let v;
  if (id) {
    v = db.vendas.find(x => x.id === id);
    if (v.status === 'concluida') baixarEstoque(v, -1);
    Object.assign(v, d);
  } else {
    v = Object.assign(
      {
        id: uid(),
        numero: (db.config.seqVenda = (+db.config.seqVenda || 0) + 1),
        criado: Date.now(),
        por: st.user.nome
      },
      d
    );
    db.vendas.push(v);
  }
  if (v.status === 'concluida') baixarEstoque(v, 1);
  save();
  render();
  verVenda(v.id);
  toast(sit === 'concluida' ? `Venda nº ${v.numero} concluída · ${money(t)}` : `Pedido nº ${v.numero} salvo em aberto`);
}
function textoVenda(v) {
  const c = cli(v.clienteId);
  let t =
    `*Venda nº ${v.numero}*${cabEmpresa()}\n\nCliente: ${c ? c.nome : 'Consumidor'}\nData: ${fdate(v.data)}\n\n` +
    v.itens.map(i => `• ${i.qtd} ${i.unidade || 'un'} ${i.desc} – ${money(i.qtd * i.valor)}`).join('\n');
  if (v.desconto) t += `\nDesconto: -${money(v.desconto)}`;
  t += `\n\n*TOTAL: ${money(totalVenda(v))}*`;
  if (v.status === 'concluida') {
    t += `\nPagamento: ${formaVenNome(v.formaPag)}${v.formaPag === 'parcelado' ? ' em ' + v.parcCartao + 'x' : ''}`;
    if (v.formaPag === 'promissoria') {
      if (v.entrada) t += `\nEntrada: ${money(v.entrada)}`;
      t +=
        '\n' +
        v.parcelas
          .map(
            (p, i) =>
              `Parcela ${i + 1}/${v.parcelas.length}: ${money(p.valor)} – vence ${fdate(p.venc)}${p.pago ? ' ✓ paga' : ''}`
          )
          .join('\n');
    }
  } else t += '\n(Pedido em aberto)';
  return t + '\n\nObrigado pela preferência!';
}
function verVenda(id) {
  const v = (db.vendas || []).find(x => x.id === id);
  if (!v) return closeSheet();
  const c = cli(v.clienteId),
    [sl, sc] = VEN_ST[v.status],
    fin = pode('financeiro');
  openSheet(
    `Venda nº ${v.numero}`,
    `<div class="card">
   <div class="kv"><span>Situação</span><span class="tag ${sc}">${sl}</span></div>
   <div class="kv"><span>Cliente</span><span>${c ? `<button class="mutlink" onclick="verCliente('${c.id}')">${esc(c.nome)}</button>` : 'Consumidor'}</span></div>
   <div class="kv"><span>Data</span><span>${fdate(v.data)}</span></div>${v.por ? `<div class="kv"><span>Vendedor</span><span>${esc(v.por)}</span></div>` : ''}</div>
  <div class="card">${v.itens.map(i => `<div class="kv"><span style="color:var(--tx)">${i.qtd} ${esc(i.unidade || 'un')} × ${esc(i.desc)}<br><small style="color:var(--mut)">${money(i.valor)} cada</small></span><span>${money(i.qtd * i.valor)}</span></div>`).join('')}
   ${v.desconto ? `<div class="kv"><span>Desconto</span><span>-${money(v.desconto)}</span></div>` : ''}<div class="total"><span>Total</span><span>${money(totalVenda(v))}</span></div>
   ${v.status === 'concluida' ? `<div class="kv"><span>Pagamento</span><span>${esc(formaVenNome(v.formaPag))}${v.formaPag === 'parcelado' ? ' em ' + v.parcCartao + 'x' : ''} ${v.formaPag === 'promissoria' ? '' : v.pago ? '<span class="tag ok">Pago</span>' : '<span class="tag warn">A receber</span>'}</span></div>` : ''}
   ${v.obs ? `<div class="hint">${esc(v.obs)}</div>` : ''}</div>
  ${
    v.formaPag === 'promissoria' && v.status === 'concluida'
      ? `<h2>Promissórias</h2><div class="card">${v.entrada ? `<div class="rowl"><span>Entrada · ${fdate(v.data)}</span><b>${money(v.entrada)} <span class="tag ok">Recebida</span> ${btnRecibo('v', v.id, -1)}</b></div>` : ''}
    ${v.parcelas
      .map((p, i) => {
        const [t, k] = situParc({ pago: p.pago, venc: p.venc });
        return `<div class="rowl"><span>${i + 1}/${v.parcelas.length} · vence ${fdate(p.venc)}${p.pago ? `<br><small style="color:var(--mut)">recebida em ${fdate(p.pagoEm)}</small>` : ''}</span><b>${money(p.valor)} <span class="tag ${k}">${t}</span>${!p.pago && fin ? ` <button class="btn ok" style="padding:4px 8px;font-size:12px" onclick="receberParcela('${id}',${i},true)">Receber</button>` : ''}${p.pago ? ' ' + btnRecibo('v', id, i) : ''}</b></div>`;
      })
      .join('')}</div>`
      : ''
  }
  ${v.status === 'concluida' && v.formaPag !== 'promissoria' && !v.pago && fin ? `<button class="btn ok w" onclick="receberParcela('${id}',-1,true)">${ic('check')}Marcar como pago</button>` : ''}
  ${v.status === 'pedido' ? `<button class="btn ok w" onclick="formVenda('${id}',{concluir:true})">${ic('check')}Concluir venda</button>` : ''}
  <div class="btns">${c && c.telefone ? `<a class="btn sec" target="_blank" rel="noopener" href="${waLink(c.telefone, textoVenda(v))}">${ic('wa')}Enviar</a>` : ''}<button class="btn sec ${c && c.telefone ? '' : 'full'}" onclick="exportarPdfVenda('${id}')">📄 PDF</button>
  ${v.status !== 'cancelada' ? `<button class="btn sec" onclick="formVenda('${id}')">${ic('edit')}Editar</button><button class="btn ghost" onclick="cancelarVenda('${id}')">Cancelar venda</button>` : `<button class="btn sec full" onclick="reabrirVenda('${id}')">Reabrir como pedido</button>`}
  ${pode('excluir') ? `<button class="btn ghost full" onclick="delVenda('${id}')">${ic('trash')}Excluir</button>` : ''}</div>`
  );
}
function receberParcela(id, i, volta) {
  const v = db.vendas.find(x => x.id === id);
  if (!v) return;
  const desc =
    i < 0
      ? `Confirmar o recebimento de ${money(totalVenda(v))} da venda nº ${v.numero}?`
      : `Confirmar o recebimento da parcela ${i + 1}/${v.parcelas.length} (${money(v.parcelas[i].valor)}) da venda nº ${v.numero}?`;
  askConfirm(
    desc,
    () => {
      if (i < 0) {
        v.pago = true;
        v.pagoEm = today();
      } else {
        v.parcelas[i].pago = true;
        v.parcelas[i].pagoEm = today();
        v.parcelas[i].por = (st.user && st.user.nome) || '';
        if (!v.parcelas.some(p => !p.pago)) {
          v.pago = true;
          v.pagoEm = today();
        }
      }
      save();
      render();
      if (i >= 0) return reciboOpcoes('v', id, i, true);
      if (volta && $('sheet').classList.contains('open')) verVenda(id);
      toast('Recebimento registrado ✓');
    },
    'Receber'
  );
}
function cancelarVenda(id) {
  askConfirm(
    'Cancelar esta venda? O estoque dos produtos volta e as promissórias deixam de ser cobradas.',
    () => {
      const v = db.vendas.find(x => x.id === id);
      if (v.status === 'concluida') baixarEstoque(v, -1);
      v.status = 'cancelada';
      save();
      render();
      verVenda(id);
    },
    'Cancelar venda'
  );
}
function reabrirVenda(id) {
  const v = db.vendas.find(x => x.id === id);
  v.status = 'pedido';
  save();
  render();
  verVenda(id);
}
function delVenda(id) {
  askConfirm(
    'Excluir esta venda definitivamente?',
    () => {
      const v = db.vendas.find(x => x.id === id);
      if (v.status === 'concluida') baixarEstoque(v, -1);
      db.vendas = db.vendas.filter(x => x.id !== id);
      save();
      closeSheet();
      render();
    },
    'Excluir'
  );
}

/* ---- promissórias a receber ---- */
function itemParcela(p) {
  const c = cli(p.v.clienteId),
    [t, k] = situParc(p),
    dd = diffDays(p.venc, today());
  const msg = `Olá ${c ? c.nome.split(' ')[0] : ''}! Passando para lembrar ${p.i < 0 ? 'do pagamento' : 'da parcela ' + p.n + '/' + p.tot} de ${money(p.valor)} referente à compra nº ${p.v.numero}${p.venc < today() ? ', vencida em ' : ', com vencimento em '}${fdate(p.venc)}.${emp().nome ? ' – ' + emp().nome : ''}`;
  return `<div class="item" onclick="verVenda('${p.v.id}')"><div class="av" style="border-radius:12px;font-size:12px">${fdateShort(p.venc)}</div><div class="b"><div class="t">${esc(c ? c.nome : 'Consumidor')}</div><div class="s">Venda nº ${p.v.numero} · ${p.i < 0 ? esc(formaVenNome(p.v.formaPag)) : 'parcela ' + p.n + '/' + p.tot}</div><div class="s">${p.pago ? 'Recebida em ' + fdate(p.pagoEm) : p.venc < today() ? `<b style="color:var(--bad)">Vencida há ${dd} dia${dd === 1 ? '' : 's'}</b>` : p.venc === today() ? 'Vence hoje' : 'Vence em ' + -dd + ' dia' + (dd === -1 ? '' : 's')}</div></div>
  <div class="r"><b>${money(p.valor)}</b><br><span class="tag ${k}">${t}</span>${p.pago && p.i >= 0 ? `<div style="margin-top:4px">${btnRecibo('v', p.v.id, p.i)}</div>` : ''}${!p.pago && pode('financeiro') ? `<div style="display:flex;gap:4px;justify-content:flex-end;margin-top:4px">${c && c.telefone ? `<a class="btn sec" style="padding:4px 8px;font-size:12px" target="_blank" rel="noopener" onclick="event.stopPropagation()" href="${waLink(c.telefone, msg)}">Cobrar</a>` : ''}<button class="btn ok" style="padding:4px 8px;font-size:12px" onclick="event.stopPropagation();receberParcela('${p.v.id}',${p.i})">Receber</button></div>` : ''}</div></div>`;
}
function vReceber() {
  if (!pode('financeiro')) return empty('bell', 'Você não tem permissão para ver o financeiro.');
  const f = st.f.receber || 'abertas',
    t = today(),
    todas = parcelasAbertas(true),
    ab = todas.filter(p => !p.pago);
  const flt = {
    vencidas: p => !p.pago && p.venc < t,
    semana: p => !p.pago && p.venc >= t && diffDays(t, p.venc) <= 7,
    abertas: p => !p.pago,
    recebidas: p => p.pago
  };
  const l = todas.filter(flt[f]);
  if (f === 'recebidas') l.sort((a, b) => b.pagoEm.localeCompare(a.pagoEm));
  const v = ab.filter(flt.vencidas);
  let h = `<div class="kpis">${kpi('Total a receber', money(soma(ab, p => p.valor)), '', true)}${kpi('Vencido', money(soma(v, p => p.valor)), v.length ? 'neg' : '')}${kpi('Vence em 7 dias', money(soma(ab.filter(flt.semana), p => p.valor)))}</div>`;
  h += chips('receber', [
    ['abertas', `Em aberto (${ab.length})`],
    ['vencidas', `Vencidas (${v.length})`],
    ['semana', 'Próx. 7 dias'],
    ['recebidas', 'Recebidas']
  ]);
  if (!l.length) return h + empty('bell', f === 'vencidas' ? 'Nenhuma promissória vencida. 👍' : 'Nada por aqui.');
  return (
    h +
    `<div class="hint" style="margin:0 2px 8px">${l.length} lançamento${l.length === 1 ? '' : 's'} · ${money(soma(l, p => p.valor))}</div>` +
    l.map(itemParcela).join('')
  );
}

/* ---- relatório de vendas ---- */
function dadosVendas(P) {
  const vs = (db.vendas || []).filter(v => v.status === 'concluida' && inR(v.data, P));
  const fat = soma(vs, totalVenda),
    rec = recebimentos(P),
    ab = parcelasAbertas();
  const porProd = {};
  vs.forEach(v =>
    v.itens.forEach(i => {
      const k = i.produtoId || i.desc;
      porProd[k] = porProd[k] || { desc: i.desc, un: i.unidade || 'un', q: 0, v: 0 };
      porProd[k].q += nv(i.qtd);
      porProd[k].v += nv(i.qtd) * nv(i.valor);
    })
  );
  const porForma = {};
  vs.forEach(v => {
    const k = v.formaPag || '_';
    porForma[k] = porForma[k] || { n: 0, v: 0 };
    porForma[k].n++;
    porForma[k].v += totalVenda(v);
  });
  const porCli = {};
  vs.forEach(v => {
    const k = v.clienteId || '_';
    porCli[k] = porCli[k] || { nome: cli(v.clienteId)?.nome || 'Consumidor', n: 0, v: 0 };
    porCli[k].n++;
    porCli[k].v += totalVenda(v);
  });
  let custo = 0;
  vs.forEach(v =>
    v.itens.forEach(i => {
      const p = prod(i.produtoId);
      if (p && p.custo) custo += nv(i.qtd) * nv(p.custo);
    })
  );
  return {
    P,
    vs,
    fat,
    n: vs.length,
    ticket: vs.length ? fat / vs.length : 0,
    recebido: soma(rec, r => r.valor),
    rec,
    aReceber: soma(ab, p => p.valor),
    vencido: soma(
      ab.filter(p => p.venc < today()),
      p => p.valor
    ),
    custo,
    prods: Object.values(porProd).sort((a, b) => b.v - a.v),
    formas: Object.entries(porForma)
      .map(([k, o]) => ({ l: k === '_' ? 'Não informada' : formaVenNome(k), n: o.n, v: o.v }))
      .sort((a, b) => b.v - a.v),
    clientes: Object.values(porCli).sort((a, b) => b.v - a.v)
  };
}
function vRelVendas() {
  if (!pode('financeiro')) return empty('chart', 'Você não tem permissão para ver os relatórios de vendas.');
  const T = st.rel.tipo,
    P = periodo(T, st.rel.ref),
    B = buckets(T, P),
    R = dadosVendas(P);
  let h = `<div class="chips">${PER_TIPOS.map(([k, l]) => `<button class="chip ${T === k ? 'on' : ''}" onclick="st.rel.tipo='${k}';render()">${l}</button>`).join('')}</div>
  <div class="perbar"><button onclick="moverPeriodo(-1)" aria-label="Período anterior">‹</button><div class="lbl">${esc(P.label)}</div><button onclick="moverPeriodo(1)" aria-label="Próximo período">›</button></div>
  <div class="expbar"><span>Exportar:</span><button class="btn sec" onclick="exportarRelVendas('pdf')">PDF</button><button class="btn sec" onclick="exportarRelVendas('xlsx')">Excel</button></div>
  <div class="kpis">${kpi('Vendido no período', money(R.fat), 'pos', true)}${kpi('Nº de vendas', R.n)}${kpi('Ticket médio', money(R.ticket))}${kpi('Recebido no período', money(R.recebido), 'pos')}${kpi('A receber (total)', money(R.aReceber), R.aReceber ? 'neg' : '')}${R.custo ? kpi('Lucro bruto estimado', money(R.fat - R.custo), 'pos') : ''}</div>`;
  if (T !== 'dia')
    h +=
      `<div class="sect"><h3>Vendas x recebimentos</h3>` +
      barChart(
        'chVen',
        B.map(b => b.label),
        B.map(b => b.full),
        [
          {
            nome: 'Vendido',
            cor: C1,
            vals: B.map(b =>
              soma(
                (db.vendas || []).filter(v => v.status === 'concluida' && inR(v.data, b)),
                totalVenda
              )
            )
          },
          { nome: 'Recebido', cor: C2, vals: B.map(b => soma(recebimentos(b), r => r.valor)) }
        ],
        money
      ) +
      '</div>';
  h += `<div class="sect"><h3>Produtos mais vendidos</h3>${
    R.prods
      .slice(0, 10)
      .map(
        (p, i) =>
          `<div class="rowl"><span>${i + 1}. ${esc(p.desc)} <span style="color:var(--mut)">(${p.q} ${esc(p.un)})</span></span><b>${money(p.v)}</b></div>`
      )
      .join('') || '<div class="hint">Nenhuma venda no período.</div>'
  }</div>`;
  if (R.formas.length)
    h += `<div class="sect"><h3>Vendas por forma de pagamento</h3>${R.formas.map(f => `<div class="rowl"><span>${esc(f.l)} <span style="color:var(--mut)">(${f.n})</span></span><b>${money(f.v)}${R.fat ? ` · ${Math.round((f.v / R.fat) * 100)}%` : ''}</b></div>`).join('')}</div>`;
  if (R.clientes.length)
    h += `<div class="sect"><h3>Melhores clientes</h3>${R.clientes
      .slice(0, 8)
      .map(
        c =>
          `<div class="rowl"><span>${esc(c.nome)} <span style="color:var(--mut)">(${c.n})</span></span><b>${money(c.v)}</b></div>`
      )
      .join('')}</div>`;
  h += `<div class="sect"><h3>Vendas do período (${R.n})</h3>${
    R.vs
      .slice()
      .sort((a, b) => b.data.localeCompare(a.data))
      .slice(0, 30)
      .map(
        v =>
          `<div class="rowl" style="cursor:pointer" onclick="verVenda('${v.id}')"><span>${fdateShort(v.data)} · Nº ${v.numero} · ${esc(cli(v.clienteId)?.nome || 'Consumidor')}</span><b>${money(totalVenda(v))}</b></div>`
      )
      .join('') || '<div class="hint">Nenhuma venda no período.</div>'
  }</div>`;
  return h;
}
function exportarRelVendas(tipo) {
  const P = periodo(st.rel.tipo, st.rel.ref),
    R = dadosVendas(P),
    e = emp();
  const lim = t =>
    semAcento(t)
      .replace(/[^a-z0-9]+/gi, '-')
      .replace(/^-|-$/g, '');
  const nome = `Vendas-${lim(e.nome || 'MEPRO APP')}-${lim(P.label)}.${tipo}`;
  try {
    if (tipo === 'pdf') {
      const doc = criarPDF(),
        M = doc.M;
      doc.ret(0, doc.H - 78, doc.W, 78, '#3D5AFE');
      const dx = pdfLogoCab(doc, 78);
      doc.texto(M + dx, doc.H - 34, e.nome || 'MEPRO APP', 17, { bold: true, cor: '#ffffff', max: doc.W - 2 * M - dx });
      doc.texto(M + dx, doc.H - 50, [docTxt(e), enderecoCompleto(e), e.telefone].filter(Boolean).join('  ·  '), 8.5, {
        cor: '#e6eaff',
        max: doc.W - 2 * M - dx
      });
      doc.texto(M + dx, doc.H - 65, `Relatório de vendas – ${P.label} (${fdate(P.ini)} a ${fdate(P.fim)})`, 10, {
        bold: true,
        cor: '#ffffff'
      });
      doc.y = doc.H - 96;
      pdfSecao(doc, 'Resumo');
      pdfTabela(
        doc,
        [
          { t: 'Indicador', w: 300 },
          { t: 'Valor', w: 215, align: 'right' }
        ],
        [
          ['Vendido no período', money(R.fat)],
          ['Número de vendas', String(R.n)],
          ['Ticket médio', money(R.ticket)],
          ['Recebido no período', money(R.recebido)],
          ['Total a receber (promissórias e vendas não pagas)', money(R.aReceber)],
          ['Vencido', money(R.vencido)]
        ]
          .concat(R.custo ? [['Lucro bruto estimado', money(R.fat - R.custo)]] : [])
          .map(c => ({ c }))
      );
      pdfSecao(doc, 'Produtos mais vendidos');
      pdfTabela(
        doc,
        [
          { t: 'Produto', w: 300 },
          { t: 'Quantidade', w: 90, align: 'right' },
          { t: 'Valor', w: 125, align: 'right' }
        ],
        R.prods.map(p => ({ c: [p.desc, p.q + ' ' + p.un, money(p.v)] })),
        { vazio: 'Nenhuma venda.' }
      );
      pdfSecao(doc, 'Por forma de pagamento');
      pdfTabela(
        doc,
        [
          { t: 'Forma', w: 300 },
          { t: 'Vendas', w: 90, align: 'right' },
          { t: 'Valor', w: 125, align: 'right' }
        ],
        R.formas.map(f => ({ c: [f.l, String(f.n), money(f.v)] })),
        { vazio: '—' }
      );
      pdfSecao(doc, `Vendas do período (${R.n})`);
      pdfTabela(
        doc,
        [
          { t: 'Data', w: 60 },
          { t: 'Nº', w: 40 },
          { t: 'Cliente', w: 170 },
          { t: 'Pagamento', w: 150 },
          { t: 'Total', w: 95, align: 'right' }
        ],
        R.vs
          .slice()
          .sort((a, b) => a.data.localeCompare(b.data))
          .map(v => ({
            c: [
              fdate(v.data),
              String(v.numero),
              cli(v.clienteId)?.nome || 'Consumidor',
              formaVenNome(v.formaPag),
              money(totalVenda(v))
            ]
          })),
        { vazio: 'Nenhuma venda.' }
      );
      const ab = parcelasAbertas();
      pdfSecao(doc, `Contas a receber (${ab.length})`);
      pdfTabela(
        doc,
        [
          { t: 'Vencimento', w: 70 },
          { t: 'Cliente', w: 170 },
          { t: 'Venda', w: 100 },
          { t: 'Situação', w: 80 },
          { t: 'Valor', w: 95, align: 'right' }
        ],
        ab.map(p => ({
          c: [
            fdate(p.venc),
            cli(p.v.clienteId)?.nome || 'Consumidor',
            `Nº ${p.v.numero}${p.i < 0 ? '' : ' · ' + p.n + '/' + p.tot}`,
            situParc(p)[0],
            money(p.valor)
          ],
          cores: [null, null, null, p.venc < today() ? '#b5452d' : null]
        })),
        { vazio: 'Nada a receber.' }
      );
      entregarArquivo(nome, 'application/pdf', doc.finalizar('Relatório de vendas'));
    } else {
      const cab = t => t.map(v => ({ v, s: 1 })),
        Rv = v => ({ v: Math.round((Number(v) || 0) * 100) / 100, s: 2 }),
        B = v => ({ v, s: 4 });
      const topo = [
        [{ v: e.nome || 'MEPRO APP', s: 5 }],
        [`Relatório de vendas – ${P.label}`],
        [`Período: ${fdate(P.ini)} a ${fdate(P.fim)}`],
        []
      ];
      const abas = [
        {
          nome: 'Resumo',
          larg: [44, 18],
          linhas: topo.concat([
            cab(['Indicador', 'Valor']),
            ['Vendido no período', Rv(R.fat)],
            ['Número de vendas', R.n],
            ['Ticket médio', Rv(R.ticket)],
            ['Recebido no período', Rv(R.recebido)],
            ['Total a receber', Rv(R.aReceber)],
            ['Vencido', Rv(R.vencido)]
          ])
        },
        {
          nome: 'Vendas',
          larg: [12, 8, 32, 28, 14, 14],
          linhas: [
            cab(['Data', 'Nº', 'Cliente', 'Pagamento', 'Situação', 'Total']),
            ...R.vs.map(v => [
              dataExcel(v.data),
              v.numero,
              cli(v.clienteId)?.nome || 'Consumidor',
              formaVenNome(v.formaPag),
              v.pago ? 'Pago' : 'A receber',
              Rv(totalVenda(v))
            ])
          ]
        },
        {
          nome: 'Itens vendidos',
          larg: [12, 8, 36, 10, 8, 14, 14],
          linhas: [
            cab(['Data', 'Venda', 'Produto', 'Qtd', 'Un', 'Valor unit.', 'Total']),
            ...R.vs.flatMap(v =>
              v.itens.map(i => [
                dataExcel(v.data),
                v.numero,
                i.desc,
                i.qtd,
                i.unidade || 'un',
                Rv(i.valor),
                Rv(i.qtd * i.valor)
              ])
            )
          ]
        },
        {
          nome: 'Produtos',
          larg: [40, 12, 16],
          linhas: [cab(['Produto', 'Quantidade', 'Valor']), ...R.prods.map(p => [p.desc, p.q, Rv(p.v)])]
        },
        {
          nome: 'A receber',
          larg: [12, 32, 12, 12, 14, 14],
          linhas: [
            cab(['Vencimento', 'Cliente', 'Venda', 'Parcela', 'Situação', 'Valor']),
            ...parcelasAbertas().map(p => [
              dataExcel(p.venc),
              cli(p.v.clienteId)?.nome || 'Consumidor',
              p.v.numero,
              p.i < 0 ? '—' : p.n + '/' + p.tot,
              situParc(p)[0],
              Rv(p.valor)
            ])
          ]
        }
      ];
      entregarArquivo(nome, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', montarXLSX(abas));
    }
  } catch (err) {
    console.error(err);
    toast('Erro ao gerar o arquivo');
  }
}

/* ---- PDF da venda (comprovante com promissórias e assinaturas) ---- */
function gerarPdfVenda(v) {
  const doc = criarPDF(),
    e = emp(),
    M = doc.M,
    W = doc.W,
    c = cli(v.clienteId) || { nome: 'Consumidor' },
    larg = W - 2 * M;
  doc.ret(0, doc.H - 84, W, 84, '#3D5AFE');
  const dx = pdfLogoCab(doc, 84);
  doc.texto(M + dx, doc.H - 36, e.nome || 'MEPRO APP', 17, { bold: true, cor: '#ffffff', max: larg - 170 - dx });
  doc.texto(M + dx, doc.H - 52, [docTxt(e), e.telefone].filter(Boolean).join('  ·  '), 8.5, {
    cor: '#e6eaff',
    max: larg - 170 - dx
  });
  doc.texto(M + dx, doc.H - 65, enderecoCompleto(e), 8.5, { cor: '#e6eaff', max: larg - 170 - dx });
  doc.texto(W - M, doc.H - 36, v.status === 'pedido' ? 'PEDIDO' : 'VENDA', 15, {
    bold: true,
    cor: '#ffffff',
    align: 'right'
  });
  doc.texto(W - M, doc.H - 53, 'Nº ' + v.numero, 12, { bold: true, cor: '#ffffff', align: 'right' });
  doc.texto(W - M, doc.H - 68, 'Data ' + fdate(v.data), 8.5, { cor: '#e6eaff', align: 'right' });
  doc.y = doc.H - 104;
  const lin = [
    ['Nome', c.nome],
    ['CPF/CNPJ', c.documento ? fmtDoc(c.documento) : ''],
    ['Telefone', c.telefone || ''],
    ['Endereço', enderecoCompleto(c)]
  ];
  const h = 18 + lin.length * 13;
  doc.ret(M, doc.y - h, larg, h, '#f3f5ff');
  doc.texto(M + 10, doc.y - 13, 'DADOS DO CLIENTE', 9, { bold: true, cor: '#2c45d6' });
  let yy = doc.y - 27;
  lin.forEach(([k, x]) => {
    doc.texto(M + 10, yy, k, 8.8, { cor: '#61727c' });
    doc.texto(M + 95, yy, x || '—', 9.2, { max: larg - 105 });
    yy -= 13;
  });
  doc.y -= h + 10;
  pdfTabela(
    doc,
    [
      { t: 'Produto', w: larg - 235 },
      { t: 'Qtd', w: 55, align: 'right' },
      { t: 'Valor unit.', w: 85, align: 'right' },
      { t: 'Total', w: 95, align: 'right' }
    ],
    v.itens.map(i => ({ c: [i.desc, i.qtd + ' ' + (i.unidade || 'un'), money(i.valor), money(i.qtd * i.valor)] }))
  );
  const tot = (k, x, b) => {
    doc.texto(W - M - 100, doc.y - 10, k, b ? 11 : 9.5, { align: 'right', bold: b, cor: b ? '#16232b' : '#61727c' });
    doc.texto(W - M - 5, doc.y - 10, x, b ? 12 : 9.5, { align: 'right', bold: b, cor: b ? '#2c45d6' : '#16232b' });
    doc.y -= b ? 20 : 15;
  };
  doc.garantir(60);
  if (v.desconto) {
    tot('Subtotal', money(totalVenda(v) + nv(v.desconto)));
    tot('Desconto', '- ' + money(v.desconto));
  }
  tot('TOTAL', money(totalVenda(v)), true);
  if (v.status === 'concluida') {
    doc.texto(
      M,
      doc.y - 10,
      'Forma de pagamento: ' +
        formaVenNome(v.formaPag) +
        (v.formaPag === 'parcelado' ? ' em ' + v.parcCartao + 'x' : '') +
        (v.formaPag !== 'promissoria' ? (v.pago ? ' (pago)' : ' (a receber)') : ''),
      9.5,
      { bold: true }
    );
    doc.y -= 22;
    if (v.formaPag === 'promissoria') {
      pdfSecao(doc, 'Promissórias');
      pdfTabela(
        doc,
        [
          { t: 'Parcela', w: 80 },
          { t: 'Vencimento', w: 110 },
          { t: 'Valor', w: 110, align: 'right' },
          { t: 'Situação', w: larg - 300 }
        ],
        (v.entrada ? [{ c: ['Entrada', fdate(v.data), money(v.entrada), 'Recebida'] }] : []).concat(
          v.parcelas.map((p, i) => ({
            c: [
              `${i + 1}/${v.parcelas.length}`,
              fdate(p.venc),
              money(p.valor),
              p.pago ? 'Recebida em ' + fdate(p.pagoEm) : 'A receber'
            ]
          }))
        )
      );
      pdfQuebrar(
        `Pelo presente, reconheço a dívida de ${money(totalVenda(v) - nv(v.entrada))} referente à compra nº ${v.numero} e me comprometo a pagá-la nas datas e valores acima.`,
        8.8,
        larg
      ).forEach(l => {
        doc.texto(M, doc.y - 8, l, 8.8, { cor: '#61727c' });
        doc.y -= 12;
      });
    }
  }
  if (v.obs) {
    doc.y -= 4;
    pdfQuebrar('Obs.: ' + v.obs, 9, larg).forEach(l => {
      doc.garantir(14);
      doc.texto(M, doc.y - 8, l, 9);
      doc.y -= 12;
    });
  }
  doc.garantir(110);
  doc.y -= 60;
  const cw = (larg - 40) / 2;
  [
    [M, 'Assinatura do cliente', c.nome],
    [M + cw + 40, 'Assinatura do vendedor', v.por || '']
  ].forEach(([x, t, n]) => {
    doc.linha(x, doc.y, x + cw, doc.y, '#16232b', 0.8);
    doc.texto(x + cw / 2, doc.y - 13, t, 9.5, { bold: true, align: 'center' });
    if (n) doc.texto(x + cw / 2, doc.y - 26, n, 9, { align: 'center', max: cw });
  });
  return doc.finalizar('Venda ' + v.numero);
}
function exportarPdfVenda(id) {
  const v = db.vendas.find(x => x.id === id);
  const lim = t =>
    semAcento(t)
      .replace(/[^a-z0-9]+/gi, '-')
      .replace(/^-|-$/g, '');
  try {
    entregarArquivo(
      `Venda-${v.numero}-${lim(cli(v.clienteId)?.nome || 'consumidor')}.pdf`,
      'application/pdf',
      gerarPdfVenda(v)
    );
  } catch (e) {
    console.error(e);
    toast('Erro ao gerar o PDF');
  }
}

/* ---- cliente no setor de vendas ---- */
function verClienteVendas(id) {
  const c = cli(id);
  if (!c) return closeSheet();
  const vs = (db.vendas || [])
    .filter(v => v.clienteId === id && v.status !== 'cancelada')
    .sort((a, b) => b.data.localeCompare(a.data));
  const ab = parcelasAbertas().filter(p => p.v.clienteId === id),
    fin = pode('financeiro');
  openSheet(
    esc(c.nome),
    `<div class="card">
   ${c.telefone ? `<div class="kv"><span>Telefone</span><span>${esc(fmtTel(c.telefone))}</span></div>` : ''}${c.email ? `<div class="kv"><span>E-mail</span><span>${esc(c.email)}</span></div>` : ''}
   ${enderecoCompleto(c) ? `<div class="kv"><span>Endereço</span><span>${esc(enderecoCompleto(c))}</span></div>` : ''}${c.documento ? `<div class="kv"><span>CPF/CNPJ</span><span>${esc(fmtDoc(c.documento))}</span></div>` : ''}
   ${c.obs ? `<div class="kv"><span>Obs.</span><span>${esc(c.obs)}</span></div>` : ''}
   <div class="kv"><span>Compras</span><span>${
     fin
       ? `<b>${money(
           soma(
             vs.filter(v => v.status === 'concluida'),
             totalVenda
           )
         )}</b> (${vs.length})`
       : vs.length
   }</span></div>
   ${fin && ab.length ? `<div class="kv"><span>A receber</span><span><b style="color:var(--${ab.some(p => p.venc < today()) ? 'bad' : 'warn'})">${money(soma(ab, p => p.valor))}</b> (${ab.length})</span></div>` : ''}</div>
  ${c.telefone ? `<div class="btns" style="margin-top:0;margin-bottom:10px"><a class="btn sec" href="tel:${esc(c.telefone.replace(/[^\d+]/g, ''))}">${ic('phone')}Ligar</a><a class="btn sec" target="_blank" rel="noopener" href="${waLink(c.telefone, 'Olá ' + c.nome.split(' ')[0] + '!')}">${ic('wa')}WhatsApp</a></div>` : ''}
  <button class="btn w" onclick="formVenda(null,{clienteId:'${id}'})">${ic('plus')}Nova venda para este cliente</button>
  ${fin && ab.length ? `<h2>Promissórias em aberto</h2>` + ab.map(itemParcela).join('') : ''}
  <h2>Histórico de compras</h2>${vs.map(itemVenda).join('') || '<div class="hint">Nenhuma compra ainda.</div>'}
  <div class="btns"><button class="btn sec" onclick="formCliente('${id}')">${ic('edit')}Editar</button><button class="btn ghost" onclick="delCliente('${id}')">${ic('trash')}Excluir</button></div>`
  );
}

function exemploVendas() {
  const P = (nome, codigo, categoria, preco, custo, est, un = 'un') => {
    const p = {
      id: uid(),
      criado: Date.now(),
      nome,
      codigo,
      categoria,
      preco,
      custo,
      unidade: un,
      estoqueOn: true,
      estoque: est,
      estoqueMin: 3,
      ativo: true
    };
    (db.produtos = db.produtos || []).push(p);
    return p;
  };
  const a = P('Ventilador de mesa 40 cm', 'VEN40', 'Eletrodomésticos', 189.9, 120, 12),
    b = P('Ventilador de teto 3 pás', 'VTE3', 'Eletrodomésticos', 349, 230, 5),
    c2 = P('Climatizador portátil', 'CLI01', 'Eletrodomésticos', 899, 610, 2),
    d = P('Controle remoto universal', 'CTR01', 'Acessórios', 39.9, 15, 30),
    e2 = P('Filtro de ar lavável', 'FIL01', 'Acessórios', 24.5, 9, 40);
  const C = (nome, tel, bairro, doc) => {
    const c = {
      id: uid(),
      criado: Date.now(),
      nome,
      telefone: tel,
      bairro,
      cidade: 'Manaus',
      uf: 'AM',
      documento: doc || '',
      equipamentos: []
    };
    db.clientes.push(c);
    return c;
  };
  const c1 = C('Ana Souza', '(92) 99111-2233', 'Aleixo', '529.982.247-25'),
    cc = C('Bruno Lima', '(92) 98222-3344', 'Centro'),
    c3 = C('Loja Bom Preço Ltda', '(92) 3233-4455', 'Cachoeirinha', '11.222.333/0001-81');
  const t = today(),
    V = (cl, data, itens, forma, extra = {}) => {
      const v = Object.assign(
        {
          id: uid(),
          numero: (db.config.seqVenda = (+db.config.seqVenda || 0) + 1),
          criado: Date.now(),
          por: st.user.nome,
          status: 'concluida',
          clienteId: cl ? cl.id : '',
          data,
          itens: itens.map(([p, q]) => ({ produtoId: p.id, desc: p.nome, unidade: p.unidade, qtd: q, valor: p.preco })),
          desconto: 0,
          formaPag: forma,
          pago: true,
          pagoEm: data,
          parcelas: [],
          entrada: 0
        },
        extra
      );
      db.vendas = db.vendas || [];
      db.vendas.push(v);
      return v;
    };
  V(
    c1,
    addDays(t, -40),
    [
      [a, 2],
      [d, 1]
    ],
    'pix'
  );
  V(cc, addDays(t, -20), [[b, 1]], 'parcelado', { parcCartao: 3 });
  V(null, addDays(t, -3), [[e2, 4]], 'dinheiro');
  V(
    c3,
    t,
    [
      [d, 5],
      [e2, 10]
    ],
    'debito'
  );
  const vp = V(c1, addDays(t, -50), [[c2, 1]], 'promissoria', {
    entrada: 200,
    intervaloDias: 30,
    pago: false,
    pagoEm: ''
  });
  vp.parcelas = [0, 1, 2, 3].map(i => ({
    venc: addMonths(addDays(t, -20), i),
    valor: 174.75,
    pago: i === 0,
    pagoEm: i === 0 ? addDays(t, -19) : ''
  }));
  V(
    cc,
    addDays(t, -1),
    [
      [a, 1],
      [e2, 2]
    ],
    'pix',
    { status: 'pedido', pago: false, pagoEm: '', formaPag: '' }
  );
  save();
  render();
  toast('Dados de exemplo de vendas carregados');
}
