/* ---------- CLIENTE ---------- */
/* ---- MÁSCARAS: telefone e CPF/CNPJ ---- */
function fmtTel(v) {
  let d = String(v || '').replace(/\D/g, '');
  if (!d) return '';
  if (d.startsWith('0800')) {
    d = d.slice(0, 11);
    return [d.slice(0, 4), d.slice(4, 7), d.slice(7)].filter(Boolean).join(' ');
  }
  let pre = '';
  if (d.length > 11 && d.startsWith('55')) {
    pre = '+55 ';
    d = d.slice(2);
  }
  d = d.slice(0, 11);
  let r =
    d.length <= 2
      ? '(' + d
      : d.length <= 6
        ? `(${d.slice(0, 2)}) ${d.slice(2)}`
        : d.length <= 10
          ? `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
          : `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  return pre + r;
}
function fmtDoc(v) {
  const d = String(v || '')
    .replace(/\D/g, '')
    .slice(0, 14);
  return d.length <= 11 ? fmtCpf(d) : fmtCnpj(d);
}
const MASCARAS = { tel: fmtTel, doc: fmtDoc, cpf: v => fmtCpf(v), cnpj: v => fmtCnpj(v), cep: v => fmtCep(v) };
function aplicarMascara(el) {
  const f = MASCARAS[el.dataset.mask];
  if (!f) return;
  const pos = el.selectionStart ?? el.value.length,
    dAntes = el.value.slice(0, pos).replace(/\D/g, '').length;
  const novo = f(el.value);
  if (novo === el.value) return;
  el.value = novo;
  if (document.activeElement === el) {
    let p = 0,
      n = 0;
    while (p < novo.length && n < dAntes) {
      if (/\d/.test(novo[p])) n++;
      p++;
    }
    if (n === dAntes && p < novo.length && !/\d/.test(novo[p]) && dAntes === novo.replace(/\D/g, '').length)
      p = novo.length;
    try {
      el.setSelectionRange(p, p);
    } catch (e) {}
  }
}
document.addEventListener(
  'input',
  e => {
    if (e.target && e.target.dataset && e.target.dataset.mask) aplicarMascara(e.target);
  },
  true
);
document.addEventListener(
  'blur',
  e => {
    if (e.target && e.target.dataset && e.target.dataset.mask) {
      aplicarMascara(e.target);
      if (e.target.dataset.mask === 'doc') checarDocCliente();
    }
  },
  true
);
function checarDocCliente() {
  const el = $('fDoc'),
    h = $('fDocOk');
  if (!el || !h) return;
  const d = el.value.replace(/\D/g, '');
  if (!d) {
    h.textContent = '';
    return;
  }
  if (d.length === 11 || d.length === 14) {
    const ok = d.length === 11 ? cpfValido(d) : cnpjValido(d);
    h.textContent = ok
      ? `✓ ${d.length === 11 ? 'CPF' : 'CNPJ'} válido`
      : `✗ ${d.length === 11 ? 'CPF' : 'CNPJ'} inválido`;
    h.style.color = ok ? 'var(--ok)' : 'var(--bad)';
  } else {
    h.textContent = d.length < 11 ? 'CPF tem 11 números' : 'CNPJ tem 14 números';
    h.style.color = 'var(--mut)';
  }
}
function docClienteValido(v) {
  const d = String(v || '').replace(/\D/g, '');
  if (!d) return { ok: true };
  if (d.length === 11) return { ok: cpfValido(d), msg: 'CPF inválido – confira os números' };
  if (d.length === 14) return { ok: cnpjValido(d), msg: 'CNPJ inválido – confira os números' };
  return { ok: false, msg: 'CPF/CNPJ incompleto: CPF tem 11 números e CNPJ 14' };
}
function telValido(v) {
  const d = String(v || '').replace(/\D/g, '');
  return (
    !d ||
    d.length === 10 ||
    d.length === 11 ||
    (d.startsWith('0800') && d.length === 11) ||
    (d.startsWith('55') && (d.length === 12 || d.length === 13))
  );
}

