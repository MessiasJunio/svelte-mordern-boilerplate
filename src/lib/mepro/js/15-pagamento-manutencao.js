/* ---------- FORMA DE PAGAMENTO ---------- */
const FORMAS_PAG = [
  ['dinheiro', 'Dinheiro'],
  ['pix', 'Pix'],
  ['debito', 'Cartão de débito'],
  ['credito', 'Cartão de crédito à vista'],
  ['parcelado', 'Cartão de crédito parcelado']
];
const formaNome = k => (FORMAS_PAG.find(f => f[0] === k) || [])[1] || '';
function pagTexto(s) {
  if (s && s.formaPag === 'promissoria') return 'Promissória (' + (s.promParcelas || []).length + 'x)';
  if (!s || !s.pago || !s.formaPag) return '';
  const n = Number(s.parcelas) || 0;
  return s.formaPag === 'parcelado' && n > 1
    ? `Cartão de crédito – ${n}x de ${money((Number(s.valor) || 0) / n)}`
    : formaNome(s.formaPag);
}
// campos reutilizáveis: p = prefixo dos ids; valorFn = expressão JS que devolve o valor do serviço
function pagCampos(p, forma, parcelas, valorFn, opcional) {
  const ops = opcional ? [['', 'A combinar']].concat(FORMAS_PAG) : FORMAS_PAG;
  return `<label>Forma de pagamento${opcional ? '' : ' *'}</label>
  <div class="pagops" id="${p}Formas">${ops.map(([k, l]) => `<button type="button" class="chip ${forma === k ? 'on' : ''}" data-k="${k}" onclick="pagEscolher('${p}','${k}',${valorFn})">${l}</button>`).join('')}</div>
  <input type="hidden" id="${p}Forma" value="${forma || ''}">
  <div id="${p}ParcBox" style="display:${forma === 'parcelado' ? 'block' : 'none'}"><label>Número de parcelas</label>
   <select class="in" id="${p}Parc" onchange="pagParcInfo('${p}',${valorFn})">${Array.from(
     { length: 11 },
     (_, i) => i + 2
   )
     .map(n => `<option value="${n}" ${Number(parcelas) === n ? 'selected' : ''}>${n}x</option>`)
     .join('')}</select>
   <div class="hint" id="${p}ParcInfo"></div></div>`;
}
function pagEscolher(p, k, valor) {
  $(p + 'Forma').value = k;
  document.querySelectorAll(`#${p}Formas .chip`).forEach(c => c.classList.toggle('on', c.dataset.k === k));
  $(p + 'ParcBox').style.display = k === 'parcelado' ? 'block' : 'none';
  pagParcInfo(p, valor);
}
function pagParcInfo(p, valor) {
  const el = $(p + 'ParcInfo');
  if (!el) return;
  const n = Number(val(p + 'Parc')) || 2,
    v = Number(valor) || 0;
  el.textContent = v ? `${n}x de ${money(v / n)} (total ${money(v)})` : '';
}
function pagTextoOrc(f, n, total) {
  if (!f) return '';
  n = Number(n) || 0;
  return f === 'parcelado' && n > 1
    ? `Cartão de crédito parcelado em ${n}x${total ? ' de ' + money(total / n) : ''}`
    : formaNome(f);
}
function lerPag(p) {
  const f = val(p + 'Forma');
  return { formaPag: f, parcelas: f === 'parcelado' ? Number(val(p + 'Parc')) || 2 : 1 };
}
function marcarPago(id, volta) {
  const sv = db.servicos.find(x => x.id === id);
  if (!sv) return;
  openSheet(
    'Registrar pagamento',
    `
  <div class="card"><div class="kv"><span>Cliente</span><span>${esc(cli(sv.clienteId)?.nome || '—')}</span></div><div class="kv"><span>Serviço</span><span>${esc(sv.tipo)} · ${fdate(sv.data)}</span></div><div class="kv"><span>Valor</span><span><b>${money(sv.valor)}</b></span></div></div>
  ${pagCampos('mp', '', 2, Number(sv.valor) || 0)}
  <label>Data do pagamento</label><input class="in" type="date" id="mpData" value="${today()}">
  <div class="btns"><button class="btn ok full" onclick="confirmarPago('${id}',${volta ? 1 : 0})">${ic('check')}Confirmar pagamento</button><button class="btn sec full" onclick="${volta ? 'closeSheet()' : `verServico('${id}')`}">Cancelar</button></div>`
  );
}
function confirmarPago(id, volta) {
  const sv = db.servicos.find(x => x.id === id);
  if (!sv) return;
  const pg = lerPag('mp');
  if (!pg.formaPag) {
    toast('Escolha a forma de pagamento');
    return;
  }
  Object.assign(sv, pg, { pago: true, pagoEm: val('mpData') || today() });
  save();
  render();
  if (volta) closeSheet();
  else verServico(id);
  toast('Pagamento registrado · ' + pagTexto(sv));
}

