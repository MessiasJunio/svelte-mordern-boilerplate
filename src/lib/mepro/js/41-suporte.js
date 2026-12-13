/* ================= AJUDA E SUPORTE (chamados) + CENTRAL DE SUPORTE (helpdesk do master) =================
   Coleção raiz `chamados/{id}` (id = numero AAMMDD-XXXX) e anexos em `chamados/{id}/anexos/{aid}` (dataURL).
   Usuário vê só os próprios (where uid==); master ouve abertos/em atendimento + criados nos últimos 180 dias. */
const SUP_TIPOS = { erro: ['🐞', 'Reportar erro'], ajuda: ['💬', 'Pedir ajuda'], sugestao: ['💡', 'Sugestão'] };
const SUP_ST = { aberto: ['Aberto', 'bad'], atendimento: ['Em atendimento', 'warn'], finalizado: ['Finalizado', 'ok'] };
const SUP_MAX_ANEXOS = 5;
const sup = {
  key: '',
  subs: [],
  parts: {},
  lista: [],
  f: 'aberto',
  q: '',
  anexos: [],
  anxBox: '',
  aberto: null,
  abertoSt: '',
  anxCache: {},
  lendo: {}
};
const supP = n => String(n).padStart(2, '0');
function supFmt(ms) {
  if (!ms) return '';
  const d = new Date(ms);
  return `${supP(d.getDate())}/${supP(d.getMonth() + 1)}/${d.getFullYear()} ${supP(d.getHours())}:${supP(d.getMinutes())}`;
}
function supHa(ms) {
  const m = Math.round((Date.now() - (ms || 0)) / 60000);
  if (m < 1) return 'agora';
  if (m < 60) return 'há ' + m + ' min';
  const h = Math.round(m / 60);
  if (h < 24) return 'há ' + h + ' h';
  const d = Math.round(h / 24);
  return 'há ' + d + (d === 1 ? ' dia' : ' dias');
}
function supDur(ms) {
  const h = ms / 36e5;
  return h < 1
    ? Math.max(1, Math.round(ms / 6e4)) + ' min'
    : h < 48
      ? Math.round(h) + ' h'
      : Math.round(h / 24) + ' dias';
}
const supTxt = t => esc(t || '').replace(/\n/g, '<br>');
const supImgOk = d => typeof d === 'string' && /^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(d);
function supUid() {
  return typeof AUTH !== 'undefined' && AUTH && AUTH.currentUser ? AUTH.currentUser.uid : '';
}
const supGet = id => sup.lista.find(c => c.id === id);
/* ---------- escuta em tempo real ---------- */
function supParar() {
  sup.subs.forEach(f => {
    try {
      f();
    } catch (e) {}
  });
  sup.subs = [];
  sup.parts = {};
  sup.lista = [];
  sup.key = '';
  sup.anxCache = {};
  supBadge();
}
function supIniciar() {
  const u = supUid(),
    M = isMaster(),
    k = u && st.user && FBM && FS ? u + (M ? ':m' : '') : '';
  if (k === sup.key) {
    supBadge();
    return;
  }
  supParar();
  if (!k) return;
  sup.key = k;
  const C = cref('chamados'),
    ouvir = (nome, q) =>
      sup.subs.push(
        FBM.onSnapshot(
          q,
          s => {
            sup.parts[nome] = s.docs.map(d => Object.assign({}, d.data(), { id: d.id }));
            supMontar();
          },
          e => console.warn('suporte', e)
        )
      );
  if (M) {
    ouvir('ab', FBM.query(C, FBM.where('status', 'in', ['aberto', 'atendimento'])));
    ouvir('rec', FBM.query(C, FBM.where('criado', '>=', Date.now() - 180 * 864e5)));
  } else ouvir('meus', FBM.query(C, FBM.where('uid', '==', u)));
  supBadge();
}
function supMontar() {
  const m = {};
  Object.values(sup.parts).forEach(a => a.forEach(c => (m[c.id] = c)));
  sup.lista = Object.values(m).sort((a, b) => (b.atualizado || b.criado || 0) - (a.atualizado || a.criado || 0));
  supBadge();
  if (!$('sheet').classList.contains('open')) return;
  if ($('supLista')) supListaRender();
  if ($('hdLista')) hdRender();
  if (sup.aberto && $('supThread')) {
    const c = supGet(sup.aberto);
    supThreadRender();
    if (c && c.status !== sup.abertoSt) supRespRender();
  }
}
function supNaoLidos() {
  return isMaster()
    ? sup.lista.filter(c => c.status === 'aberto' || (c.status !== 'finalizado' && c.lidoSuporte === false)).length
    : sup.lista.filter(c => c.lidoUsuario === false).length;
}
function supBadge() {
  const b = $('hsup'),
    d = $('hsupDot');
  if (!b) return;
  b.style.display = sup.key ? '' : 'none';
  const n = sup.key ? supNaoLidos() : 0;
  d.textContent = n > 99 ? '99+' : n;
  d.style.display = n ? '' : 'none';
}
/* ---------- contexto do aparelho / módulo ---------- */
function supModulo() {
  const e = empAtual ? emp() : null;
  if (!e) return 'Fora de empresa';
  const s = setorEmp(e),
    S = SETORES[s],
    sg = (SEGMENTOS[s] || []).find(x => x[0] === e.segmento) || [];
  return [S ? S.nome : s, sg[2], st.view === 'inicio' ? 'Início' : TITLES[st.view]].filter(Boolean).join(' › ');
}
function supTec() {
  return {
    app: /; wv\)/.test(navigator.userAgent) ? 'APK' : 'Web',
    ua: navigator.userAgent.slice(0, 300),
    tela: innerWidth + 'x' + innerHeight,
    online: navigator.onLine,
    idioma: navigator.language || ''
  };
}
/* ---------- tela do usuário ---------- */
function abrirSuporte() {
  if (!st.user) {
    toast('Entre no aplicativo para falar com o suporte');
    return;
  }
  if (isMaster()) return abrirHelpdesk();
  sup.aberto = null;
  supIniciar();
  openSheet(
    '❓ Ajuda e suporte',
    `<div class="hint" style="margin:-4px 2px 10px">Encontrou um erro ou precisa de ajuda? Descreva o problema e anexe prints ou fotos. A equipe de suporte responde por aqui e você acompanha o andamento.</div>
  <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">${Object.entries(SUP_TIPOS)
    .map(
      ([k, [i, l]]) =>
        `<button class="btn ${k === 'erro' ? '' : 'sec'}" style="flex-direction:column;padding:12px 6px;font-size:13px" onclick="formChamado('${k}')"><span style="font-size:22px">${i}</span>${l}</button>`
    )
    .join('')}</div>
  <a class="btn sec w" style="margin-top:8px;text-decoration:none;justify-content:center" href="ajuda.html" target="_blank" rel="noopener">📖 Manual do aplicativo</a>
  <h2>Meus chamados</h2><div id="supLista"></div>`
  );
  supListaRender();
}
function supItem(c, M) {
  const ti = (SUP_TIPOS[c.tipo] || ['❓'])[0],
    [sl, sc] = SUP_ST[c.status] || [c.status, ''];
  const novo = M
      ? c.status === 'aberto' || (c.status !== 'finalizado' && c.lidoSuporte === false)
      : c.lidoUsuario === false,
    nm = (c.msgs || []).filter(m => !m.sis).length;
  return `<div class="item" onclick="verChamado('${esc(c.id)}')"><div class="av" style="border-radius:12px;font-size:20px;background:#eef2f4">${ti}</div><div class="b"><div class="t">${novo ? '<span style="color:var(--bad)">● </span>' : ''}${esc(c.assunto || '(sem assunto)')}</div>
  <div class="s">#${esc(c.numero || c.id)} · ${supHa(c.atualizado || c.criado)}${M ? ' · ' + esc(c.usuarioNome || '') : ''}</div>${M ? `<div class="s">${esc(c.empresaNome || 'Sem empresa')} · ${esc(c.modulo || '')}</div>` : ''}
  <div class="etags"><span class="tag ${sc}">${sl}</span>${c.anexos ? `<span class="tag">📎 ${c.anexos}</span>` : ''}${nm ? `<span class="tag">💬 ${nm}</span>` : ''}${M && c.atendente && c.status !== 'finalizado' ? `<span class="tag">🎧 ${esc(c.atendente)}</span>` : ''}</div></div></div>`;
}
function supListaRender() {
  const b = $('supLista');
  if (!b) return;
  b.innerHTML =
    sup.lista.map(c => supItem(c, false)).join('') || '<div class="hint">Você ainda não abriu nenhum chamado.</div>';
}
function formChamado(tipo) {
  if (!SUP_TIPOS[tipo]) tipo = 'ajuda';
  sup.anexos = [];
  sup.aberto = null;
  sup.anxBox = 'chAnexos';
  const E = tipo === 'erro';
  openSheet(
    SUP_TIPOS[tipo].join(' '),
    `<input type="hidden" id="chTipo" value="${tipo}">
  <label>Tipo</label><div class="chips" id="chTipos" style="flex-wrap:wrap">${Object.entries(SUP_TIPOS)
    .map(
      ([k, [i, l]]) =>
        `<button type="button" class="chip ${k === tipo ? 'on' : ''}" onclick="$('chTipo').value='${k}';document.querySelectorAll('#chTipos .chip').forEach(b=>b.classList.toggle('on',b===this))">${i} ${l}</button>`
    )
    .join('')}</div>
  <label>Assunto *</label><input class="in" id="chAssunto" maxlength="120" placeholder="${E ? 'Ex.: Erro ao salvar orçamento' : 'Resumo em poucas palavras'}">
  <label>Descrição *</label><textarea class="in" id="chDesc" rows="6" maxlength="4000" placeholder="${E ? 'O que você estava fazendo, o que esperava que acontecesse e o que apareceu (mensagem de erro, tela)…' : 'Explique com detalhes como podemos ajudar…'}"></textarea>
  <label>Módulo / tela</label><input class="in" id="chModulo" maxlength="160" value="${esc(supModulo())}">
  <label>Evidências (prints, fotos ou PDF · até ${SUP_MAX_ANEXOS})</label><div id="chAnexos" class="supanx"></div>
  <input type="file" id="chFile" accept="image/*,application/pdf,.txt" multiple style="display:none" onchange="supAnexoSel(this)">
  <button class="btn sec w" type="button" onclick="$('chFile').click()">📎 Anexar print, foto ou arquivo</button>
  <div class="hint" style="margin-top:8px">Junto com o chamado vão a sua empresa, o seu usuário e dados técnicos do aparelho (app/navegador e tamanho da tela) para ajudar o suporte.</div>
  <div class="btns"><button class="btn ok full" id="chEnviar" onclick="saveChamado()">${ic('check')}Enviar chamado</button><button class="btn sec full" onclick="abrirSuporte()">Voltar</button></div>`
  );
  supAnexosUi();
}
/* ---------- anexos ---------- */
function supAnexoSel(inp) {
  const fs = [...(inp.files || [])];
  inp.value = '';
  for (const f of fs) {
    if (sup.anexos.length >= SUP_MAX_ANEXOS) {
      toast('Máximo de ' + SUP_MAX_ANEXOS + ' anexos');
      break;
    }
    const a = { id: uid(), nome: (f.name || 'arquivo').slice(0, 120), tipo: 'image/jpeg', data: '', prep: true },
      tira = () => {
        sup.anexos = sup.anexos.filter(x => x !== a);
        supAnexosUi();
        toast('Não foi possível abrir ' + a.nome);
      };
    if (/^image\//.test(f.type)) {
      sup.anexos.push(a);
      compactarFoto(f, 1600, 0.75)
        .then(d => {
          a.data = d;
          a.prep = false;
          supAnexosUi();
        })
        .catch(tira);
    } else {
      if (f.size > 650000) {
        toast(a.nome + ': arquivo acima de 650 KB');
        continue;
      }
      a.tipo = f.type || 'application/octet-stream';
      sup.anexos.push(a);
      const r = new FileReader();
      r.onload = () => {
        a.data = r.result;
        a.prep = false;
        supAnexosUi();
      };
      r.onerror = tira;
      r.readAsDataURL(f);
    }
  }
  supAnexosUi();
}
function supAnexosUi() {
  const b = $(sup.anxBox);
  if (!b) return;
  b.innerHTML = sup.anexos
    .map(
      (a, i) =>
        `<div class="supth">${a.prep ? '<span>⏳</span>' : supImgOk(a.data) ? `<img src="${a.data}" alt="">` : '<span>📄</span>'}<small>${esc(a.nome)}</small><button type="button" onclick="sup.anexos.splice(${i},1);supAnexosUi()" aria-label="Remover">×</button></div>`
    )
    .join('');
}
async function supGravarAnexos(id, em) {
  const L = sup.anexos.slice();
  sup.anexos = [];
  supAnexosUi();
  for (const a of L)
    await FBM.setDoc(dref(`chamados/${id}/anexos/${a.id}`), {
      data: a.data,
      nome: a.nome,
      tipo: a.tipo,
      criado: Date.now(),
      uid: supUid(),
      msgEm: em || 0
    });
  delete sup.anxCache[id];
  return L.length;
}
async function supCarregarAnexos(id) {
  if (sup.anxCache[id] !== undefined) return;
  sup.anxCache[id] = null;
  try {
    const qs = await FBM.getDocs(cref(`chamados/${id}/anexos`));
    sup.anxCache[id] = qs.docs
      .map(d => Object.assign({}, d.data(), { id: d.id }))
      .sort((a, b) => (a.criado || 0) - (b.criado || 0));
  } catch (e) {
    console.warn(e);
    sup.anxCache[id] = [];
  }
  if (sup.aberto === id) supThreadRender();
}
function supAbrirAnexo(cid, aid) {
  const a = (sup.anxCache[cid] || []).find(x => x.id === aid);
  if (!a) return;
  if (supImgOk(a.data)) {
    const v = document.createElement('div');
    v.className = 'supview';
    v.onclick = () => v.remove();
    v.innerHTML = `<img src="${a.data}" alt="">`;
    document.body.appendChild(v);
    return;
  }
  try {
    const b64 = String(a.data).split(',')[1] || '',
      bin = atob(b64),
      u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    entregarArquivo(a.nome || 'anexo', a.tipo || 'application/octet-stream', u8);
  } catch (e) {
    toast('Não foi possível abrir o anexo');
  }
}
/* ---------- abrir chamado ---------- */
async function saveChamado() {
  const assunto = val('chAssunto'),
    desc = val('chDesc');
  if (!assunto) {
    toast('Informe o assunto');
    return;
  }
  if (desc.length < 5) {
    toast('Descreva o problema');
    return;
  }
  if (sup.anexos.some(a => a.prep)) {
    toast('Aguarde os anexos terminarem de carregar');
    return;
  }
  const u = supUid();
  if (!u || !FBM) {
    toast('Sem conexão com a nuvem. Tente novamente.');
    return;
  }
  if (!navigator.onLine) {
    toast('Sem internet. Conecte-se para enviar o chamado.');
    return;
  }
  const btn = $('chEnviar');
  btn.disabled = true;
  btn.textContent = 'Enviando…';
  const e = empAtual ? emp() : null,
    agora = Date.now(),
    d = new Date(agora);
  const numero = `${String(d.getFullYear()).slice(2)}${supP(d.getMonth() + 1)}${supP(d.getDate())}-${Math.random().toString(36).slice(2, 6).toUpperCase().padEnd(4, '0')}`;
  const c = {
    numero,
    uid: u,
    usuarioNome: st.user.nome || '',
    usuarioLogin: st.user.usuario || '',
    perfil: st.user.perfil || '',
    empresaId: empAtual || '',
    empresaNome: e ? e.nome || '' : '',
    empresaTel: e ? e.telefone || '' : '',
    tipo: $('chTipo').value,
    assunto: assunto.slice(0, 120),
    descricao: desc.slice(0, 4000),
    modulo: val('chModulo').slice(0, 160),
    status: 'aberto',
    criado: agora,
    atualizado: agora,
    anexos: sup.anexos.length,
    msgs: [],
    lidoUsuario: true,
    lidoSuporte: false,
    tec: supTec()
  };
  try {
    await FBM.setDoc(dref('chamados/' + numero), c);
    await supGravarAnexos(numero, 0);
    if (!sup.lista.some(x => x.id === numero)) sup.lista.unshift(Object.assign({ id: numero }, c));
    toast('Chamado #' + numero + ' enviado ao suporte');
    verChamado(numero);
  } catch (err) {
    console.error(err);
    btn.disabled = false;
    btn.innerHTML = ic('check') + 'Enviar chamado';
    toast('Não foi possível enviar: ' + msgErro(err));
  }
}
/* ---------- conversa (usuário e master) ---------- */
function verChamado(id) {
  const c = supGet(id);
  if (!c) {
    toast('Chamado não encontrado');
    return;
  }
  sup.aberto = id;
  sup.anexos = [];
  sup.anxBox = 'rpAnexos';
  openSheet(
    `${(SUP_TIPOS[c.tipo] || ['❓'])[0]} Chamado #${esc(c.numero || c.id)}`,
    '<div id="supThread"></div><div id="supResp"></div>'
  );
  supCarregarAnexos(id);
  supThreadRender();
  supRespRender();
}
function supMarcarLido(c) {
  const M = isMaster(),
    k = M ? 'lidoSuporte' : 'lidoUsuario';
  if (c[k] !== false || sup.lendo[c.id + k]) return;
  if (M && c.status === 'aberto') return; // aberto continua destacado até iniciar o atendimento
  sup.lendo[c.id + k] = 1;
  FBM.updateDoc(dref('chamados/' + c.id), { [k]: true })
    .catch(e => console.warn(e))
    .finally(() => delete sup.lendo[c.id + k]);
}
function supThreadRender() {
  const b = $('supThread'),
    c = supGet(sup.aberto);
  if (!b || !c) return;
  const M = isMaster(),
    [sl, sc] = SUP_ST[c.status] || [c.status, ''],
    anx = sup.anxCache[c.id],
    msgs = c.msgs || [];
  const anxHtml = (em, n) => {
    if (!n) return '';
    if (!anx) return `<div class="hint">📎 Carregando ${n} anexo${n > 1 ? 's' : ''}…</div>`;
    return `<div class="supanx">${anx
      .filter(a => (a.msgEm || 0) === em)
      .map(
        a =>
          `<div class="supth" onclick="supAbrirAnexo('${esc(c.id)}','${esc(a.id)}')">${supImgOk(a.data) ? `<img src="${a.data}" alt="">` : '<span>📄</span>'}<small>${esc(a.nome)}</small></div>`
      )
      .join('')}</div>`;
  };
  const anx0 = Math.max(0, (c.anexos || 0) - msgs.reduce((s, m) => s + (m.anx || 0), 0)),
    T = c.tec || {};
  b.innerHTML = `<div class="card" style="margin-top:0"><div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start"><b style="font-size:15.5px">${esc(c.assunto)}</b><span class="tag ${sc}">${sl}</span></div>
   <div class="hint" style="margin:6px 0 0">${(SUP_TIPOS[c.tipo] || ['', 'Chamado']).join(' ')} · aberto em ${supFmt(c.criado)}</div>
   ${M ? `<div class="hint" style="margin:4px 0 0">👤 ${esc(c.usuarioNome)} (login ${esc(c.usuarioLogin)} · ${esc(PERFIS[c.perfil] || c.perfil || '')})</div><div class="hint" style="margin:4px 0 0">🏢 ${esc(c.empresaNome || 'Sem empresa')}${c.empresaTel ? ` · <a href="${esc(waLink(c.empresaTel, ''))}" target="_blank" rel="noopener">${esc(c.empresaTel)}</a>` : ''}${c.empresaId && root.empresas.some(e => e.id === c.empresaId) ? ` · <button class="mutlink" onclick="formEmpresa('${esc(c.empresaId)}')">abrir empresa</button>` : ''}</div>` : ''}
   <div class="hint" style="margin:4px 0 0">📍 ${esc(c.modulo || '—')}</div>
   ${c.atendente ? `<div class="hint" style="margin:4px 0 0">🎧 Atendente: ${esc(c.atendente)}</div>` : ''}
   ${c.status === 'finalizado' ? `<div class="hint" style="margin:4px 0 0;color:var(--ok)">✅ Finalizado em ${supFmt(c.finalizadoEm)}${c.finalizadoPor ? ' por ' + esc(c.finalizadoPor) : ''}${c.finalizadoEm ? ' · ' + supDur(c.finalizadoEm - c.criado) + ' após a abertura' : ''}</div>` : ''}</div>
  <div class="supmsg u"><div class="supmh"><b>${esc(c.usuarioNome || 'Usuário')}</b><small>${supFmt(c.criado)}</small></div><div class="supmt">${supTxt(c.descricao)}</div>${anxHtml(0, anx0)}</div>
  ${msgs.map(m => (m.sis ? `<div class="supmsg sis">${esc(m.txt)} · ${supFmt(m.em)}</div>` : `<div class="supmsg ${m.de === 'suporte' ? 's' : 'u'}"><div class="supmh"><b>${m.de === 'suporte' ? '🎧 ' + esc(M ? m.nome || 'Suporte' : 'Suporte MEPRO APP') : esc(m.nome || 'Usuário')}${m.final ? ' · solução' : ''}</b><small>${supFmt(m.em)}</small></div>${m.txt ? `<div class="supmt">${supTxt(m.txt)}</div>` : ''}${anxHtml(m.em, m.anx)}</div>`)).join('')}
  ${M ? `<details class="card" style="font-size:12.5px;color:var(--mut)"><summary style="cursor:pointer">Informações técnicas</summary><div style="margin-top:6px;overflow-wrap:anywhere">App: ${esc(T.app || '—')} · Tela: ${esc(T.tela || '')} · ${T.online ? 'online' : 'offline'} · ${esc(T.idioma || '')}<br>${esc(T.ua || '')}${c.reaberto ? `<br>Reaberto ${esc(c.reaberto)}×` : ''}</div></details>` : ''}`;
  supMarcarLido(c);
}
function supRespRender() {
  const b = $('supResp'),
    c = supGet(sup.aberto);
  if (!b || !c) return;
  const M = isMaster(),
    v = $('rpTxt') ? $('rpTxt').value : '',
    F = c.status === 'finalizado';
  sup.abertoSt = c.status;
  b.innerHTML = `<label>${M ? (F ? 'Mensagem ao usuário' : 'Responder ao usuário') : F ? 'Ainda com problema? Responda para reabrir o chamado' : 'Enviar mensagem ao suporte'}</label>
  <textarea class="in" id="rpTxt" rows="3" maxlength="4000" placeholder="${M ? 'Resposta ou solução…' : 'Escreva aqui…'}"></textarea>
  <div id="rpAnexos" class="supanx"></div><input type="file" id="rpFile" accept="image/*,application/pdf,.txt" multiple style="display:none" onchange="supAnexoSel(this)">
  <div class="btns"><button class="btn sec" type="button" onclick="$('rpFile').click()">📎 Anexar</button><button class="btn" id="rpEnviar" onclick="supResponder('${esc(c.id)}')">Enviar</button></div>
  ${
    M
      ? `<div class="btns">${c.status === 'aberto' ? `<button class="btn sec" onclick="hdAssumir('${esc(c.id)}')">🎧 Iniciar atendimento</button>` : ''}${!F ? `<button class="btn ok ${c.status === 'aberto' ? '' : 'full'}" onclick="hdFinalizar('${esc(c.id)}')">${ic('check')}Finalizar</button>` : `<button class="btn sec full" onclick="hdReabrir('${esc(c.id)}')">↩️ Reabrir chamado</button>`}</div>
  <button class="btn sec w" style="margin-top:8px;color:var(--bad)" onclick="hdExcluir('${esc(c.id)}')">Excluir chamado</button>`
      : ''
  }
  <button class="btn sec w" style="margin-top:8px" onclick="${M ? 'abrirHelpdesk()' : 'abrirSuporte()'}">Voltar</button>`;
  $('rpTxt').value = v;
  supAnexosUi();
}
async function supResponder(id, extra) {
  const c = supGet(id);
  if (!c) return;
  const txt = val('rpTxt'),
    M = isMaster();
  if (!txt && !sup.anexos.length && !extra) {
    toast('Escreva uma mensagem');
    return;
  }
  if (sup.anexos.some(a => a.prep)) {
    toast('Aguarde os anexos terminarem de carregar');
    return;
  }
  if (!navigator.onLine) {
    toast('Sem internet. Conecte-se para enviar.');
    return;
  }
  const em = Date.now(),
    msg = {
      de: M ? 'suporte' : 'usuario',
      nome: st.user.nome || '',
      txt: txt.slice(0, 4000),
      em,
      anx: sup.anexos.length
    },
    upd = { atualizado: em };
  const tem = !!(txt || msg.anx),
    L = [];
  if (tem) L.push(msg);
  if (msg.anx) upd.anexos = (c.anexos || 0) + msg.anx;
  if (M) {
    upd.lidoSuporte = true;
    if (tem) upd.lidoUsuario = false;
    if (c.status === 'aberto' && !extra) Object.assign(upd, hdAssumirUpd(em));
  } else {
    upd.lidoUsuario = true;
    upd.lidoSuporte = false;
    if (c.status === 'finalizado') {
      upd.status = 'aberto';
      upd.reaberto = (c.reaberto || 0) + 1;
    }
  }
  if (extra) {
    if (extra.final && txt) {
      msg.final = true;
      upd.solucao = txt.slice(0, 4000);
    }
    Object.assign(upd, extra.upd);
    if (extra.sis) L.push(extra.sis);
  }
  if (L.length) upd.msgs = FBM.arrayUnion(...L);
  const btn = $('rpEnviar');
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Enviando…';
  }
  try {
    await FBM.updateDoc(dref('chamados/' + id), upd);
    if (msg.anx) await supGravarAnexos(id, em);
    if ($('rpTxt')) $('rpTxt').value = '';
    if (extra && extra.ok) toast(extra.ok);
    supCarregarAnexos(id);
  } catch (err) {
    console.error(err);
    toast('Não foi possível enviar: ' + msgErro(err));
  } finally {
    const b2 = $('rpEnviar');
    if (b2) {
      b2.disabled = false;
      b2.textContent = 'Enviar';
    }
  }
}
/* ---------- ações do master ---------- */
const hdSis = (txt, em) => ({ de: 'suporte', sis: true, txt, em, nome: st.user.nome || '' });
function hdAssumirUpd(em) {
  return {
    status: 'atendimento',
    atendente: st.user.nome || 'Suporte',
    atendenteUid: supUid(),
    inicioEm: em,
    lidoUsuario: false
  };
}
function hdAssumir(id) {
  if (!soMaster()) return;
  const em = Date.now();
  supResponder(id, {
    upd: hdAssumirUpd(em),
    sis: hdSis('Atendimento iniciado por ' + (st.user.nome || 'Suporte'), em + 1),
    ok: 'Atendimento iniciado'
  });
}
function hdFinalizar(id) {
  if (!soMaster()) return;
  const t = val('rpTxt');
  askConfirm(
    t
      ? 'Finalizar o chamado enviando o texto digitado como solução?'
      : 'Finalizar este chamado? (Dica: escreva a solução na resposta antes de finalizar.)',
    () => {
      const em = Date.now();
      supResponder(id, {
        final: true,
        upd: {
          status: 'finalizado',
          finalizadoEm: em + 1,
          finalizadoPor: st.user.nome || 'Suporte',
          lidoUsuario: false,
          lidoSuporte: true
        },
        sis: hdSis('Chamado finalizado por ' + (st.user.nome || 'Suporte'), em + 1),
        ok: 'Chamado finalizado'
      });
    },
    'Finalizar'
  );
}
function hdReabrir(id) {
  if (!soMaster()) return;
  const em = Date.now();
  supResponder(id, {
    upd: {
      status: 'atendimento',
      atendente: st.user.nome || 'Suporte',
      atendenteUid: supUid(),
      finalizadoEm: 0,
      lidoUsuario: false
    },
    sis: hdSis('Chamado reaberto por ' + (st.user.nome || 'Suporte'), em + 1),
    ok: 'Chamado reaberto'
  });
}
function hdExcluir(id) {
  if (!soMaster()) return;
  askConfirm(
    'Excluir este chamado e os anexos? Não dá para desfazer.',
    async () => {
      try {
        const qs = await FBM.getDocs(cref(`chamados/${id}/anexos`));
        for (const d of qs.docs) await FBM.deleteDoc(d.ref);
        await FBM.deleteDoc(dref('chamados/' + id));
        sup.lista = sup.lista.filter(c => c.id !== id);
        Object.values(sup.parts).forEach(a => {
          const i = a.findIndex(c => c.id === id);
          if (i >= 0) a.splice(i, 1);
        });
        toast('Chamado excluído');
        abrirHelpdesk();
      } catch (e) {
        console.error(e);
        toast('Não foi possível excluir: ' + msgErro(e));
      }
    },
    'Excluir'
  );
}
/* ---------- central de suporte (helpdesk) ---------- */
const HD_FILTROS = [
  ['aberto', 'Abertos'],
  ['atendimento', 'Em atendimento'],
  ['resp', 'Aguardando resposta'],
  ['finalizado', 'Finalizados'],
  ['todos', 'Todos']
];
function abrirHelpdesk() {
  if (!soMaster()) return;
  sup.aberto = null;
  supIniciar();
  openSheet(
    '🎧 Central de suporte',
    `<div class="hint" style="margin:-4px 2px 10px">Chamados de ajuda e erros abertos pelos usuários de todas as empresas e módulos. Somente o administrador acessa esta tela.</div>
  <div id="hdTopo"></div><input class="in" placeholder="🔎 Buscar nº, assunto, empresa ou usuário" value="${esc(sup.q)}" oninput="sup.q=this.value;hdRender()" style="margin-bottom:10px"><div id="hdLista"></div>
  <div class="btns"><button class="btn sec full" onclick="abrirAdmin()">📊 Painel administrativo</button></div>`
  );
  hdRender();
}
function hdSet(f) {
  sup.f = f;
  hdRender();
}
function hdRender() {
  const L = sup.lista,
    cnt = s => L.filter(c => c.status === s).length,
    t30 = Date.now() - 30 * 864e5,
    fin = L.filter(c => c.status === 'finalizado' && c.finalizadoEm);
  const resp = c => c.status !== 'finalizado' && c.lidoSuporte === false,
    med = fin.length ? supDur(fin.reduce((s, c) => s + (c.finalizadoEm - c.criado), 0) / fin.length) : '—';
  const t = $('hdTopo');
  if (t)
    t.innerHTML = `<div class="kpis">${kpi('Abertos', cnt('aberto'), cnt('aberto') ? 'neg' : '')}${kpi('Em atendimento', cnt('atendimento'), cnt('atendimento') ? 'warn' : '')}${kpi('Finalizados (30 dias)', fin.filter(c => c.finalizadoEm >= t30).length, 'pos')}${kpi('Tempo médio p/ finalizar', med)}</div>
   <div class="chips" style="flex-wrap:wrap">${HD_FILTROS.map(([k, l]) => {
     const n = k === 'todos' ? L.length : k === 'resp' ? L.filter(resp).length : cnt(k);
     return `<button class="chip ${sup.f === k ? 'on' : ''}" onclick="hdSet('${k}')">${l}${n ? ` (${n})` : ''}</button>`;
   }).join('')}</div>`;
  const b = $('hdLista');
  if (!b) return;
  const q = semAcento(sup.q.trim());
  const V = L.filter(c => sup.f === 'todos' || (sup.f === 'resp' ? resp(c) : c.status === sup.f)).filter(
    c =>
      !q ||
      semAcento([c.numero, c.assunto, c.empresaNome, c.usuarioNome, c.usuarioLogin, c.modulo].join(' ')).includes(q)
  );
  if (sup.f === 'aberto') V.sort((a, b) => (a.criado || 0) - (b.criado || 0)); // fila: mais antigo primeiro
  b.innerHTML =
    V.slice(0, 150)
      .map(c => supItem(c, true))
      .join('') + (V.length > 150 ? `<div class="hint">Mostrando 150 de ${V.length}. Use a busca.</div>` : '') ||
    '<div class="hint">Nenhum chamado neste filtro.</div>';
}