/* ---- CEP: ViaCEP (principal) e BrasilAPI (reserva) ---- */
function fmtCep(v) {
  const d = String(v || '')
    .replace(/\D/g, '')
    .slice(0, 8);
  return d.length > 5 ? d.slice(0, 5) + '-' + d.slice(5) : d;
}
function enderecoCompleto(c) {
  if (!c) return '';
  const l1 = c.endereco || '';
  const cid = [c.cidade, c.uf].filter(Boolean).join('/');
  return [l1, c.bairro, cid, c.cep ? 'CEP ' + c.cep : ''].filter(Boolean).join(' – ');
}
let _cepUlt = {};
async function consultaCep(cep) {
  const tempo = ms => new Promise((_, rej) => setTimeout(() => rej(new Error('tempo')), ms));
  try {
    const r = await Promise.race([fetch(`https://viacep.com.br/ws/${cep}/json/`), tempo(8000)]);
    const j = await r.json();
    if (j && j.erro) return { naoEncontrado: true };
    if (j && j.cep)
      return { logradouro: j.logradouro || '', bairro: j.bairro || '', cidade: j.localidade || '', uf: j.uf || '' };
  } catch (e) {}
  try {
    const r = await Promise.race([fetch(`https://brasilapi.com.br/api/cep/v1/${cep}`), tempo(8000)]);
    if (r.status === 404) return { naoEncontrado: true };
    const j = await r.json();
    if (j && j.cep)
      return { logradouro: j.street || '', bairro: j.neighborhood || '', cidade: j.city || '', uf: j.state || '' };
    if (j && (j.type === 'service_error' || j.name === 'CepPromiseError')) return { naoEncontrado: true };
  } catch (e) {}
  return { semConexao: true };
}
async function buscarCep(forcar, p = 'f') {
  const $p = k => $(p + k);
  const inp = $p('Cep');
  if (!inp) return;
  const cep = inp.value.replace(/\D/g, ''),
    msg = $p('CepMsg'),
    btn = $p('CepBtn');
  if (cep.length !== 8) {
    msg.innerHTML = '<span style="color:var(--bad)">Digite os 8 números do CEP.</span>';
    return;
  }
  if (cep === _cepUlt[p] && !forcar) return;
  _cepUlt[p] = cep;
  btn.disabled = true;
  btn.textContent = '…';
  msg.textContent = 'Buscando endereço…';
  msg.style.color = 'var(--mut)';
  const r = await consultaCep(cep);
  btn.disabled = false;
  btn.textContent = 'Buscar';
  if (!$p('Cep') || $p('Cep').value.replace(/\D/g, '') !== cep) return; // usuário mudou o CEP ou fechou a tela
  if (r.semConexao) {
    msg.innerHTML =
      '<span style="color:var(--warn)">Não foi possível consultar o CEP agora (sem internet?). Preencha o endereço manualmente.</span>';
    _cepUlt[p] = '';
    return;
  }
  if (r.naoEncontrado) {
    msg.innerHTML =
      '<span style="color:var(--bad)">CEP não encontrado. Confira o número ou preencha o endereço manualmente.</span>';
    $p('Log').focus();
    return;
  }
  const campos = [
    ['Log', 'logradouro', 'rua'],
    ['Bairro', 'bairro', 'bairro'],
    ['Cid', 'cidade', 'cidade'],
    ['Uf', 'uf', 'UF']
  ];
  const faltando = [];
  campos.forEach(([id, k, nome]) => {
    const el = $p(id);
    if (r[k]) {
      el.value = r[k];
      el.classList.remove('cepvazio');
      el.classList.add('cepok');
      setTimeout(() => el.classList.remove('cepok'), 1500);
    } else {
      el.value = '';
      el.classList.add('cepvazio');
      faltando.push(nome);
    }
  });
  msg.innerHTML = faltando.length
    ? `<span style="color:var(--ok)">✓ Endereço encontrado.</span> Complete: <b>${faltando.join(', ')}</b> e o número.`
    : '<span style="color:var(--ok)">✓ Endereço preenchido.</span> Agora informe o número e o complemento.';
  const primeiroVazio = campos.map(c => p + c[0]).find(id => !$(id).value);
  ($(primeiroVazio) || $p('Num')).focus();
}
// bloco de endereço reutilizável (cliente e empresa)
function camposEndereco(p, o, cidadeAntiga) {
  return `<label for="${p}Cep">CEP</label>
  <div class="cepbox"><input class="in" id="${p}Cep" inputmode="numeric" data-mask="cep" maxlength="9" value="${esc(fmtCep(o.cep))}" placeholder="00000-000" oninput="this.value=fmtCep(this.value);if(this.value.length===9)buscarCep(false,'${p}')" onkeydown="if(event.key==='Enter'){event.preventDefault();buscarCep(true,'${p}')}"><button type="button" class="btn sec" id="${p}CepBtn" onclick="buscarCep(true,'${p}')">Buscar</button></div>
  <div class="hint" id="${p}CepMsg">Digite o CEP para preencher o endereço automaticamente.</div>
  <label>Rua / Avenida</label><input class="in" id="${p}Log" value="${esc(o.logradouro !== undefined ? o.logradouro : o.endereco)}" placeholder="Logradouro">
  <div class="row"><div style="flex:0 0 34%"><label>Número</label><input class="in" id="${p}Num" value="${esc(o.numero)}" placeholder="Nº"></div><div><label>Complemento</label><input class="in" id="${p}Comp" value="${esc(o.complemento)}" placeholder="${p === 'e' ? 'Sala, galpão, loja…' : 'Apto, bloco, casa…'}"></div></div>
  <label>Bairro</label><input class="in" id="${p}Bairro" value="${esc(o.bairro)}">
  <div class="row"><div><label>Cidade</label><input class="in" id="${p}Cid" value="${esc(cidadeAntiga !== undefined ? cidadeAntiga : o.cidade)}"></div><div style="flex:0 0 26%"><label>UF</label><input class="in" id="${p}Uf" maxlength="2" value="${esc(o.uf)}" oninput="this.value=this.value.toUpperCase().replace(/[^A-Z]/g,'')"></div></div>`;
}
function lerEndereco(p) {
  const cep = val(p + 'Cep').replace(/\D/g, '');
  if (cep && cep.length !== 8) {
    toast('CEP incompleto: use 8 números');
    $(p + 'Cep').focus();
    return null;
  }
  const end = {
    cep: cep ? fmtCep(cep) : '',
    logradouro: val(p + 'Log'),
    numero: val(p + 'Num'),
    complemento: val(p + 'Comp'),
    bairro: val(p + 'Bairro'),
    cidade: val(p + 'Cid'),
    uf: val(p + 'Uf')
  };
  end.endereco =
    [end.logradouro, end.numero].filter(Boolean).join(', ') + (end.complemento ? ' – ' + end.complemento : '');
  return end;
}
function formCliente(id) {
  if (!recGuard('clientes')) return;
  const c = id ? cli(id) : {};
  _cepUlt.f = String(c.cep || '').replace(/\D/g, '');
  const tc = id
    ? c.tipoCad || 'cliente'
    : st.f.cadTipo === 'funcionario' && recOn('funcionarios')
      ? 'funcionario'
      : 'cliente';
  const ac = ehAcademia();
  openSheet(
    id ? 'Editar cadastro' : 'Novo cadastro',
    `
  <div style="${recOn('funcionarios') || tc === 'funcionario' ? '' : 'display:none'}"><label style="margin-top:0">Tipo de cadastro *</label>
  <div class="setsel" id="fTipoSel"><button type="button" class="setopt ${tc === 'cliente' ? 'on' : ''}" data-k="cliente" onclick="fTipoCad('cliente')"><span class="si">${ac ? '🏋️' : '🙋'}</span><span><b>${tCli(1)}</b><small>${ac ? 'Quem frequenta e treina na academia' : 'Quem compra ou contrata os serviços'}</small></span></button>
  <button type="button" class="setopt ${tc === 'funcionario' ? 'on' : ''}" data-k="funcionario" onclick="fTipoCad('funcionario')"><span class="si">👷</span><span><b>Funcionário</b><small>${ac ? 'Equipe da academia (personal trainers, instrutores, recepção…)' : 'Equipe da empresa (técnicos, vendedores…)'}</small></span></button></div>
  </div><input type="hidden" id="fTipoCad" value="${tc}">
  ${
    !id && db.clientes.length
      ? `<div class="card cbusca">
    <label style="margin-top:0">🔎 Consultar cliente cadastrado</label>
    <input class="in" id="fBusca" type="search" autocomplete="off" placeholder="Nome, CPF ou CNPJ" oninput="buscarClienteForm()">
    <div id="fBuscaRes"></div>
    <div class="hint" style="margin:6px 0 0">Toque no cliente encontrado para ver ou editar o cadastro.</div></div>`
      : ''
  }
  ${ac && typeof cliFotoBloco === 'function' ? cliFotoBloco(c) : ''}
  <label>Nome *</label><input class="in" id="fNome" value="${esc(c.nome)}" placeholder="Nome completo" oninput="avisoDuplicado('${id || ''}')">
  <div id="fFuncBox"><div class="row"><div><label>Cargo / função</label><input class="in" id="fCargo" list="fCargos" value="${esc(c.cargo || '')}" placeholder="Ex: Técnico, Vendedor"><datalist id="fCargos">${['Técnico', 'Auxiliar técnico', 'Vendedor', 'Atendente', 'Gerente', 'Personal trainer', 'Instrutor(a)', 'Recepcionista', 'Professor(a)', 'Coordenador(a)'].map(x => `<option value="${x}">`).join('')}</datalist></div>
  <div><label>Data de admissão</label><input class="in" type="date" id="fAdm" value="${c.admissao || ''}"></div></div>
  <label class="check"><input type="checkbox" id="fExec" ${c.executor === false ? '' : 'checked'}> Pode executar atendimentos (aparece como executor na agenda)</label></div>
  <div class="row"><div><label>Telefone / WhatsApp</label><input class="in" id="fTel" type="tel" inputmode="tel" data-mask="tel" value="${esc(fmtTel(c.telefone))}" placeholder="(92) 99999-9999"></div></div>
  <label>E-mail</label><input class="in" id="fEmail" type="email" value="${esc(c.email)}">
  <label>CPF / CNPJ</label><input class="in" id="fDoc" inputmode="numeric" data-mask="doc" value="${esc(fmtDoc(c.documento))}" placeholder="000.000.000-00 ou 00.000.000/0000-00" oninput="checarDocCliente();avisoDuplicado('${id || ''}')"><div class="hint" id="fDocOk"></div><div id="fDup"></div>
  <h2 style="margin-top:16px;font-size:15px">Endereço</h2>
  ${camposEndereco('f', c)}
  <label>Observações</label><textarea class="in" id="fObs" placeholder="Ponto de referência, horário preferido…">${esc(c.obs)}</textarea>
  <div id="fEqBox" style="display:${usaEquip() ? '' : 'none'}"><h2 style="margin-top:16px;font-size:15px">${eqListaTit()} <span style="font-weight:400;color:var(--mut);font-size:13px">(opcional)</span></h2>
  <div id="fEqs"></div>
  ${eqBotoes(k => `eqAdd('${k}')`)}
  <div class="hint">${ehOficina() ? 'Cadastre os veículos do cliente (placa, marca, modelo e ano) e, para retífica, o motor ou cabeçote avulso. Dá para buscar o cliente pela placa.' : 'Cadastre quantos aparelhos o cliente tiver (ex: sala, quartos, escritório).'}</div></div>
  <div class="btns"><button class="btn full" onclick="saveCliente('${id || ''}')">${ic('check')}Salvar</button></div>`
  );
  eqForm = id ? JSON.parse(JSON.stringify(c.equipamentos || [])) : [];
  if (!id) eqForm.push(eqVazio());
  eqRender();
  fTipoCad(tc);
  if (ac && typeof cfFotoUi === 'function') cfFotoUi();
  setTimeout(() => $('fNome')?.focus(), 250);
}
function fTipoCad(t) {
  $('fTipoCad').value = t;
  document.querySelectorAll('#fTipoSel .setopt').forEach(b => b.classList.toggle('on', b.dataset.k === t));
  $('fFuncBox').style.display = t === 'funcionario' ? '' : 'none';
  const eb = $('fEqBox');
  if (eb) eb.style.display = t === 'funcionario' || !usaEquip() ? 'none' : '';
  const sh = document.querySelector('#sheet .sh-h h3');
  if (sh)
    sh.textContent =
      (/^Editar/.test(sh.textContent) ? 'Editar ' : 'Novo ') + (t === 'funcionario' ? 'funcionário' : tCli());
}
/* ---- consulta de clientes já cadastrados (nome, CPF ou CNPJ) ---- */
const soDig = t => String(t || '').replace(/\D/g, '');
function procurarClientes(q) {
  const n = semAcento(q).trim(),
    dg = soDig(q),
    ehDoc = dg.length >= 3 && !/[a-z]/i.test(n);
  if (!n) return [];
  return db.clientes
    .filter(c => (ehDoc ? soDig(c.documento).includes(dg) : semAcento(c.nome).includes(n)))
    .sort((a, b) => {
      const x = semAcento(a.nome).startsWith(n) ? 0 : 1,
        y = semAcento(b.nome).startsWith(n) ? 0 : 1;
      return x - y || a.nome.localeCompare(b.nome);
    });
}
function itemClienteBusca(c, acao) {
  return `<div class="item" onclick="${acao}">${avatar(c.nome, fotoValida(c.foto) ? c.foto : '')}<div class="b"><div class="t">${esc(c.nome)}</div><div class="s">${[c.documento ? esc(fmtDoc(c.documento)) : '', c.telefone ? esc(fmtTel(c.telefone)) : '', c.bairro ? esc(c.bairro) : ''].filter(Boolean).join(' · ') || 'Sem CPF/CNPJ'}</div></div><div class="r"><span class="tag pri" style="white-space:nowrap">✎ Editar</span></div></div>`;
}
function buscarClienteForm() {
  const el = $('fBuscaRes');
  if (!el) return;
  const q = val('fBusca');
  if (!q) {
    el.innerHTML = '';
    return;
  }
  const l = procurarClientes(q);
  el.innerHTML = l.length
    ? `<div class="hint" style="margin:6px 2px 4px">${l.length} cliente${l.length > 1 ? 's' : ''} encontrado${l.length > 1 ? 's' : ''}</div>` +
      l
        .slice(0, 8)
        .map(c => itemClienteBusca(c, `editarDaBusca('${c.id}')`))
        .join('') +
      (l.length > 8
        ? `<div class="hint" style="margin:4px 2px">Mostrando 8 de ${l.length}. Digite mais para refinar.</div>`
        : '')
    : `<div class="hint" style="margin:6px 2px 0">Nenhum ${tCli()} encontrado. Preencha abaixo para cadastrar.</div>`;
}
function editarDaBusca(id) {
  const c = cli(id);
  if (!c) return;
  formCliente(id);
  toast('Editando: ' + c.nome);
}
function avisoDuplicado(id) {
  const el = $('fDup');
  if (!el) return;
  const d = soDig(val('fDoc')),
    n = semAcento(val('fNome')).trim();
  const outros = db.clientes.filter(c => c.id !== id);
  const porDoc = d.length === 11 || d.length === 14 ? outros.find(c => soDig(c.documento) === d) : null;
  const porNome = !porDoc && n.length >= 3 ? outros.find(c => semAcento(c.nome).trim() === n) : null;
  const x = porDoc || porNome;
  el.innerHTML = x
    ? `<div class="card dupbox"><b>⚠️ ${porDoc ? (d.length === 11 ? 'CPF' : 'CNPJ') + ' já cadastrado' : 'Já existe um cliente com este nome'}</b>${itemClienteBusca(x, `editarDaBusca('${x.id}')`)}</div>`
    : '';
}
/* ---- lista de equipamentos dentro do cadastro do cliente ---- */
let eqForm = [];
const eqVazio = cat =>
  ehOficina()
    ? cat && cat !== 'veiculo'
      ? { id: uid(), cat, tipo: '', marca: '', motor: '', nMotor: '', cil: '', valv: '', combustivel: '', aplic: '' }
      : { id: uid(), tipo: '', placa: '', marca: '', modelo: '', ano: '', cor: '', km: '', combustivel: '', motor: '' }
    : { id: uid(), tipo: '', marca: '', btus: '', modelo: '', local: '' };