/* ---------- FOTOS DE EVIDÊNCIA (coleção empresas/{e}/fotos, 1 documento por foto) ---------- */
let fotosForm = { itens: [], remover: [], carregando: false, servico: null };
function iniciarFotosForm(id) {
  fotosForm = { itens: [], remover: [], carregando: false, servico: id || null };
  renderFotosForm();
  const sv = id && db.servicos.find(x => x.id === id);
  if (sv && sv.nFotos) {
    fotosForm.carregando = true;
    renderFotosForm();
    carregarFotosServico(id)
      .then(l => {
        if (fotosForm.servico !== id) return;
        fotosForm.itens = l.map(f => ({ id: f.id, data: f.data }));
        fotosForm.carregando = false;
        renderFotosForm();
      })
      .catch(e => {
        fotosForm.carregando = false;
        renderFotosForm();
        toast(msgErro(e));
      });
  }
}
function renderFotosForm() {
  const el = $('sFotos');
  if (!el) return;
  if (fotosForm.carregando) {
    el.innerHTML = `<div class="hint">Carregando fotos…</div>`;
    return;
  }
  el.innerHTML = fotosForm.itens
    .map(
      (f, i) =>
        `<div class="evth" style="background-image:url('${f.data}')" onclick="verFotoForm(${i})">${f.novo || pode('excluir') ? `<button type="button" class="evx" aria-label="Remover foto" onclick="event.stopPropagation();removerFotoForm(${i})">×</button>` : ''}${f.novo ? '<span class="evnovo">nova</span>' : ''}</div>`
    )
    .join('');
}
function evidSelecionada(inp) {
  const f = inp.files && inp.files[0];
  inp.value = '';
  if (!f) return;
  if (!/^image\//.test(f.type)) {
    toast('Escolha uma imagem (foto)');
    return;
  }
  if (fotosForm.itens.length >= 10) {
    toast('Máximo de 10 fotos por serviço');
    return;
  }
  toast('Preparando a foto…');
  compactarFoto(f, 1280, 0.72)
    .then(data => {
      fotosForm.itens.push({ id: uid(), data, novo: true });
      renderFotosForm();
    })
    .catch(() => toast('Não foi possível abrir esta imagem'));
}
function compactarFoto(file, max, q) {
  return new Promise((ok, erro) => {
    const url = URL.createObjectURL(file),
      img = new Image();
    img.onload = () => {
      let lado = max,
        qual = q,
        out = '';
      for (let t = 0; t < 5; t++) {
        const k = Math.min(1, lado / Math.max(img.width, img.height)),
          w = Math.round(img.width * k),
          h = Math.round(img.height * k);
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        out = c.toDataURL('image/jpeg', qual);
        if (out.length < 700000) break;
        lado = Math.round(lado * 0.8);
        qual = Math.max(0.5, qual - 0.08);
      }
      URL.revokeObjectURL(url);
      ok(out);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      erro();
    };
    img.src = url;
  });
}
function removerFotoForm(i) {
  const f = fotosForm.itens[i];
  if (!f) return;
  if (!f.novo && !pode('excluir')) {
    toast('Seu perfil não tem permissão para excluir');
    return;
  }
  askConfirm(
    'Remover esta foto do serviço?',
    () => {
      fotosForm.itens.splice(i, 1);
      if (!f.novo) fotosForm.remover.push(f.id);
      renderFotosForm();
    },
    'Remover'
  );
}
async function carregarFotosServico(id) {
  const qs = await FBM.getDocs(FBM.query(cref(`empresas/${empAtual}/fotos`), FBM.where('servicoId', '==', id)));
  const sv = db.servicos.find(x => x.id === id),
    ordem = (sv && sv.fotos) || [];
  return qs.docs
    .map(d => Object.assign({}, d.data(), { id: d.id }))
    .sort((a, b) => ordem.indexOf(a.id) - ordem.indexOf(b.id) || (a.criado || 0) - (b.criado || 0));
}
async function gravarFotos(servicoId, novas, remover) {
  const e = empAtual;
  nuvem.pend++;
  atualizarStatus();
  try {
    for (const f of novas)
      await FBM.setDoc(dref(`empresas/${e}/fotos/${f.id}`), {
        id: f.id,
        servicoId,
        data: f.data,
        criado: Date.now(),
        por: st.user.nome
      });
    for (const id of remover) await FBM.deleteDoc(dref(`empresas/${e}/fotos/${id}`));
  } finally {
    nuvem.pend--;
    atualizarStatus();
  }
}
async function apagarColecao(path) {
  try {
    const qs = await FBM.getDocs(cref(path));
    const ops = qs.docs.map(d => ({ t: 'del', p: path + '/' + d.id }));
    await gravar(ops);
  } catch (e) {
    console.warn(e);
  }
}
function verFoto(i) {
  window._fotoLista = window._fotosView || [];
  abrirVisor(i);
}
function verFotoForm(i) {
  window._fotoLista = fotosForm.itens;
  abrirVisor(i);
}
function abrirVisor(i) {
  const l = window._fotoLista || [];
  if (!l[i]) return;
  window._fotoIdx = i;
  let v = $('visor');
  if (!v) {
    v = document.createElement('div');
    v.id = 'visor';
    document.body.appendChild(v);
  }
  v.innerHTML = `<img src="${l[i].data}" alt="Foto ${i + 1}"><div class="vbar"><button onclick="abrirVisor(${(i - 1 + l.length) % l.length})" ${l.length < 2 ? 'disabled' : ''}>‹</button><span>${i + 1} de ${l.length}</span><button onclick="abrirVisor(${(i + 1) % l.length})" ${l.length < 2 ? 'disabled' : ''}>›</button></div><button class="vx" onclick="$('visor').remove()" aria-label="Fechar">×</button>`;
}

