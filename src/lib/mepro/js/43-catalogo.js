/* ================= CATÁLOGO ONLINE (todos os setores e ramos) =================
   Página pública catalogo.html?e={empresaId}. Dados publicados em:
   catalogos/{e}            {empresaId, ativo, nome, tel, cidade, endereco, logo, cor, msg, esgotados, mostrarEstoque, pedido, pags[], parc, pagInfo, partes, total, cats[], atualizado, por}
   catalogos/{e}/partes/{i} {i, itens:[{id,n,p,u,cat,cod,d,f,es,q}]}
   Configuração em db.config.catalogo. Publica sozinho (4 s depois) ao salvar/excluir produto ou venda; só grava se mudou (hash em localStorage mepro_cat_{e}). */
const CAT_URL = location.origin + '/catalogo.html';
const CAT_PARTE_MAX = 850000;
const CAT_PAGS = [
  ['pix', 'Pix', '💠'],
  ['dinheiro', 'Dinheiro', '💵'],
  ['credito', 'Cartão de crédito', '💳'],
  ['debito', 'Cartão de débito', '💳'],
  ['transf', 'Transferência', '🏦'],
  ['boleto', 'Boleto', '🧾'],
  ['crediario', 'Crediário', '📝']
];
const CAT_PAGS_PADRAO = ['pix', 'dinheiro', 'credito', 'debito'];
/* setor Vendas: todo produto entra (salvo desmarcado). Demais setores/ramos: opt-in — só produtos marcados (p.catalogo === true) */
const catOptIn = e => {
  e = e || (typeof emp === 'function' ? emp() : null);
  return !!e && setorEmp(e) !== 'vendas';
};
const catOn = () => !!empAtual && recOn('produtos');
const catMarcado = p => (catOptIn() ? p.catalogo === true : p.catalogo !== false);
const catUrl = () => CAT_URL + '?e=' + encodeURIComponent(empAtual);
function catCfg() {
  db.config.catalogo = db.config.catalogo || {};
  const c = db.config.catalogo;
  return {
    ativo: c.ativo === true,
    tel: c.tel !== undefined ? c.tel : emp().telefone || '',
    msg: c.msg !== undefined ? c.msg : 'Escolha seus produtos e envie o pedido pelo WhatsApp. 😊',
    esgotados: c.esgotados || 'mostrar',
    mostrarEstoque: c.mostrarEstoque === true,
    pedido: c.pedido !== false,
    modelo: c.modelo || 'padrao',
    pags:
      Array.isArray(c.pags) && c.pags.length
        ? c.pags.filter(k => CAT_PAGS.some(x => x[0] === k))
        : CAT_PAGS_PADRAO.slice(),
    parc: Math.min(24, Math.max(1, parseInt(c.parc) || 1)),
    pagInfo: c.pagInfo || ''
  };
}
const catImgOk = s =>
  typeof s === 'string' && s.length < 200000 && /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s);
const catVisivel = p => p.ativo !== false && catMarcado(p) && nv(p.preco) > 0;
function catProdutos() {
  const c = catCfg();
  return (db.produtos || [])
    .filter(catVisivel)
    .filter(p => !(c.esgotados === 'ocultar' && estSit(p) === 'zero'))
    .sort((a, b) => (a.nome || '').localeCompare(b.nome || ''));
}