/* campos do motor/cabeçote avulso: [campo, rótulo, exemplo] */
const EQ_PECA = {
  motor: [
    ['marca', 'Marca', 'VW, GM, MWM…'],
    ['motor', 'Motor', 'AP 1.8 8V, MWM 4.10'],
    ['nMotor', 'Nº do motor', ''],
    ['cil', 'Cilindros', '4'],
    ['aplic', 'Aplicação (veículo)', 'Gol 1995, trator MF 275']
  ],
  cabecote: [
    ['marca', 'Marca', 'VW, GM, Fiat…'],
    ['motor', 'Motor', 'AP 1.8 8V, Fire 1.0'],
    ['nMotor', 'Nº de série / fundição', ''],
    ['valv', 'Válvulas', '8V, 16V'],
    ['aplic', 'Aplicação (veículo)', 'Gol 1995']
  ]
};
const eqListaTit = () => (ehOficina() ? 'Veículos, motores e cabeçotes' : tEq(1, 1));
/* botões "Adicionar veículo / motor / cabeçote" (fn recebe a categoria) */
const eqBotoes = fn =>
  ehOficina()
    ? `<div class="row">${Object.entries(EQ_CAT)
        .map(([k, n]) => `<button type="button" class="btn sec w" onclick="${fn(k)}">${ic('plus')}${n}</button>`)
        .join('')}</div>`
    : `<button type="button" class="btn sec w" onclick="${fn('')}">${ic('plus')}Adicionar ${tEq()}</button>`;