/* ---------- PRÓXIMA MANUTENÇÃO ---------- */
function verManut(sid) {
  const m = manutencoes().find(x => x.serv.id === sid);
  if (!m) return;
  const c = m.cliente;
  const nome = c.nome.split(' ')[0];
  const msg = msgManutVencida(c, [m]);
  openSheet(
    'Próxima manutenção',
    `
  <div class="card">
   <div class="kv"><span>Cliente</span><span><button class="mutlink" onclick="verCliente('${c.id}')">${esc(c.nome)}</button></span></div>
   <div class="kv"><span>${tEq(1)}</span><span>${m.equip ? esc(equipName(m.equip)) : 'Geral'}</span></div>
   <div class="kv"><span>Último serviço</span><span>${m.serv.data ? fdate(m.serv.data) + ' · ' + esc(m.serv.tipo || 'Serviço') : '—'}${m.serv._eq ? ' <span class="tag" style="font-size:10.5px">data do cadastro</span>' : ''}</span></div>
   <div class="kv"><span>Prevista para</span><span><b>${fdate(m.proxima)}</b></span></div>
   <div class="kv"><span>Situação</span><span>${manutTag(m)}</span></div>
  </div>
  ${
    m.agendado
      ? `<button class="btn sec w" onclick="verAgenda('${m.agendado.id}')">${ic('cal')}Ver agendamento (${fdate(m.agendado.data)})</button>`
      : `<button class="btn w" onclick="formAgenda(null,{clienteId:'${c.id}',equipId:'${m.serv.equipId || ''}',data:'${m.proxima < today() ? today() : m.proxima}',tipo:'${servPadrao()}'})">${ic('cal')}Agendar manutenção</button>`
  }
  ${c.telefone ? `<label>Mensagem do WhatsApp (pode editar antes de enviar)</label><textarea id="mvMsg" rows="12" oninput="$('mvEnv').href=waLink('${esc(c.telefone)}',this.value)">${esc(msg)}</textarea>` : ''}
  <div class="btns">${c.telefone ? `<a id="mvEnv" class="btn sec full" target="_blank" rel="noopener" href="${waLink(c.telefone, msg)}">${ic('wa')}${m.dias < 0 ? 'Avisar manutenção vencida' : 'Enviar lembrete no WhatsApp'}</a>` : ''}
  <button class="btn sec" onclick="adiarManut('${sid}',1)">Adiar 1 mês</button><button class="btn sec" onclick="adiarManut('${sid}',0)">Remover lembrete</button></div>
`
  );
}
function adiarManut(sid, n) {
  if (String(sid).startsWith('eq:')) {
    const m = manutencoes().find(x => x.serv.id === sid);
    if (!m || !m.equip) return;
    const e = m.equip;
    if (n) {
      e.proxManut = addMonths(e.proxManut, n);
      e.proxManutEm = today();
      toast('Adiada para ' + fdate(e.proxManut));
    } else {
      e.proxManut = '';
      const u = servsFeitos()
        .filter(s => s.clienteId === m.cliente.id && orcEquipIds(s).includes(e.id) && s.proxima)
        .sort((a, b) => b.data.localeCompare(a.data))[0];
      if (u) {
        u.proxima = '';
        u.intervalo = '';
      }
      toast('Lembrete removido');
    }
    save();
    render();
    return n ? verManut(sid) : closeSheet();
  }
  const s = db.servicos.find(x => x.id === sid);
  if (n) {
    s.proxima = addMonths(s.proxima, n);
    s.intervalo = 'custom';
    toast('Adiada para ' + fdate(s.proxima));
  } else {
    s.proxima = '';
    s.intervalo = '';
    toast('Lembrete removido');
  }
  save();
  render();
  n ? verManut(sid) : closeSheet();
}