/* ---- monta e grava ---- */
function catPayload() {
  const c = catCfg(),
    e = emp();
  const itens = catProdutos().map(p => {
    const o = { id: p.id, n: p.nome, p: Math.round(nv(p.preco) * 100) / 100, u: p.unidade || 'un' };
    if (p.categoria) o.cat = p.categoria;
    if (p.codigo) o.cod = p.codigo;
    if (p.descricao) o.d = p.descricao;
    if (catImgOk(p.foto) && p.foto.length < 80000) o.f = p.foto;
    if (estSit(p) === 'zero') o.es = 1;
    if (c.mostrarEstoque && p.estoqueOn && estSit(p) !== 'zero') o.q = nv(p.estoque);
    return o;
  });
  // partes estáveis: cada produto cai sempre na mesma parte (hash do id) → mudar 1 produto regrava só 1 parte
  const tamTot = itens.reduce((s, it) => s + JSON.stringify(it).length, 0),
    n = Math.max(1, Math.ceil(tamTot / CAT_PARTE_MAX));
  const partes = Array.from({ length: n }, () => []);
  itens.forEach(it => partes[catNum(it.id) % n].push(it));
  const ph = partes.map(p => catHash(JSON.stringify(p)));
  const cats = [...new Set(itens.map(i => i.cat).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const cor = (typeof corAtualApp === 'function' && corAtualApp()) || '#0b6e8a';
  const meta = {
    empresaId: empAtual,
    ativo: c.ativo,
    nome: e.nome || '',
    tel: phoneDigits(c.tel),
    cidade: e.cidade || '',
    endereco: e.endereco || '',
    logo: catImgOk(e.logo) ? e.logo : '',
    cor,
    msg: c.msg || '',
    esgotados: c.esgotados,
    mostrarEstoque: c.mostrarEstoque,
    pedido: c.pedido && !!phoneDigits(c.tel),
    pags: c.pags,
    parc: c.parc,
    pagInfo: c.pagInfo,
    partes: n,
    total: itens.length,
    cats,
    ph
  };
  meta.v = catHash(JSON.stringify(meta)); // versão: a página do cliente compara v/ph com o cache e só baixa o que mudou
  return { meta, partes };
}
function catNum(s) {
  let h = 5381;
  s = String(s);
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return h >>> 0;
}
function catHash(s) {
  return catNum(s).toString(36) + '.' + s.length;
}
let _catT = null,
  _catRodando = false;
function catAgendar() {
  if (!catOn() || !catCfg().ativo) return;
  clearTimeout(_catT);
  _catT = setTimeout(() => catPublicar(false), 4000);
}
async function catPublicar(forcar) {
  if (!catOn()) return false;
  if (!FBM || !FS || !navigator.onLine) {
    if (forcar) toast('Sem internet: o catálogo será atualizado quando a conexão voltar');
    return false;
  }
  if (_catRodando) {
    catAgendar();
    return true;
  }
  const e0 = empAtual,
    K = 'mepro_cat_' + e0,
    { meta, partes } = catPayload();
  let ant = null;
  try {
    ant = JSON.parse(localStorage.getItem(K) || 'null');
  } catch (_) {}
  if (!forcar && ant && ant.v === meta.v) return true;
  _catRodando = true;
  try {
    // aparelho que nunca publicou: 1 leitura do doc principal para saber o que já está no ar (evita regravar todas as partes)
    if (!ant || !ant.ph) {
      try {
        const d = await FBM.getDoc(dref('catalogos/' + e0));
        const x = d.exists() ? d.data() : null;
        ant = { v: x && x.v, ph: (x && x.ph) || [], n: (x && x.partes) || 0, em: (x && x.atualizado) || 0 };
      } catch (_) {
        ant = { ph: [], n: 0 };
      }
      if (!forcar && ant.v === meta.v) {
        try {
          localStorage.setItem(K, JSON.stringify(ant));
        } catch (_) {}
        return true;
      }
    }
    const b = FBM.writeBatch(FS);
    b.set(
      dref('catalogos/' + e0),
      Object.assign({}, meta, { atualizado: Date.now(), por: (st.user && st.user.nome) || '' })
    );
    partes.forEach((it, i) => {
      if (forcar || ant.ph[i] !== meta.ph[i] || nv(ant.n) !== partes.length) {
        b.set(dref(`catalogos/${e0}/partes/${i}`), { i, h: meta.ph[i], itens: it });
      }
    });
    for (let i = partes.length; i < nv(ant.n); i++) b.delete(dref(`catalogos/${e0}/partes/${i}`));
    await b.commit();
    try {
      localStorage.setItem(K, JSON.stringify({ v: meta.v, ph: meta.ph, n: partes.length, em: Date.now() }));
    } catch (_) {}
    if (empAtual === e0 && st.view === 'produtos' && !$('sheet').classList.contains('open')) render();
    return true;
  } catch (err) {
    console.warn('catálogo', err);
    if (forcar)
      toast(
        err.code === 'permission-denied'
          ? 'Sem permissão para publicar o catálogo (licença/empresa)'
          : 'Não foi possível publicar o catálogo agora'
      );
    return false;
  } finally {
    _catRodando = false;
  }
}
function catAtualizadoEm() {
  try {
    const a = JSON.parse(localStorage.getItem('mepro_cat_' + empAtual) || '{}');
    return a.em || 0;
  } catch (_) {
    return 0;
  }
}

/* ---- card na tela Produtos ---- */
let _catChecado = '';
function catCardHtml() {
  if (!catOn()) return '';
  const c = catCfg(),
    n = catProdutos().length;
  if (c.ativo && _catChecado !== empAtual) {
    _catChecado = empAtual;
    setTimeout(() => catPublicar(false), 1500);
  }
  const em = catAtualizadoEm();
  return `<div class="catcard${c.ativo ? ' on' : ''}">
   <div class="cattop"><div class="catic">🛍️</div><div class="catb"><b>Catálogo online</b>
    <div>${c.ativo ? `<span class="catst ok">● No ar</span> · ${n} produto${n === 1 ? '' : 's'} visíve${n === 1 ? 'l' : 'is'}${em ? ' · atualizado ' + catQuando(em) : ''}` : 'Mostre seus produtos e preços aos clientes por um link.'}${catOptIn() ? `<div class="hint" style="margin:4px 0 0">Só aparecem os produtos com “Mostrar no catálogo” marcado no cadastro.</div>` : ''}</div></div>
    ${isGestor() ? `<button class="catcfg" aria-label="Configurar catálogo" onclick="catConfig()">⚙️</button>` : ''}</div>
   <div class="catbtns"><button class="catwa" onclick="catCompartilhar()">${ic('wa')}Enviar no WhatsApp</button>
    <button onclick="catCopiarLink()">${ic('copy')}Link</button><button onclick="catVer()">👁️ Ver</button></div></div>`;
}
function catQuando(ms) {
  const d = Date.now() - ms;
  if (d < 90000) return 'agora';
  if (d < 3600000) return 'há ' + Math.round(d / 60000) + ' min';
  const t = new Date(ms),
    hj = new Date();
  return t.toDateString() === hj.toDateString()
    ? 'às ' + t.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
    : 'em ' + t.toLocaleDateString('pt-BR');
}
async function catAtivar() {
  const c = catCfg();
  if (c.ativo) return true;
  db.config.catalogo.ativo = true;
  save();
  return true;
}
async function catVer() {
  await catAtivar();
  toast('Abrindo o catálogo…');
  await catPublicar(false);
  window.open(catUrl() + '&r=' + Date.now().toString(36), '_blank');
}
async function catCopiarLink() {
  await catAtivar();
  catPublicar(false);
  copyText(catUrl());
}

/* ---- compartilhar ---- */
const CAT_MODELOS = {
  padrao: [
    '👋 Padrão',
    `Olá{, NOME}! 👋\n\nConfira o catálogo da *{EMPRESA}* com nossos produtos e preços atualizados:\n🛍️ {LINK}\n\nÉ só escolher os itens e enviar o pedido direto pelo WhatsApp. Qualquer dúvida, estou à disposição! 😊`
  ],
  promo: [
    '🔥 Promoção',
    `🔥 *Ofertas da {EMPRESA}!*\n\nOlá{, NOME}! Separamos preços especiais pra você. Veja o catálogo completo:\n👉 {LINK}\n\nMonte seu pedido e mande pra gente por aqui mesmo. ✅`
  ],
  novidade: [
    '✨ Novidades',
    `✨ Novidades na *{EMPRESA}*!\n\nOi{, NOME}! Atualizamos nosso catálogo com novos produtos. Dá uma olhada:\n🛍️ {LINK}\n\nGostou de algo? É só me chamar aqui! 💬`
  ],
  curto: ['⚡ Curta', `Olá{, NOME}! Nosso catálogo com preços: {LINK} 🛍️`]
};
let catSh = { mod: 'padrao', cli: '' };
function catTexto(mod, cliId) {
  const c = cliId && (db.clientes || []).find(x => x.id === cliId),
    nome = c ? (c.nome || '').trim().split(/\s+/)[0] : '';
  return CAT_MODELOS[mod][1]
    .replace('{, NOME}', nome ? ', ' + nome : '')
    .replace(/\{EMPRESA\}/g, emp().nome || 'nossa loja')
    .replace('{LINK}', catUrl());
}
function catCompartilhar() {
  if (!catOn()) return;
  const c = catCfg();
  catSh = { mod: CAT_MODELOS[c.modelo] ? c.modelo : 'padrao', cli: '' };
  const n = catProdutos().length,
    cls = (db.clientes || [])
      .filter(x => phoneDigits(x.telefone).length >= 12)
      .sort((a, b) => (a.nome || '').localeCompare(b.nome || ''));
  openSheet(
    '🛍️ Enviar catálogo',
    `
  <div class="catprev"><div class="catpl">${ic('wa')}</div><div><b>${esc(emp().nome || 'Seu catálogo')}</b><div class="hint" style="margin:0">${n} produto${n === 1 ? '' : 's'} com preço · ${esc(catUrl().replace('https://', ''))}</div></div></div>
  ${n ? '' : '<div class="alert" style="margin-bottom:10px">Nenhum produto ativo com preço para mostrar. Cadastre produtos antes de enviar.</div>'}
  <label>Enviar para</label>
  <select class="in" id="catCli" onchange="catSh.cli=this.value;catMsgUi()"><option value="">Escolher o contato no WhatsApp</option>${cls.map(x => `<option value="${x.id}">${esc(x.nome)} · ${esc(x.telefone)}</option>`).join('')}</select>
  <label>Mensagem</label>
  <div class="chips" id="catMods">${Object.entries(CAT_MODELOS)
    .map(
      ([k, v]) =>
        `<button class="chip ${k === catSh.mod ? 'on' : ''}" onclick="catSh.mod='${k}';catMsgUi()">${v[0]}</button>`
    )
    .join('')}</div>
  <textarea class="in" id="catMsg" rows="8" style="font-size:14px;line-height:1.4"></textarea>
  <div class="hint">Você pode editar o texto antes de enviar. O link abre a página com os produtos e preços da ${esc(emp().nome || 'empresa')}.</div>
  <div class="btns"><button class="btn full catwabtn" onclick="catEnviar()">${ic('wa')}Enviar no WhatsApp</button>
   <button class="btn sec" onclick="copyText(val('catMsg'))">${ic('copy')}Copiar mensagem</button>${navigator.share ? `<button class="btn sec" onclick="catShareSis()">📤 Outros apps</button>` : ''}</div>`
  );
  catMsgUi();
}
function catMsgUi() {
  const m = $('catMsg');
  if (!m) return;
  m.value = catTexto(catSh.mod, catSh.cli);
  document
    .querySelectorAll('#catMods .chip')
    .forEach((b, i) => b.classList.toggle('on', Object.keys(CAT_MODELOS)[i] === catSh.mod));
}
async function catEnviar() {
  const txt = val('catMsg').trim();
  if (!txt) {
    toast('Escreva a mensagem');
    return;
  }
  if (!txt.includes(catUrl())) toast('Atenção: o link do catálogo foi removido da mensagem');
  const c = catSh.cli && (db.clientes || []).find(x => x.id === catSh.cli);
  const url = c ? waLink(c.telefone, txt) : 'https://wa.me/?text=' + encodeURIComponent(txt);
  const w = window.open(url, '_blank');
  await catAtivar();
  if (db.config.catalogo.modelo !== catSh.mod) {
    db.config.catalogo.modelo = catSh.mod;
    save();
  }
  catPublicar(false);
  if (!w) location.href = url;
  closeSheet();
}
async function catShareSis() {
  const txt = val('catMsg');
  await catAtivar();
  catPublicar(false);
  try {
    await navigator.share({ title: emp().nome || 'Catálogo', text: txt });
  } catch (_) {}
}

/* ---- configurar ---- */
function catConfig() {
  if (!soGestor()) return;
  const c = catCfg();
  openSheet(
    '⚙️ Catálogo online',
    `
  <label class="check" style="margin-top:0"><input type="checkbox" id="ccAtivo" ${c.ativo ? 'checked' : ''}> Catálogo no ar (o link funciona para os clientes)</label>
  <label>WhatsApp que recebe os pedidos</label><input class="in" id="ccTel" inputmode="tel" value="${esc(c.tel)}" placeholder="(00) 00000-0000">
  <label class="check"><input type="checkbox" id="ccPed" ${c.pedido ? 'checked' : ''}> Cliente monta o carrinho e envia o pedido pelo WhatsApp</label>
  <label>Formas de pagamento aceitas no pedido</label>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:2px 10px">${CAT_PAGS.map(([k, n, i]) => `<label class="check" style="margin:4px 0"><input type="checkbox" class="ccPg" value="${k}" ${c.pags.includes(k) ? 'checked' : ''}> ${i} ${n}</label>`).join('')}</div>
  <div class="row"><div><label>Crédito parcelado em até</label><select class="in" id="ccParc">${Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}" ${c.parc === i + 1 ? 'selected' : ''}>${i ? i + 1 + 'x' : 'À vista (1x)'}</option>`).join('')}</select></div></div>
  <label>Aviso sobre pagamento (opcional)</label><input class="in" id="ccPgInfo" maxlength="120" value="${esc(c.pagInfo)}" placeholder="Ex.: 5% de desconto no Pix · parcelas sem juros">
  <label>Mensagem de boas-vindas</label><textarea class="in" id="ccMsg" rows="2" maxlength="160">${esc(c.msg)}</textarea>
  <label>Produtos sem estoque</label><select class="in" id="ccEsg"><option value="mostrar" ${c.esgotados === 'mostrar' ? 'selected' : ''}>Mostrar como “Esgotado”</option><option value="ocultar" ${c.esgotados === 'ocultar' ? 'selected' : ''}>Não mostrar</option></select>
  <label class="check"><input type="checkbox" id="ccEst" ${c.mostrarEstoque ? 'checked' : ''}> Mostrar a quantidade em estoque</label>
  <div class="hint">Aparecem os produtos ativos com preço de venda. Para esconder um produto, desmarque “Mostrar no catálogo online” no cadastro dele. Custo e margem nunca aparecem. Logo, nome, cidade e cor vêm do cadastro da empresa.</div>
  <div class="btns"><button class="btn full" onclick="catSalvarCfg()">${ic('check')}Salvar</button><button class="btn sec full" onclick="catVer()">👁️ Ver como o cliente</button></div>`
  );
}
async function catSalvarCfg() {
  const tel = val('ccTel');
  if ($('ccPed').checked && phoneDigits(tel).length < 12) {
    toast('Informe o WhatsApp com DDD para receber pedidos');
    return;
  }
  const pags = [...document.querySelectorAll('.ccPg:checked')].map(x => x.value);
  if ($('ccPed').checked && !pags.length) {
    toast('Marque pelo menos uma forma de pagamento');
    return;
  }
  Object.assign(db.config.catalogo, {
    pags,
    parc: parseInt(val('ccParc')) || 1,
    pagInfo: val('ccPgInfo').trim(),
    ativo: $('ccAtivo').checked,
    tel,
    pedido: $('ccPed').checked,
    msg: val('ccMsg'),
    esgotados: val('ccEsg'),
    mostrarEstoque: $('ccEst').checked
  });
  save();
  closeSheet();
  render();
  const ok = await catPublicar(true);
  if (ok) toast(db.config.catalogo.ativo ? 'Catálogo atualizado ✅' : 'Catálogo tirado do ar');
}

/* ---- publica sozinho após qualquer save() (produto, venda, estoque, cor, empresa); só grava se o conteúdo mudou ---- */
(() => {
  const o = window.save;
  if (typeof o !== 'function') return;
  window.save = function (...a) {
    const r = o.apply(this, a);
    try {
      catAgendar();
    } catch (_) {}
    return r;
  };
})();
