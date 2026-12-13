/* ================= SHEET (modal) ================= */
function formEmpOk() {
  const e = $('sheet').dataset.emp;
  if (e && e !== (empAtual || '')) {
    closeSheet();
    toast('A empresa selecionada mudou com este formulário aberto. Nada foi salvo – abra o cadastro novamente.');
    return false;
  }
  return true;
}
function openSheet(title, body) {
  $('sheet').dataset.emp = empAtual || '';
  $('sheet').innerHTML =
    `<div class="sh-h"><h3>${title}</h3><button class="x" onclick="closeSheet()" aria-label="Fechar"><svg viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12"/></svg></button></div>${body}`;
  $('ov').style.display = 'block';
  requestAnimationFrame(() => $('sheet').classList.add('open'));
  $('sheet').scrollTop = 0;
}
function closeSheet() {
  $('sheet').classList.remove('open');
  $('ov').style.display = 'none';
}
const val = id => ($(id)?.value || '').trim();
/* ---- campo de cliente com busca por nome ---- */
const semAcento = t =>
  String(t || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
function cliPicker(id, eqId, sel) {
  const c = cli(sel);
  return `<div class="cpick"><input type="hidden" id="${id}" value="${c ? c.id : ''}" data-eq="${eqId}">
   <div class="cpin"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
   <input class="in" id="${id}_q" value="${esc(c ? c.nome : '')}" placeholder="Nome, CPF ou CNPJ do ${tCli()}…" autocomplete="off" autocorrect="off" spellcheck="false"
     oninput="cpFiltro('${id}',true)" onfocus="this.select();cpFiltro('${id}',false)" onblur="setTimeout(()=>{if(document.activeElement!==$('${id}_q'))cpFechar('${id}')},200)" onkeydown="cpTecla(event,'${id}')">
   <button type="button" class="cpx" id="${id}_x" style="display:${c ? 'grid' : 'none'}" onmousedown="event.preventDefault()" onclick="cpLimpar('${id}')" aria-label="Limpar">×</button></div>
   <div class="cplist" id="${id}_l"></div></div>`;
}
function cpFiltro(id, digitou) {
  const q = $(id + '_q').value,
    h = $(id),
    l = $(id + '_l');
  if (digitou && h.value) {
    const c = cli(h.value);
    if (!c || c.nome !== q) {
      h.value = '';
      cpEquip(id);
    }
  }
  $(id + '_x').style.display = q ? 'grid' : 'none';
  const nq = semAcento(q.trim()),
    termos = nq.split(/\s+/).filter(Boolean);
  const todos = db.clientes.slice().sort((a, b) => a.nome.localeCompare(b.nome));
  const dg = soDig(q),
    porDoc = dg.length >= 3 && !/[a-z]/i.test(nq);
  const ach = (
    h.value && !digitou
      ? todos
      : todos.filter(c => {
          if (porDoc) return soDig(c.documento).includes(dg) || soDig(c.telefone).includes(dg);
          const t = semAcento(
            [
              c.nome,
              c.documento,
              c.telefone,
              c.bairro,
              c.endereco,
              ...(c.equipamentos || []).map(e => (e.placa || '') + ' ' + (e.placa || '').replace('-', ''))
            ].join(' ')
          );
          return termos.every(x => t.includes(x));
        })
  ).sort((a, b) => (semAcento(b.nome).startsWith(nq) ? 1 : 0) - (semAcento(a.nome).startsWith(nq) ? 1 : 0));
  const marca = nome => {
    if (!termos.length) return esc(nome);
    const sa = semAcento(nome);
    const i = sa.indexOf(termos[0]);
    return i < 0
      ? esc(nome)
      : esc(nome.slice(0, i)) +
          '<b>' +
          esc(nome.slice(i, i + termos[0].length)) +
          '</b>' +
          esc(nome.slice(i + termos[0].length));
  };
  let html = ach
    .slice(0, 30)
    .map(
      (c, i) =>
        `<div class="cpit ${c.id === h.value ? 'sel' : ''}" data-id="${c.id}" onmousedown="event.preventDefault()" onclick="cpEscolher('${id}','${c.id}')"><div>${marca(c.nome)} ${tagFunc(c)}</div><small>${esc([c.documento ? fmtDoc(c.documento) : '', c.telefone, c.bairro].filter(Boolean).join(' · ') || '—')}</small></div>`
    )
    .join('');
  if (!ach.length)
    html = `<div class="cpvazio">Nenhum ${tCli()} encontrado${q.trim() ? (porDoc ? ' com o CPF/CNPJ/telefone “' : ' para “') + esc(q.trim()) + '”' : ''}.</div>`;
  if (ach.length > 30)
    html += `<div class="cpvazio">Mostrando 30 de ${ach.length}. Continue digitando para filtrar.</div>`;
  if (q.trim() && !porDoc && pode('clientes') && !ach.some(c => semAcento(c.nome) === nq))
    html += `<div class="cpit cpnovo" onmousedown="event.preventDefault()" onclick="cpNovo('${id}')">+ Cadastrar novo ${tCli()} “${esc(q.trim())}”</div>`;
  l.innerHTML = html;
  l.style.display = 'block';
  l.dataset.idx = '-1';
}
function cpEscolher(id, cid) {
  const c = cli(cid);
  if (!c) return;
  $(id).value = cid;
  $(id + '_q').value = c.nome;
  $(id + '_x').style.display = 'grid';
  cpFechar(id);
  cpEquip(id);
  $(id + '_q').blur();
}
function cpFechar(id) {
  const l = $(id + '_l');
  if (l) l.style.display = 'none';
  const h = $(id),
    q = $(id + '_q');
  if (h && q && !h.value && q.value && document.activeElement !== q) {
    q.classList.add('cperr');
  } else if (q) q.classList.remove('cperr');
}
function cpLimpar(id) {
  $(id).value = '';
  $(id + '_q').value = '';
  cpEquip(id);
  $(id + '_q').focus();
  cpFiltro(id, true);
}
function cpEquip(id) {
  if (id === 'aCli' && $('aOsBox')) setTimeout(aOsUi, 0);
  if (id === 'mnCli') {
    setTimeout(mnCliUi, 0);
    return;
  }
  const h = $(id),
    eq = $(h.dataset.eq);
  if (eq) {
    eq.innerHTML = eq.dataset.multi ? eqChecks(h.value, []) : eqOptions(h.value);
    if (eq.dataset.multi) eqContar();
  }
}
/* ---- vários equipamentos no orçamento ---- */
function orcEquipIds(o) {
  return Array.isArray(o.equipIds) ? o.equipIds.filter(Boolean) : o.equipId ? [o.equipId] : [];
}
function orcEquips(o) {
  const c = cli(o.clienteId);
  return orcEquipIds(o)
    .map(id => equip(c, id))
    .filter(Boolean);
}
/* nomes dos equipamentos de um serviço/orçamento: "A, B" */
function eqNomes(o) {
  return orcEquips(o)
    .map(e => equipName(e))
    .join(', ');
}
function eqChecks(cid, sel, rel) {
  rel = rel || {};
  const c = cli(cid),
    l = (c && c.equipamentos) || [];
  if (!cid)
    return '<div class="hint" style="margin:4px 2px">Escolha o cliente para ver os ' + tEq(0, 1) + ' dele.</div>';
  if (!l.length)
    return (
      '<div class="hint" style="margin:4px 2px">Este cliente não tem ' +
      tEq(0, 1) +
      ' cadastrados. Fica como geral (cadastre os ' +
      tEq(0, 1) +
      ' na ficha do cliente).</div>'
    );
  return `<div class="eqsel">${l.map(e => `<div><label class="eqopt"><input type="checkbox" class="oEqChk" value="${e.id}" ${sel.includes(e.id) ? 'checked' : ''} onchange="eqContar()"><span><b>${esc(equipName(e))}</b></span></label><textarea class="in oEqRel" data-id="${e.id}" rows="2" placeholder="Relatório técnico deste ${tEq(0)} (opcional)" style="margin-top:4px;${sel.includes(e.id) ? '' : 'display:none'}">${esc(rel[e.id] || '')}</textarea></div>`).join('')}</div>
  <div style="display:flex;justify-content:space-between;align-items:center;margin:4px 2px 0"><span class="hint" id="oEqN" style="margin:0"></span>${l.length > 1 ? '<button type="button" class="mutlink" onclick="eqTodos()">Marcar todos</button>' : ''}</div>`;
}
function eqMarcados() {
  return [...document.querySelectorAll('.oEqChk:checked')].map(x => x.value);
}
function eqContar() {
  document.querySelectorAll('.oEqChk').forEach(x => {
    const t = document.querySelector(`.oEqRel[data-id="${x.value}"]`);
    if (t) t.style.display = x.checked ? '' : 'none';
  });
  const el = $('oEqN');
  if (!el) return;
  const n = eqMarcados().length;
  el.textContent = n ? `${n} ${tEq(0, n > 1)} selecionado${n > 1 ? 's' : ''}` : 'Nenhum marcado = geral';
}
/* relatório técnico por equipamento: { idEquip: texto }, só dos marcados */
function eqRelLer() {
  const r = {};
  eqMarcados().forEach(id => {
    const t = document.querySelector(`.oEqRel[data-id="${id}"]`);
    if (t && t.value.trim()) r[id] = t.value.trim();
  });
  return r;
}
/* [[equip, texto]] dos equipamentos do serviço/orçamento que têm relatório */
function eqRels(o) {
  const r = o.eqRel || {};
  return orcEquips(o)
    .filter(e => r[e.id])
    .map(e => [e, r[e.id]]);
}
function eqRelHtml(o) {
  const l = eqRels(o);
  return l.length
    ? `<div class="card"><b>Relatório técnico por ${tEq(0)}</b>${l.map(([e, t]) => `<div style="margin-top:8px"><b style="color:var(--pri)">${esc(equipName(e))}</b><div style="white-space:pre-line">${esc(t)}</div></div>`).join('')}</div>`
    : '';
}
function eqRelTexto(o) {
  const l = eqRels(o);
  return l.length ? '\n\n*Relatório técnico*' + l.map(([e, t]) => '\n\n_' + equipName(e) + '_\n' + t).join('') : '';
}
function eqTodos() {
  const l = [...document.querySelectorAll('.oEqChk')];
  const tudo = l.every(x => x.checked);
  l.forEach(x => (x.checked = !tudo));
  eqContar();
}
function cpTecla(e, id) {
  const l = $(id + '_l'),
    its = [...l.querySelectorAll('.cpit')];
  if (!its.length) return;
  let i = Number(l.dataset.idx || -1);
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    i = e.key === 'ArrowDown' ? Math.min(its.length - 1, i + 1) : Math.max(0, i - 1);
    its.forEach((x, k) => x.classList.toggle('foco', k === i));
    l.dataset.idx = i;
    its[i].scrollIntoView({ block: 'nearest' });
  } else if (e.key === 'Enter') {
    e.preventDefault();
    its[i >= 0 ? i : 0].click();
  } else if (e.key === 'Escape') cpFechar(id);
}
function cpNovo(id) {
  if (!formEmpOk()) return;
  if (!pode('clientes')) {
    toast('Seu perfil não tem permissão para cadastrar clientes');
    return;
  }
  const nome = $(id + '_q').value.trim();
  if (!nome) return;
  const c = {
    id: uid(),
    nome,
    telefone: '',
    email: '',
    endereco: '',
    bairro: '',
    obs: '',
    criado: Date.now(),
    equipamentos: [],
    empresaId: empAtual
  };
  db.clientes.push(c);
  save();
  cpEscolher(id, c.id);
  toast('Cliente “' + nome + '” cadastrado. Complete os dados depois na aba Clientes.');
}
function cliOptions(sel) {
  return (
    '<option value="">Selecione o cliente…</option>' +
    db.clientes
      .slice()
      .sort((a, b) => a.nome.localeCompare(b.nome))
      .map(c => `<option value="${c.id}" ${c.id === sel ? 'selected' : ''}>${esc(c.nome)}</option>`)
      .join('')
  );
}
function eqOptions(cid, sel) {
  const c = cli(cid);
  return (
    '<option value="">Geral / não especificado</option>' +
    ((c && c.equipamentos) || [])
      .map(e => `<option value="${e.id}" ${e.id === sel ? 'selected' : ''}>${esc(equipName(e))}</option>`)
      .join('')
  );
}
function needClient() {
  if (!db.clientes.length) {
    toast('Cadastre um cliente primeiro');
    formCliente();
    return true;
  }
  return false;
}