const eqPreenchido = e =>
  !!(
    e.proxManut ||
    e.tipo ||
    e.marca ||
    e.btus ||
    e.modelo ||
    e.local ||
    e.placa ||
    e.ano ||
    e.motor ||
    e.nMotor ||
    e.aplic
  );
const eqTitulo = e =>
  eqCat(e) !== 'veiculo'
    ? [EQ_CAT[eqCat(e)], e.motor].filter(Boolean).join(' ')
    : ehOficina()
      ? [e.marca, e.modelo, e.ano].filter(Boolean).join(' ') || e.tipo || 'Veículo'
      : [e.tipo || 'Equipamento', e.btus ? e.btus + ' BTUs' : ''].filter(Boolean).join(' · ');
const eqDetalhe = e =>
  (eqCat(e) !== 'veiculo'
    ? [
        e.marca,
        e.nMotor ? 'Nº ' + e.nMotor : '',
        e.cil ? e.cil + ' cilindros' : '',
        e.valv,
        e.combustivel,
        e.aplic ? 'Aplicação: ' + e.aplic : ''
      ]
    : ehOficina()
      ? [
          e.placa ? 'Placa ' + e.placa : '',
          e.tipo,
          e.motor ? 'Motor ' + e.motor : '',
          e.cor,
          e.combustivel,
          e.km ? Number(e.km).toLocaleString('pt-BR') + ' km' : ''
        ]
      : [e.marca, e.modelo, e.local]
  )
    .filter(Boolean)
    .join(' · ') || '—';
function eqRender() {
  const el = $('fEqs');
  if (!el) return;
  const of = ehOficina();
  el.innerHTML =
    eqForm
      .map(
        (e, i) => `<div class="eqcard">
    <div class="eqhead"><b>${of ? EQ_CAT[eqCat(e)] : tEq(1)} ${i + 1}</b><button type="button" class="del" aria-label="Remover ${tEq()}" onclick="eqDel(${i})">${ic('trash')}</button></div>
    ${
      of && eqCat(e) !== 'veiculo'
        ? eqPecaCampos(eqCat(e), e, i)
        : of
          ? `<div class="row"><select class="in" onchange="eqForm[${i}].tipo=this.value"><option value="">Tipo…</option>${tiposEq(
              e.tipo
            )
              .map(t => `<option ${t === e.tipo ? 'selected' : ''}>${t}</option>`)
              .join('')}</select>
      <input class="in" placeholder="Placa" autocapitalize="characters" value="${esc(e.placa || '')}" oninput="this.value=fmtPlaca(this.value);eqForm[${i}].placa=this.value"></div>
    <div class="row" style="margin-top:6px"><input class="in" placeholder="Marca (Fiat, VW…)" value="${esc(e.marca)}" oninput="eqForm[${i}].marca=this.value"><input class="in" placeholder="Modelo (Uno, Gol…)" value="${esc(e.modelo)}" oninput="eqForm[${i}].modelo=this.value"></div>
    <div class="row" style="margin-top:6px"><input class="in" inputmode="numeric" placeholder="Ano" value="${esc(e.ano || '')}" oninput="this.value=this.value.replace(/[^0-9\/]/g,'').slice(0,9);eqForm[${i}].ano=this.value"><input class="in" placeholder="Cor" value="${esc(e.cor || '')}" oninput="eqForm[${i}].cor=this.value"></div>
    <input class="in" style="margin-top:6px" placeholder="Motor (ex: 1.0 8V, AP 1.8, MWM 4.10)" value="${esc(e.motor || '')}" oninput="eqForm[${i}].motor=this.value">`
          : `<div class="row"><select class="in" onchange="eqForm[${i}].tipo=this.value"><option value="">Tipo…</option>${tiposEq(
              e.tipo
            )
              .map(t => `<option ${t === e.tipo ? 'selected' : ''}>${t}</option>`)
              .join('')}</select>
      <input class="in" inputmode="numeric" placeholder="BTUs" value="${esc(e.btus)}" oninput="eqForm[${i}].btus=this.value.replace(/[^0-9.]/g,'');this.value=eqForm[${i}].btus"></div>
    <div class="row" style="margin-top:6px"><input class="in" placeholder="Marca" value="${esc(e.marca)}" oninput="eqForm[${i}].marca=this.value"><input class="in" placeholder="Modelo" value="${esc(e.modelo)}" oninput="eqForm[${i}].modelo=this.value"></div>
    <input class="in" style="margin-top:6px" placeholder="Local (ex: Sala, Quarto 1)" value="${esc(e.local)}" oninput="eqForm[${i}].local=this.value">`
    }
    <div class="row" style="margin-top:6px"><div><label>Próxima manutenção</label><input class="in" type="date" value="${esc(e.proxManut || '')}" onchange="eqForm[${i}].proxManut=this.value;eqForm[${i}].proxManutEm=today()"></div></div>
  </div>`
      )
      .join('') || '<div class="hint" style="margin:0 2px 8px">Nenhum ' + tEq() + ' cadastrado.</div>';
}
/* campos do motor/cabeçote: i = índice no eqForm (cadastro do cliente) ou null (formEquip, ids eP_campo) */
function eqPecaCampos(cat, e, i) {
  const l = EQ_PECA[cat],
    set = k => (i === null ? '' : `eqForm[${i}].${k}=this.value`),
    inp = ([k, r, ph]) =>
      `<div><label>${r}</label><input class="in" id="eP_${k}${i === null ? '' : '_' + i}" value="${esc(e[k] || '')}" placeholder="${ph}" oninput="${k === 'nMotor' ? 'this.value=this.value.toUpperCase();' : ''}${set(k)}"></div>`;
  return `<div class="row">${inp(l[0])}${inp(l[1])}</div>
  <div class="row">${inp(l[2])}${inp(l[3])}</div>
  <div class="row">${inp(l[4])}<div><label>Combustível</label><select class="in" id="eP_combustivel${i === null ? '' : '_' + i}" onchange="${set('combustivel')}"><option value="">—</option>${COMBUST.map(t => `<option ${t === e.combustivel ? 'selected' : ''}>${t}</option>`).join('')}</select></div></div>`;
}
function eqAdd(cat) {
  eqForm.push(eqVazio(cat));
  eqRender();
  const cs = document.querySelectorAll('#fEqs .eqcard');
  const u = cs[cs.length - 1];
  if (u) {
    u.scrollIntoView({ block: 'center', behavior: 'smooth' });
    u.querySelector('select,input').focus();
  }
}
function eqDel(i) {
  const e = eqForm[i];
  if (!e) return;
  const usos =
    db.servicos.filter(s => orcEquipIds(s).includes(e.id)).length +
    db.agendamentos.filter(a => a.equipId === e.id).length +
    db.orcamentos.filter(o => orcEquipIds(o).includes(e.id)).length;
  const tirar = () => {
    eqForm.splice(i, 1);
    eqRender();
  };
  if (!eqPreenchido(e)) return tirar();
  askConfirm(
    usos
      ? `Remover este ${tEq()}? Ele aparece em ${usos} registro(s) (serviços, agenda ou orçamentos), que continuarão salvos sem o ${tEq()}.`
      : `Remover este ${tEq()}?`,
    tirar,
    'Remover'
  );
}
function saveCliente(id) {
  if (!formEmpOk()) return;
  const nome = val('fNome');
  if (!nome) {
    toast('Informe o nome');
    return;
  }
  if (!telValido(val('fTel'))) {
    toast('Telefone incompleto: use DDD + número');
    $('fTel').focus();
    return;
  }
  {
    const dv = docClienteValido(val('fDoc'));
    if (!dv.ok) {
      toast(dv.msg);
      $('fDoc').focus();
      return;
    }
  }
  const end = lerEndereco('f');
  if (!end) return;
  {
    const dg = soDig(val('fDoc'));
    const dup = dg && db.clientes.find(c => c.id !== id && soDig(c.documento) === dg);
    if (dup) {
      toast(`Este CPF/CNPJ já pertence a ${dup.nome}. Edite o cadastro existente.`);
      avisoDuplicado(id);
      $('fDup').scrollIntoView({ block: 'center' });
      return;
    }
  }
  const d = Object.assign(
    { nome, telefone: fmtTel(val('fTel')), email: val('fEmail'), documento: fmtDoc(val('fDoc')), obs: val('fObs') },
    end
  );
  d.tipoCad = val('fTipoCad') || 'cliente';
  if ($('cfFotoBox')) d.foto = cfFoto || '';
  const ant = id ? { foto: cli(id).foto || '', nome: cli(id).nome } : null;
  if (d.tipoCad === 'funcionario') {
    d.cargo = val('fCargo');
    d.admissao = val('fAdm');
    d.executor = $('fExec').checked;
  } else {
    d.cargo = '';
    d.admissao = '';
    delete d.executor;
  }
  d.equipamentos =
    d.tipoCad === 'funcionario'
      ? []
      : eqForm.filter(eqPreenchido).map(e =>
          Object.assign(
            {},
            e,
            {
              tipo: e.tipo.trim ? e.tipo.trim() : e.tipo,
              marca: (e.marca || '').trim(),
              modelo: (e.modelo || '').trim(),
              local: (e.local || '').trim(),
              btus: String(e.btus || '').trim()
            },
            e.placa !== undefined
              ? { placa: fmtPlaca(e.placa), ano: String(e.ano || '').trim(), cor: (e.cor || '').trim() }
              : {}
          )
        );
  if (id) {
    Object.assign(cli(id), d);
  } else {
    const c = Object.assign({ id: uid(), criado: Date.now(), empresaId: empAtual }, d);
    db.clientes.push(c);
    id = c.id;
  }
  if (ant && typeof sincFotoAluno === 'function' && (ant.foto !== (cli(id).foto || '') || ant.nome !== cli(id).nome))
    sincFotoAluno(cli(id));
  if (ant && ant.nome !== cli(id).nome && d.tipoCad === 'funcionario' && typeof execRenomear === 'function')
    execRenomear(id, ant.nome, cli(id).nome);
  save();
  render();
  verCliente(id);
  toast(d.tipoCad === 'funcionario' ? 'Funcionário salvo' : tCli(1) + ' salvo');
}
function verCliente(id) {
  if (setorEmp(emp()) === 'vendas') return verClienteVendas(id);
  const c = cli(id);
  if (!c) return closeSheet();
  const servs = servsFeitos()
    .filter(s => s.clienteId === id)
    .sort((a, b) => b.data.localeCompare(a.data));
  const orcs = db.orcamentos.filter(o => o.clienteId === id).sort((a, b) => b.data.localeCompare(a.data));
  const ags = db.agendamentos
    .filter(a => a.clienteId === id && a.status === 'agendado')
    .sort((a, b) => a.data.localeCompare(b.data));
  const mm = manutencoes().filter(m => m.cliente.id === id);
  const total = servs.reduce((a, s) => a + (Number(s.valor) || 0), 0);
  openSheet(
    esc(c.nome),
    `
  ${fotoValida(c.foto) ? `<div class="cfoto-g" style="background-image:url('${c.foto}')" onclick="verFotoCli('${c.id}')" role="img" aria-label="Foto de ${esc(c.nome)}"></div>` : ''}
  <div class="card">
   <div class="kv"><span>Tipo</span><span>${ehFunc(c) ? tagFunc(c) : `<span class="tag pri" style="font-size:10.5px">${ehAcademia() ? '🏋️' : '🙋'} ${tCli(1)}</span>`}</span></div>
   ${ehFunc(c) && c.admissao ? `<div class="kv"><span>Admissão</span><span>${fdate(c.admissao)}</span></div>` : ''}
   ${c.telefone ? `<div class="kv"><span>Telefone</span><span>${esc(fmtTel(c.telefone))}</span></div>` : ''}
   ${c.email ? `<div class="kv"><span>E-mail</span><span>${esc(c.email)}</span></div>` : ''}
   ${enderecoCompleto(c) ? `<div class="kv"><span>Endereço</span><span>${esc(enderecoCompleto(c))}</span></div>` : ''}
   ${c.documento ? `<div class="kv"><span>CPF/CNPJ</span><span>${esc(fmtDoc(c.documento))}</span></div>` : ''}
   ${c.obs ? `<div class="kv"><span>Obs.</span><span>${esc(c.obs)}</span></div>` : ''}
   ${ehAcademia() ? '' : `<div class="kv"><span>Serviços</span><span>${pode('financeiro') ? `<b>${money(total)}</b> (${servs.length})` : servs.length}</span></div>`}
  </div>
  ${c.telefone ? `<div class="btns" style="margin-top:0;margin-bottom:10px"><a class="btn sec" href="tel:${esc(c.telefone.replace(/[^\d+]/g, ''))}">${ic('phone')}Ligar</a><a class="btn sec" target="_blank" rel="noopener" href="${waLink(c.telefone, 'Olá ' + c.nome.split(' ')[0] + '! ')}">${ic('wa')}WhatsApp</a></div>` : ''}
  ${ehAcademia() ? `<div class="btns" style="margin-top:0">${recOn('agenda') ? `<button class="btn" onclick="formAgenda(null,{clienteId:'${id}'})">${ic('cal')}Agendar</button>` : ''}${!ehFunc(c) && recOn('treinos') && podeTreinos() ? `<button class="btn" onclick="formTreino(null,'${id}')">${ic('gym')}Treino</button>` : ''}${!ehFunc(c) && recOn('mensal') && podeMens() ? `<button class="btn full" onclick="formMensal(null,'${id}')">${ic('money')}Lançar mensalidade</button>` : ''}</div>` : `  <div class="btns" style="margin-top:0"><button class="btn" onclick="formAgenda(null,{clienteId:'${id}'})">${ic('cal')}Agendar</button><button class="btn" onclick="formOrc(null,{clienteId:'${id}'})">${ic('doc')}Orçamento</button><button class="btn full" onclick="formServico(null,{clienteId:'${id}'})">${ic('tool')}Novo serviço</button></div>`}
  ${!ehAcademia() && c.telefone && mvVencidas(id).length ? `<button class="btn w" style="background:var(--bad)" onclick="avisarManutVencida('${id}')">${ic('wa')}Avisar manutenção vencida</button>` : ''}
  ${mm.length && !ehAcademia() ? `<h2>Próxima manutenção</h2>` + mm.map(m => `<div class="eq" onclick="verManut('${m.serv.id}')" style="cursor:pointer"><div class="b"><b>${fdate(m.proxima)}</b><div class="hint" style="margin:0">${m.equip ? esc(equipName(m.equip)) : 'Geral'}</div></div>${manutTag(m)}</div>`).join('') : ''}
  ${ags.length ? `<h2>Agendamentos</h2>` + ags.map(itemAgenda).join('') : ''}
  ${typeof acessoAlunoCard === 'function' ? acessoAlunoCard(c) : ''}
  ${
    ehAcademia() && recOn('treinos') && !ehFunc(c)
      ? (() => {
          const l = treinos()
            .filter(t => t.clienteId === c.id)
            .sort((a, b) => (b.inicio || '').localeCompare(a.inicio || ''));
          return `<h2>Treinos</h2>${l.slice(0, 3).map(itemTreino).join('')}${l.length > 3 ? `<button class="mutlink" style="margin:4px" onclick="closeSheet();st.q.treinos='${esc(c.nome).replace(/'/g, '')}';st.f.treinos='todos';go('treinos')">Ver todos (${l.length}) →</button>` : ''}${podeTreinos() ? `<button class="btn sec w" onclick="formTreino(null,'${c.id}')">${ic('plus')}Montar treino</button>` : ''}`;
        })()
      : ''
  }
  ${
    ehAcademia() && recOn('mensal') && !ehFunc(c)
      ? (() => {
          const l = mensais().filter(m => m.clienteId === c.id),
            ab = l.filter(m => ['aberta', 'atrasada'].includes(mnSit(m))),
            at = l.filter(m => mnSit(m) === 'atrasada').length;
          return `<h2>Mensalidades</h2>${l.length ? `<div class="eq" style="cursor:pointer" onclick="verAlunoMens('${c.id}')"><div class="b"><b>${l.length} mensalidade${l.length === 1 ? '' : 's'} · ${ab.length} em aberto</b><div class="hint" style="margin:0">${at ? `<span style="color:var(--bad)">${at} atrasada${at === 1 ? '' : 's'}</span>` : 'Nenhuma atrasada'}</div></div><span>›</span></div>` : ''}${podeMens() ? `<button class="btn sec w" onclick="formMensal(null,'${c.id}')">${ic('plus')}Lançar mensalidade</button>` : ''}`;
        })()
      : ''
  }
  ${
    usaEquip()
      ? `<h2>${eqListaTit()}</h2>
  ${(c.equipamentos || []).map(e => `<div class="eq"><div class="b"><b>${esc(eqTitulo(e))}</b><div class="hint" style="margin:0">${esc(eqDetalhe(e))}</div></div><button class="del" style="color:var(--pri)" onclick="formEquip('${id}','${e.id}')">${ic('edit')}</button></div>`).join('') || '<div class="hint" style="margin-bottom:8px">Nenhum ' + tEq() + ' cadastrado.</div>'}
  ${eqBotoes(k => `formEquip('${id}','','${k}')`)}`
      : ''
  }
  ${ehAcademia() ? '' : `<h2>Histórico de serviços</h2>` + histLink()}
  ${
    ehAcademia()
      ? ''
      : servs.length
        ? servs
            .map(s => {
              const e = orcEquips(s)[0];
              return `<div class="eq" style="cursor:pointer" onclick="verServico('${s.id}')"><div class="b"><b>${fdate(s.data)} · ${esc(s.tipo)}</b><div class="hint" style="margin:0">${e ? esc(eqNomes(s)) : ''}${s.descricao ? (e ? ' · ' : '') + esc(s.descricao.slice(0, 60)) : ''}</div></div><b>${money(s.valor)}</b></div>`;
            })
            .join('')
        : '<div class="hint">Nenhum serviço ainda.</div>'
  }
  ${
    orcs.length && !ehAcademia()
      ? `<h2>Orçamentos</h2>` +
        orcs
          .map(o => {
            const [sl, sc] = ORC_ST[o.status];
            return `<div class="eq" style="cursor:pointer" onclick="verOrc('${o.id}')"><div class="b"><b>#${o.numero} · ${fdate(o.data)}</b><div><span class="tag ${sc}">${sl}</span></div></div><b>${money(orcTotal(o))}</b></div>`;
          })
          .join('')
      : ''
  }
  <div class="btns"><button class="btn sec" onclick="formCliente('${id}')">${ic('edit')}Editar</button><button class="btn ghost" onclick="delCliente('${id}')">${ic('trash')}Excluir</button></div>`
  );
}
function delCliente(id) {
  askConfirm(
    'Excluir este cliente e todo o histórico dele (serviços, orçamentos e agendamentos)?',
    async () => {
      await carregarHistorico();
      if (typeof desativarAcessoAluno === 'function') desativarAcessoAluno(cli(id));
      db.clientes = db.clientes.filter(c => c.id !== id);
      ['servicos', 'orcamentos', 'agendamentos'].forEach(k => (db[k] = db[k].filter(x => x.clienteId !== id)));
      save();
      closeSheet();
      render();
      toast('Cliente excluído');
    },
    'Excluir'
  );
}
function formEquip(cid, eid, cat) {
  const c = cli(cid);
  const e = eid ? equip(c, eid) : {};
  const of = ehOficina(),
    k = eid ? eqCat(e) : cat || 'veiculo';
  openSheet(
    (eid ? 'Editar ' : 'Novo ') + (of ? EQ_CAT[k].toLowerCase() : tEq()),
    `
  <div class="hint" style="margin-top:0">Cliente: <b>${esc(c.nome)}</b></div>
  ${
    of && k !== 'veiculo'
      ? eqPecaCampos(k, e, null)
      : of
        ? `<div class="row"><div><label>Tipo</label><select class="in" id="eTipo"><option value="">Selecione…</option>${tiposEq(
            e.tipo
          )
            .map(t => `<option ${t === e.tipo ? 'selected' : ''}>${t}</option>`)
            .join(
              ''
            )}</select></div><div><label>Placa</label><input class="in" id="ePlaca" autocapitalize="characters" value="${esc(e.placa || '')}" placeholder="ABC-1D23" oninput="this.value=fmtPlaca(this.value)"></div></div>
  <div class="row"><div><label>Marca</label><input class="in" id="eMarca" value="${esc(e.marca)}" placeholder="Fiat, VW, Chevrolet…"></div><div><label>Modelo</label><input class="in" id="eModelo" value="${esc(e.modelo)}" placeholder="Uno, Gol, Onix…"></div></div>
  <div class="row"><div><label>Ano</label><input class="in" id="eAno" inputmode="numeric" value="${esc(e.ano || '')}" placeholder="2018/2019" oninput="this.value=this.value.replace(/[^0-9\/]/g,'').slice(0,9)"></div><div><label>Cor</label><input class="in" id="eCor" value="${esc(e.cor || '')}" placeholder="Prata"></div></div>
  <div class="row"><div><label>Km atual</label><input class="in" id="eKm" inputmode="numeric" value="${esc(e.km || '')}" placeholder="85000" oninput="this.value=this.value.replace(/[^0-9]/g,'')"></div><div><label>Combustível</label><select class="in" id="eComb"><option value="">—</option>${COMBUST.map(t => `<option ${t === e.combustivel ? 'selected' : ''}>${t}</option>`).join('')}</select></div></div>
  <div class="row"><div><label>Motor</label><input class="in" id="eMotor" value="${esc(e.motor || '')}" placeholder="1.0 8V, AP 1.8, MWM 4.10"></div><div><label>Nº do motor</label><input class="in" id="eNMot" value="${esc(e.nMotor || '')}" oninput="this.value=this.value.toUpperCase()"></div></div>
  <label>Chassi <span style="font-weight:400">(opcional)</span></label><input class="in" id="eChassi" value="${esc(e.chassi || '')}" maxlength="17" oninput="this.value=this.value.toUpperCase()">`
        : `<label>Tipo</label><select class="in" id="eTipo"><option value="">Selecione…</option>${tiposEq(e.tipo)
            .map(t => `<option ${t === e.tipo ? 'selected' : ''}>${t}</option>`)
            .join('')}</select>
  <div class="row"><div><label>Marca</label><input class="in" id="eMarca" value="${esc(e.marca)}" placeholder="LG, Samsung…"></div><div><label>Capacidade (BTUs)</label><input class="in" id="eBtus" inputmode="numeric" value="${esc(e.btus)}" placeholder="12000"></div></div>
  <div class="row"><div><label>Modelo</label><input class="in" id="eModelo" value="${esc(e.modelo)}"></div><div><label>Gás</label><input class="in" id="eGas" value="${esc(e.gas)}" placeholder="R-410A"></div></div>
  <div class="row"><div><label>Local instalado</label><input class="in" id="eLocal" value="${esc(e.local)}" placeholder="Sala, Quarto 1…"></div><div><label>Data instalação</label><input class="in" type="date" id="eInst" value="${esc(e.instalacao)}"></div></div>`
  }
  <label>Próxima manutenção</label><input class="in" type="date" id="eProx" value="${esc(e.proxManut || '')}">
  <div class="hint">Opcional. Ao concluir um serviço com nova data de próxima manutenção, ela passa a valer.</div>
  <div class="btns"><button class="btn full" onclick="saveEquip('${cid}','${eid || ''}','${of ? k : ''}')">${ic('check')}Salvar</button>${eid ? `<button class="btn ghost full" onclick="delEquip('${cid}','${eid}')">${ic('trash')}Remover ${tEq()}</button>` : ''}<button class="btn sec full" onclick="verCliente('${cid}')">Voltar</button></div>`
  );
}
function saveEquip(cid, eid, cat) {
  if (!formEmpOk()) return;
  const c = cli(cid);
  c.equipamentos = c.equipamentos || [];
  const d = EQ_PECA[cat]
    ? Object.fromEntries(
        [
          ['cat', cat],
          ['combustivel', val('eP_combustivel')]
        ].concat(EQ_PECA[cat].map(([f]) => [f, val('eP_' + f)]))
      )
    : ehOficina()
      ? {
          tipo: val('eTipo'),
          placa: fmtPlaca(val('ePlaca')),
          marca: val('eMarca'),
          modelo: val('eModelo'),
          ano: val('eAno'),
          cor: val('eCor'),
          km: val('eKm'),
          combustivel: val('eComb'),
          chassi: val('eChassi'),
          motor: val('eMotor'),
          nMotor: val('eNMot')
        }
      : {
          tipo: val('eTipo'),
          marca: val('eMarca'),
          btus: val('eBtus'),
          modelo: val('eModelo'),
          gas: val('eGas'),
          local: val('eLocal'),
          instalacao: val('eInst')
        };
  {
    const ant = eid ? equip(c, eid) : null,
      px = val('eProx');
    d.proxManut = px;
    if (!ant || (ant.proxManut || '') !== px) d.proxManutEm = today();
  }
  if (eid) Object.assign(equip(c, eid), d);
  else c.equipamentos.push(Object.assign({ id: uid() }, d));
  save();
  render();
  verCliente(cid);
  toast(tEq(1) + ' salvo');
}
function delEquip(cid, eid) {
  askConfirm(
    'Remover este ' + tEq() + '?',
    () => {
      const c = cli(cid);
      c.equipamentos = c.equipamentos.filter(e => e.id !== eid);
      save();
      render();
      verCliente(cid);
    },
    'Remover'
  );
}

/* ---- aviso de manutenção vencida (WhatsApp) ---- */
function mvTempo(d) {
  d = Math.abs(d);
  if (d < 1) return 'hoje';
  if (d < 45) return 'há ' + d + ' dia' + (d === 1 ? '' : 's');
  const m = Math.round(d / 30);
  if (m < 12) return 'há ' + m + ' meses';
  const a = Math.floor(m / 12),
    r = m % 12;
  return 'há ' + a + ' ano' + (a > 1 ? 's' : '') + (r ? ' e ' + r + ' mes' + (r > 1 ? 'es' : '') : '');
}
function mvVenc(m) {
  return !!m && !!m.proxima && m.proxima < today() && !m.agendado;
}
function mvVencidas(cid, lista) {
  return (lista || manutencoes()).filter(m => m.cliente.id === cid && mvVenc(m));
}
function msgManutVencida(c, lista) {
  const e = emp() || {},
    nome = (c.nome || '').trim().split(' ')[0],
    of = ehOficina(),
    seg = e.segmento || '';
  const item = m =>
    m.equip
      ? equipName(m.equip)
      : of
        ? 'seu veículo'
        : seg === 'refrigeracao'
          ? 'seu ar-condicionado'
          : 'seu equipamento';
  let corpo;
  if (lista.length === 1 && lista[0].dias >= 0) {
    const m = lista[0];
    corpo = `Passando para lembrar que a manutenção ${m.equip ? 'do *' + item(m) + '*' : 'do ' + item(m)} está prevista para *${fdate(m.proxima)}* (${m.dias === 0 ? 'hoje' : 'em ' + m.dias + ' dia' + (m.dias === 1 ? '' : 's')}).${m.serv.data ? ' A última foi feita em ' + fdate(m.serv.data) + '.' : ''}`;
  } else if (lista.length === 1) {
    const m = lista[0];
    corpo = `Passando para avisar que a manutenção ${m.equip ? 'do *' + item(m) + '*' : 'do ' + item(m)} venceu em *${fdate(m.proxima)}* (${mvTempo(m.dias)}).${m.serv.data ? ' A última foi feita em ' + fdate(m.serv.data) + '.' : ''}`;
  } else
    corpo = `Passando para avisar que algumas manutenções já venceram:\n${lista.map(m => `• *${item(m)}* — venceu em ${fdate(m.proxima)} (${mvTempo(m.dias)})`).join('\n')}`;
  const ben = of
    ? [
        'mais segurança para você e sua família',
        'evitar quebras e imprevistos na estrada',
        'economia de combustível e peças'
      ]
    : seg === 'refrigeracao'
      ? ['ar gelando bem e ambiente mais saudável', 'economia na conta de energia', 'evitar quebras e consertos caros']
      : ['tudo funcionando bem por mais tempo', 'evitar quebras e gastos maiores', 'mais tranquilidade no dia a dia'];
  return `Olá, ${nome}! Tudo bem? 😊\nAqui é ${e.nome ? 'da *' + e.nome + '*' : 'da sua assistência técnica'}.\n\n${corpo}\n\nQue tal fazer uma *manutenção preventiva*? Ela garante:\n${ben.map(b => '✅ ' + b).join('\n')}\n\nPosso reservar um horário para você? É só responder com o melhor dia e período (manhã ou tarde). 📅`;
}
function avisarManutVencida(cid) {
  const c = cli(cid);
  if (!c) return;
  const l = mvVencidas(cid);
  if (!c.telefone) return toast('Cadastre o telefone do ' + tCli() + ' para enviar a mensagem.');
  if (!l.length) return toast('Nenhuma manutenção vencida para este ' + tCli() + '.');
  const msg = msgManutVencida(c, l);
  openSheet(
    'Avisar manutenção vencida',
    `
  <div class="card" style="border-left:4px solid var(--bad)"><b>${esc(c.nome)}</b><div class="hint" style="margin:2px 0 0">${l.length === 1 ? '1 manutenção vencida' : l.length + ' manutenções vencidas'} · ${esc(fmtTel(c.telefone))}</div></div>
  <label>Mensagem (pode editar antes de enviar)</label>
  <textarea id="mvMsg" rows="14" oninput="$('mvEnv').href=waLink('${esc(c.telefone)}',this.value)">${esc(msg)}</textarea>
  <a id="mvEnv" class="btn w" target="_blank" rel="noopener" href="${waLink(c.telefone, msg)}">${ic('wa')}Enviar no WhatsApp</a>
  <div class="btns"><button class="btn sec" onclick="formAgenda(null,{clienteId:'${c.id}',equipId:'${l[0].serv.equipId || ''}',data:'${today()}',tipo:'${servPadrao()}'})">${ic('cal')}Agendar</button><button class="btn sec" onclick="verCliente('${c.id}')">Voltar</button></div>`
  );
}
