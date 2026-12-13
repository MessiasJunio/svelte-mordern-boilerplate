/* ================= ROBÔ DE AGENDAMENTO PELO WHATSAPP (configuração no app) ================= */
const BOT_PADRAO = {
  ativo: false,
  dias: {
    seg: { a: true, i: '09:00', f: '19:00' },
    ter: { a: true, i: '09:00', f: '19:00' },
    qua: { a: true, i: '09:00', f: '19:00' },
    qui: { a: true, i: '09:00', f: '19:00' },
    sex: { a: true, i: '09:00', f: '19:00' },
    sab: { a: true, i: '09:00', f: '14:00' },
    dom: { a: false, i: '09:00', f: '12:00' }
  },
  pausaI: '12:00',
  pausaF: '13:00',
  passo: 30,
  antecedencia: 60,
  diasFrente: 7,
  duracao: 30,
  fuso: 'America/Manaus',
  boasVindas: ''
};
function botCfg() {
  const c = (db.config && db.config.bot) || {};
  const d = JSON.parse(JSON.stringify(BOT_PADRAO));
  Object.assign(d, c);
  d.dias = Object.assign({}, BOT_PADRAO.dias, c.dias || {});
  return d;
}
const podeBot = () => isGestor();
function abrirBot() {
  if (!recGuard('whatsbot')) return;
  if (!podeBot()) {
    toast('Apenas o proprietário ou o master configuram o robô');
    return;
  }
  const b = botCfg(),
    e = emp();
  const nAg = (db.agendamentos || []).filter(a => a.origem === 'whatsapp').length;
  openSheet(
    '🤖 Robô de agendamento (WhatsApp)',
    `
  <div class="card" style="margin-top:0"><label class="check" style="margin-top:0"><input type="checkbox" id="bAtivo" ${b.ativo ? 'checked' : ''}> <b>Robô ativo para esta empresa</b></label>
   <div class="hint" style="margin:6px 0 0">O cliente escolhe o motivo, o profissional, o dia e o horário. O robô confere se o horário está livre e, se não estiver, sugere os horários mais próximos. O agendamento entra na Agenda com a marca 🤖${recOn('aceite') ? ' e fica <b>Pendente</b> até você aceitar – o robô avisa o cliente quando for aceito' : ''}.</div>
   ${nAg ? `<div class="hint" style="margin:6px 0 0">Agendamentos recebidos pelo WhatsApp até agora: <b>${nAg}</b></div>` : ''}</div>
  <h2 style="font-size:15px;margin:14px 2px 6px">Horário de funcionamento</h2>
  <div class="card" style="padding:8px 12px">${DIAS_TR.map(([k, n]) => {
    const d = b.dias[k];
    return `<div class="botdia"><label class="check" style="margin:0"><input type="checkbox" id="bA_${k}" ${d.a ? 'checked' : ''} onchange="$('bH_${k}').style.opacity=this.checked?1:.35"> ${n}</label><div id="bH_${k}" style="opacity:${d.a ? 1 : 0.35}"><input class="in" type="time" id="bI_${k}" value="${d.i}"> às <input class="in" type="time" id="bF_${k}" value="${d.f}"></div></div>`;
  }).join('')}</div>
  <div class="row"><div><label>Pausa (almoço) de</label><input class="in" type="time" id="bPI" value="${b.pausaI || ''}"></div><div><label>até</label><input class="in" type="time" id="bPF" value="${b.pausaF || ''}"></div></div>
  <div class="hint" style="margin:4px 2px 0">Deixe a pausa em branco se não houver.</div>
  <div class="row"><div><label>Horários a cada</label><select class="in" id="bPasso">${[15, 20, 30, 40, 45, 60].map(n => `<option value="${n}" ${+b.passo === n ? 'selected' : ''}>${n} min</option>`).join('')}</select></div>
   <div><label>Duração padrão</label><select class="in" id="bDur">${[15, 20, 30, 40, 45, 60, 90, 120].map(n => `<option value="${n}" ${+b.duracao === n ? 'selected' : ''}>${n} min</option>`).join('')}</select></div></div>
  <div class="hint" style="margin:4px 2px 0">A duração usada é a do <b>motivo de atendimento</b> escolhido; a padrão vale para motivos sem duração cadastrada.</div>
  <div class="row"><div><label>Antecedência mínima</label><select class="in" id="bAnt">${[
    [0, 'Nenhuma'],
    [30, '30 min'],
    [60, '1 hora'],
    [120, '2 horas'],
    [240, '4 horas'],
    [1440, '1 dia']
  ]
    .map(([v, l]) => `<option value="${v}" ${+b.antecedencia === v ? 'selected' : ''}>${l}</option>`)
    .join('')}</select></div>
   <div><label>Agenda aberta para</label><select class="in" id="bFrente">${[3, 5, 7, 10, 14, 21, 30].map(n => `<option value="${n}" ${+b.diasFrente === n ? 'selected' : ''}>${n} dias</option>`).join('')}</select></div></div>
  <label>Mensagem de boas-vindas</label><textarea class="in" id="bBV" placeholder="Ex: Olá! Sou o assistente da ${esc(e.nome || 'empresa')}. Vou te ajudar a agendar seu horário.">${esc(b.boasVindas || '')}</textarea>
  <div class="card" style="margin-top:12px"><label class="check" style="margin-top:0"><input type="checkbox" id="bPos" ${b.posConf ? 'checked' : ''}> <b>Pedir avaliação no Google e Instagram na confirmação</b></label>
   <div class="hint" style="margin:4px 0 6px">Vai junto da mensagem de horário confirmado (pela empresa ou direto, sem aceite). Deixe em branco o que não quiser enviar.</div>
   <label>Link de avaliação no Google</label><input class="in" id="bGoogle" inputmode="url" placeholder="https://g.page/r/…/review" value="${esc(b.linkGoogle || '')}">
   <div class="hint" style="margin:2px 0 6px">No Perfil da Empresa no Google: <b>Pedir avaliações</b> › copiar o link.</div>
   <label>Instagram</label><input class="in" id="bInsta" placeholder="@suabarbearia" value="${esc(b.instagram || '')}"></div>
  ${botProfHtml(b)}
  <div class="card" style="margin-top:12px"><b>O que o robô usa do app</b>
   <div class="kv"><span>Motivos de atendimento</span><span>${recOn('motivos') ? motivosCad().filter(m => m.ativo !== false).length + ' ativos' : '<span style="color:var(--bad)">desligado</span>'}</span></div>
   <div class="kv"><span>Profissionais (funcionários)</span><span>${funcionariosExec().length}</span></div>
   <div class="kv"><span>Aceite de agendamentos</span><span>${recOn('aceite') ? 'ligado' : 'desligado (entra já aceito)'}</span></div>
   ${!motivosCad().length ? '<div class="hint" style="color:var(--bad)">Cadastre os motivos de atendimento (com duração) para o cliente escolher no WhatsApp.</div>' : ''}
   ${!funcionariosExec().length ? '<div class="hint" style="color:var(--bad)">Cadastre os profissionais em Clientes › Novo › Funcionário.</div>' : ''}</div>
  <h2 style="font-size:15px;margin:14px 2px 6px">Conexão com o WhatsApp</h2>
  <div class="card" id="waConnBox"><div class="hint" style="margin:0">Carregando a conexão…</div></div>
  <div class="card"><b>Dados para a configuração do robô</b><div class="hint" style="margin:4px 0 6px">Use no passo a passo de instalação (variável <b>EMPRESAS</b> do Cloudflare).</div>
   <div class="kv"><span>ID da empresa</span><span><code style="user-select:all">${empAtual}</code> <button class="mutlink" onclick="copyText('${empAtual}')">copiar</button></span></div></div>
  <div class="btns"><button class="btn full" onclick="saveBot()">${ic('check')}Salvar configuração</button></div>`
  );
  botProfUi();
  waCarregar();
}
function saveBot() {
  if (!formEmpOk()) return;
  const b = botCfg();
  b.ativo = $('bAtivo').checked;
  DIAS_TR.forEach(([k, n]) => {
    const a = $('bA_' + k).checked,
      i = val('bI_' + k),
      f = val('bF_' + k);
    b.dias[k] = { a, i: i || '09:00', f: f || '18:00' };
  });
  for (const [k, n] of DIAS_TR) {
    const d = b.dias[k];
    if (d.a && d.i >= d.f) {
      toast(`${n}: o horário de fechamento deve ser depois da abertura`);
      return;
    }
  }
  b.pausaI = val('bPI');
  b.pausaF = val('bPF');
  if ((b.pausaI && !b.pausaF) || (!b.pausaI && b.pausaF) || (b.pausaI && b.pausaI >= b.pausaF)) {
    toast('Confira o horário da pausa');
    return;
  }
  Object.assign(b, {
    passo: +val('bPasso'),
    duracao: +val('bDur'),
    antecedencia: +val('bAnt'),
    diasFrente: +val('bFrente'),
    boasVindas: val('bBV'),
    posConf: $('bPos').checked,
    profModo: val('bPMod'),
    profFixo: val('bPFix'),
    profIds: [...document.querySelectorAll('.bPIds:checked')].map(x => x.value),
    linkGoogle: val('bGoogle').trim(),
    instagram: botInsta(val('bInsta')),
    fuso: b.fuso || 'America/Manaus',
    atualizado: Date.now()
  });
  if (b.linkGoogle && !/^https:\/\/[^\s]+\.[^\s]+$/i.test(b.linkGoogle)) {
    toast('Link do Google inválido (deve começar com https://)');
    return;
  }
  {
    const fs = funcionariosExec();
    if (fs.length) {
      if (b.profIds.length === fs.length) b.profIds = [];
      if (b.profModo === 'fixo' && !fs.some(f => f.id === b.profFixo)) {
        toast('Escolha o profissional fixo');
        return;
      }
      if (
        b.profModo !== 'fixo' &&
        b.profIds.length === 0 &&
        document.querySelectorAll('.bPIds').length &&
        !document.querySelectorAll('.bPIds:checked').length
      ) {
        toast('Marque pelo menos 1 profissional que atende pelo robô');
        return;
      }
    }
  }
  if (b.instagram === null) {
    toast('Instagram inválido: use @usuario ou o link do perfil');
    return;
  }
  if (b.posConf && !b.linkGoogle && !b.instagram) {
    toast('Informe o link do Google ou o Instagram (ou desmarque a opção)');
    return;
  }
  if (!DIAS_TR.some(([k]) => b.dias[k].a)) {
    toast('Marque pelo menos um dia de funcionamento');
    return;
  }
  db.config.bot = b;
  save();
  closeSheet();
  render();
  toast(b.ativo ? 'Robô ativo e configurado' : 'Configuração salva (robô desligado)');
}
// @usuario ou link do perfil → 'usuario' ('' = vazio, null = inválido)
function botInsta(v) {
  v = String(v || '').trim();
  if (!v) return '';
  const m = /instagram\.com\/([A-Za-z0-9._]+)/i.exec(v);
  if (m) v = m[1];
  v = v.replace(/^@/, '');
  return /^[A-Za-z0-9._]{1,30}$/.test(v) ? v : null;
}
const tagBot = a =>
  a && a.origem === 'whatsapp'
    ? '<span class="tag" style="background:#e7f8ee;color:#128c4a;font-size:10.5px">🤖 WhatsApp</span>'
    : '';

/* ===== Conexão própria com a API oficial do WhatsApp (Meta Cloud API) — cadastro manual por empresa =====
   Doc raiz whatsappCfg/{empresaId} {empresaId, ativo, token, phoneId, wabaId, numero, nome, qualidade, testeOk, testadoEm, atualizado, por}
   Só master e proprietário leem/gravam (regras). O Worker do Cloudflare lê com conta de serviço (procura por phoneId).
   Empresa sem doc continua pelo modo antigo (variável EMPRESAS do Cloudflare), ex.: Barbearia do Jr. */
const WA_GRAPH = 'https://graph.facebook.com/v21.0';
const waCache = {};
const waRef = e => dref('whatsappCfg/' + e);
const waNum = t => String(t || '').replace(/\D/g, '');
function waMask(t) {
  t = String(t || '');
  return t.length > 12 ? t.slice(0, 6) + '…' + t.slice(-4) : t ? '••••' : '';
}
function waData(ms) {
  return ms ? new Date(ms).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '—';
}
async function waLer(e) {
  if (!FBM || !FS) return undefined;
  try {
    const s = await FBM.getDoc(waRef(e));
    return s.exists() ? s.data() : null;
  } catch (x) {
    console.warn('waLer', x.code || x);
    return undefined;
  }
}
async function waSisLer() {
  try {
    const s = await FBM.getDoc(dref('sistema/whatsapp'));
    return s.exists() ? s.data() : {};
  } catch (x) {
    return {};
  }
}
async function waCarregar() {
  const box = $('waConnBox');
  if (!box) return;
  const e = empAtual,
    d = await waLer(e);
  const b = $('waConnBox');
  if (!b || empAtual !== e) return;
  waCache[e] = d;
  if (d === undefined) {
    b.innerHTML = `<div class="hint" style="margin:0;color:var(--bad)">Sem internet: não foi possível ler a conexão.</div><div class="btns"><button class="btn sec full" onclick="waCarregar()">Tentar de novo</button></div>`;
    return;
  }
  if (!d || !d.phoneId) {
    b.innerHTML = `<b>Número próprio da empresa</b><div class="hint" style="margin:4px 0 0">Ainda não configurado no app. Se a empresa já está na variável <b>EMPRESAS</b> do Cloudflare (como a Barbearia do Jr), o robô continua funcionando por lá.</div>
   <div class="btns"><button class="btn full" onclick="abrirWaCfg()">📲 Conectar número do WhatsApp</button></div>`;
    return;
  }
  const okc = d.ativo !== false;
  b.innerHTML = `<b>Número próprio da empresa</b> <span class="tag" style="background:${okc ? '#e7f8ee;color:#128c4a' : '#fdecec;color:#b3261e'};font-size:10.5px">${okc ? 'Conectado' : 'Pausado'}</span>
   <div class="kv"><span>Número</span><span>${esc(d.numero || '—')}</span></div>
   ${d.nome ? `<div class="kv"><span>Nome no WhatsApp</span><span>${esc(d.nome)}</span></div>` : ''}
   <div class="kv"><span>ID do número</span><span><code>${esc(d.phoneId)}</code></span></div>
   <div class="kv"><span>ID da conta (WABA)</span><span><code>${esc(d.wabaId || '—')}</code></span></div>
   <div class="kv"><span>Token</span><span><code>${esc(waMask(d.token))}</code></span></div>
   <div class="kv"><span>Chave secreta do app</span><span>${d.appSecret ? '<code>' + esc(waMask(d.appSecret)) + '</code>' : '<span style="color:var(--bad)">não informada</span>'}</span></div>
   <div class="kv"><span>Último teste</span><span>${d.testeOk ? '✅' : '⚠️'} ${waData(d.testadoEm)}</span></div>
   <div class="btns"><button class="btn sec full" onclick="abrirWaCfg()">Editar conexão</button></div>`;
}
async function abrirWaCfg() {
  if (!podeBot()) {
    toast('Apenas o proprietário ou o master configuram o robô');
    return;
  }
  if (!FBM || !FS || !navigator.onLine) {
    toast('Precisa de internet para configurar a conexão');
    return;
  }
  const e = empAtual;
  let d = waCache[e];
  if (d === undefined) d = await waLer(e);
  if (d === undefined) {
    toast('Sem internet: tente de novo');
    return;
  }
  d = d || {};
  const sis = isMaster() ? await waSisLer() : {};
  const tem = !!d.token;
  openSheet(
    '📲 Conexão com o WhatsApp',
    `
  <div class="card" style="margin-top:0"><label class="check" style="margin-top:0"><input type="checkbox" id="waAtivo" ${d.ativo !== false ? 'checked' : ''}> <b>Usar este número no robô</b></label>
   <div class="hint" style="margin:6px 0 0">Os dados vêm do app da empresa na Meta (API oficial do WhatsApp). Desmarque para pausar sem apagar.</div></div>
  <details class="card"><summary><b>Passo a passo (fazer junto com o cliente)</b></summary><ol class="hint" style="margin:6px 0 0;padding-left:18px;line-height:1.5">
   <li>Em <b>developers.facebook.com</b> → Meus apps → <b>Criar app</b> (tipo Empresa) e adicione o produto <b>WhatsApp</b>.</li>
   <li>Em WhatsApp → <b>Configuração da API</b>, adicione e verifique o número da empresa (o número não pode estar em uso no app WhatsApp comum).</li>
   <li>Copie o <b>Identificação do número de telefone</b> (ID do número) e a <b>Identificação da conta do WhatsApp Business</b> (ID da conta).</li>
   <li>No <b>business.facebook.com</b> → Configurações → Usuários → <b>Usuários do sistema</b>: crie um (Administrador), atribua o app e a conta do WhatsApp e gere um <b>token sem validade</b> com as permissões <b>whatsapp_business_messaging</b> e <b>whatsapp_business_management</b>.</li>
   <li>Em WhatsApp → Configuração → <b>Webhook</b>: cole a URL e o token de verificação abaixo e assine o campo <b>messages</b>.</li>
   <li>Em <b>Configurações do app › Básico</b>, copie a <b>Chave secreta do app</b> (App secret).</li>
   <li>Cole os quatro dados aqui, toque em <b>Testar conexão</b> e depois em <b>Salvar</b>.</li></ol>
   <div class="hint" style="margin:6px 0 0">A empresa pode começar sem verificar o negócio na Meta, com limite de conversas iniciadas pela empresa e risco de restrição se ficar muito tempo sem verificar.</div></details>
  ${
    sis.webhook || isMaster()
      ? `<div class="card"><b>Webhook (para colar na Meta)</b>
   ${
     isMaster()
       ? `<label>URL do webhook (Worker)</label><input class="in" id="waHook" value="${esc(sis.webhook || '')}" placeholder="https://….workers.dev/webhook">
   <label>Token de verificação</label><input class="in" id="waVer" value="${esc(sis.verify || '')}" placeholder="texto combinado com o Worker">
   <div class="hint" style="margin:4px 0 0">Só o master vê e altera; vale para todas as empresas.</div>`
       : ''
   }
   ${sis.webhook ? `<div class="kv"><span>URL</span><span><code style="user-select:all;word-break:break-all">${esc(sis.webhook)}</code> <button class="mutlink" onclick="copyText(${esc(JSON.stringify(sis.webhook))})">copiar</button></span></div>` : ''}
   ${sis.verify ? `<div class="kv"><span>Token de verificação</span><span><code style="user-select:all">${esc(sis.verify)}</code> <button class="mutlink" onclick="copyText(${esc(JSON.stringify(sis.verify))})">copiar</button></span></div>` : ''}</div>`
      : ''
  }
  <label>Token permanente (usuário do sistema)</label><input class="in" id="waTok" type="password" autocomplete="off" placeholder="${tem ? 'Salvo: ' + esc(waMask(d.token)) + ' — deixe em branco para manter' : 'EAA…'}">
  <label>Chave secreta do app (App secret)</label><input class="in" id="waSec" type="password" autocomplete="off" placeholder="${d.appSecret ? 'Salva: ' + esc(waMask(d.appSecret)) + ' — deixe em branco para manter' : 'Configurações do app › Básico › Chave secreta do app'}">
  <div class="hint" style="margin:4px 2px 0">O robô usa essa chave para conferir que as mensagens vêm mesmo da Meta.</div>
  <div class="row"><div><label>ID do número</label><input class="in" id="waPh" inputmode="numeric" value="${esc(d.phoneId || '')}" placeholder="Ex: 1234567890123456"></div>
   <div><label>ID da conta (WABA)</label><input class="in" id="waWb" inputmode="numeric" value="${esc(d.wabaId || '')}" placeholder="Ex: 1098765432109876"></div></div>
  <div id="waRes"></div>
  <div class="btns"><button class="btn sec" onclick="waTestarUi()">🔌 Testar conexão</button><button class="btn" onclick="waSalvar()">${ic('check')}Salvar</button></div>
  <div class="btns">${tem ? `<button class="btn sec" style="color:var(--bad)" onclick="waRemover()">Remover conexão</button>` : ''}<button class="btn sec" onclick="abrirBot()">Voltar ao robô</button></div>`
  );
}
function waForm() {
  const e = empAtual,
    d = waCache[e] || {};
  return {
    token: val('waTok') || d.token || '',
    appSecret: val('waSec') || d.appSecret || '',
    phoneId: waNum(val('waPh')),
    wabaId: waNum(val('waWb'))
  };
}
function waValida(f) {
  if (!f.token) {
    toast('Cole o token permanente');
    return false;
  }
  if (f.token.length < 40 || /\s/.test(f.token)) {
    toast('Token inválido: copie o token inteiro, sem espaços');
    return false;
  }
  if (f.appSecret && !/^[0-9a-f]{32}$/i.test(f.appSecret)) {
    toast('Chave secreta do app inválida (32 letras/números)');
    return false;
  }
  if (!/^\d{8,20}$/.test(f.phoneId)) {
    toast('ID do número inválido (só números)');
    return false;
  }
  if (!/^\d{8,20}$/.test(f.wabaId)) {
    toast('ID da conta inválido (só números)');
    return false;
  }
  if (f.phoneId === f.wabaId) {
    toast('O ID do número e o ID da conta são diferentes: confira');
    return false;
  }
  return true;
}
async function waGraph(path, token) {
  const r = await fetch(WA_GRAPH + path, { headers: { Authorization: 'Bearer ' + token } });
  let j = {};
  try {
    j = await r.json();
  } catch (_) {}
  if (!r.ok || j.error) {
    const er = j.error || {};
    throw new Error(waErro(er, r.status));
  }
  return j;
}
function waErro(er, st) {
  const c = er.code;
  if (c === 190) return 'Token inválido ou expirado. Gere um token sem validade no usuário do sistema.';
  if (c === 100 && /does not exist|Unsupported get/i.test(er.message || ''))
    return 'ID não encontrado ou o token não tem acesso a ele.';
  if (c === 10 || c === 200)
    return 'O token não tem permissão (marque whatsapp_business_messaging e whatsapp_business_management).';
  return (er.message || 'Erro ' + st) + (c ? ` (código ${c})` : '');
}
async function waTestar(f) {
  try {
    const n = await waGraph(`/${f.phoneId}?fields=display_phone_number,verified_name,quality_rating`, f.token);
    let naConta = null;
    try {
      const l = await waGraph(`/${f.wabaId}/phone_numbers?fields=id&limit=100`, f.token);
      naConta = (l.data || []).some(x => String(x.id) === f.phoneId);
    } catch (x) {
      naConta = x.message;
    }
    if (naConta !== true)
      return {
        ok: false,
        erro:
          naConta === false
            ? 'O número não pertence a essa conta (WABA). Confira o ID da conta.'
            : 'Conta (WABA): ' + naConta
      };
    return {
      ok: true,
      numero: n.display_phone_number || '',
      nome: n.verified_name || '',
      qualidade: n.quality_rating || ''
    };
  } catch (x) {
    return { ok: false, erro: navigator.onLine ? x.message || 'Falha na conexão' : 'Sem internet' };
  }
}
function waResHtml(r) {
  return r.ok
    ? `<div class="card" style="border-left:4px solid #128c4a"><b>✅ Conexão OK</b><div class="kv"><span>Número</span><span>${esc(r.numero)}</span></div>${r.nome ? `<div class="kv"><span>Nome</span><span>${esc(r.nome)}</span></div>` : ''}${r.qualidade ? `<div class="kv"><span>Qualidade</span><span>${esc(r.qualidade)}</span></div>` : ''}</div>`
    : `<div class="card" style="border-left:4px solid var(--bad)"><b style="color:var(--bad)">Falha no teste</b><div class="hint" style="margin:4px 0 0">${esc(r.erro)}</div></div>`;
}
async function waTestarUi() {
  const f = waForm();
  if (!waValida(f)) return;
  $('waRes').innerHTML = '<div class="hint">Testando…</div>';
  const r = await waTestar(f);
  if ($('waRes')) $('waRes').innerHTML = waResHtml(r);
  return r;
}
async function waSalvar() {
  if (!podeBot()) return;
  const e = empAtual,
    f = waForm();
  if (!waValida(f)) return;
  if (isMaster() && $('waHook')) {
    const h = val('waHook'),
      v = val('waVer');
    const s0 = await waSisLer();
    if (h !== (s0.webhook || '') || v !== (s0.verify || '')) {
      if (h && !/^https:\/\//i.test(h)) {
        toast('A URL do webhook deve começar com https://');
        return;
      }
      try {
        await FBM.setDoc(
          dref('sistema/whatsapp'),
          { webhook: h, verify: v, atualizado: Date.now(), por: st.user.nome || '' },
          { merge: true }
        );
      } catch (x) {
        toast('Não foi possível salvar o webhook: ' + (x.code || x.message));
        return;
      }
    }
  }
  $('waRes').innerHTML = '<div class="hint">Testando antes de salvar…</div>';
  const r = await waTestar(f);
  if (!$('waRes')) return;
  $('waRes').innerHTML = waResHtml(r);
  const gravar = async () => {
    const doc = {
      empresaId: e,
      ativo: $('waAtivo') ? $('waAtivo').checked : true,
      token: f.token,
      appSecret: f.appSecret,
      phoneId: f.phoneId,
      wabaId: f.wabaId,
      numero: r.ok ? r.numero : (waCache[e] || {}).numero || '',
      nome: r.ok ? r.nome : (waCache[e] || {}).nome || '',
      qualidade: r.ok ? r.qualidade : '',
      testeOk: !!r.ok,
      testadoEm: Date.now(),
      atualizado: Date.now(),
      por: st.user.nome || ''
    };
    try {
      await FBM.setDoc(waRef(e), doc);
      waCache[e] = doc;
      toast(r.ok ? 'Conexão salva' : 'Conexão salva (teste falhou)');
      abrirBot();
    } catch (x) {
      toast(
        'Não foi possível salvar: ' +
          (x.code === 'permission-denied' ? 'sem permissão (licença ou perfil)' : x.code || x.message)
      );
    }
  };
  if (r.ok) gravar();
  else askConfirm('O teste falhou: ' + r.erro + '\n\nSalvar mesmo assim?', gravar, 'Salvar mesmo assim');
}
function waRemover() {
  const e = empAtual;
  askConfirm(
    'Remover a conexão do WhatsApp desta empresa? O robô deixa de responder por este número (o token é apagado do app).',
    async () => {
      try {
        await FBM.deleteDoc(waRef(e));
        waCache[e] = null;
        toast('Conexão removida');
        abrirBot();
      } catch (x) {
        toast('Não foi possível remover: ' + (x.code || x.message));
      }
    },
    'Remover'
  );
}

/* profissional do atendimento no robô: config.bot.profModo perguntar|fixo|auto, profFixo (id do funcionário), profIds[] (vazio = todos) */
function botProfHtml(b) {
  const fs = funcionariosExec(),
    m = b.profModo || 'perguntar',
    ids = Array.isArray(b.profIds) ? b.profIds : [];
  if (!fs.length)
    return `<div class="card" style="margin-top:12px"><b>Profissional do atendimento</b><div class="hint" style="margin:4px 0 0;color:var(--bad)">Nenhum funcionário cadastrado. Cadastre em Clientes › Novo › <b>Funcionário</b> (marcando "Pode executar atendimentos").</div></div>`;
  if (fs.length === 1)
    return `<div class="card" style="margin-top:12px"><b>Profissional do atendimento</b><input type="hidden" id="bPMod" value="perguntar"><input type="hidden" id="bPFix" value="">
   <div class="kv"><span>Profissional</span><span>${esc(fs[0].nome)}</span></div><div class="hint" style="margin:4px 0 0">Só 1 profissional cadastrado: o robô agenda sempre com ele, sem perguntar ao cliente. A escolha aparece quando houver mais de 1 funcionário.</div></div>`;
  return `<div class="card" style="margin-top:12px"><b>Profissional do atendimento</b>
   <label>Quem vai atender</label><select class="in" id="bPMod" onchange="botProfUi()">
    <option value="perguntar" ${m === 'perguntar' ? 'selected' : ''}>Cliente escolhe o profissional</option>
    <option value="fixo" ${m === 'fixo' ? 'selected' : ''}>Profissional fixo (sempre o mesmo)</option>
    <option value="auto" ${m === 'auto' ? 'selected' : ''}>Não perguntar (primeiro disponível)</option></select>
   <div id="bPFixBox"><label>Profissional fixo</label><select class="in" id="bPFix"><option value="">Selecione…</option>${fs.map(f => `<option value="${f.id}" ${b.profFixo === f.id ? 'selected' : ''}>${esc(f.nome)}${f.cargo ? ' – ' + esc(f.cargo) : ''}</option>`).join('')}</select></div>
   <div id="bPIdsBox"><label>Profissionais que atendem pelo robô</label>${fs.map(f => `<label class="check" style="margin:4px 0"><input type="checkbox" class="bPIds" value="${f.id}" ${!ids.length || ids.includes(f.id) ? 'checked' : ''}> ${esc(f.nome)}${f.cargo ? ' <span class="hint" style="margin:0">' + esc(f.cargo) + '</span>' : ''}</label>`).join('')}</div>
   <div class="hint" id="bPHint" style="margin:6px 0 0"></div></div>`;
}
function botProfUi() {
  if (!$('bPMod') || !$('bPFixBox')) return;
  const m = val('bPMod');
  $('bPFixBox').style.display = m === 'fixo' ? '' : 'none';
  $('bPIdsBox').style.display = m === 'fixo' ? 'none' : '';
  $('bPHint').innerHTML =
    m === 'fixo'
      ? 'Todo agendamento pelo WhatsApp vai para esse profissional; o cliente não escolhe.'
      : m === 'auto'
        ? 'O cliente não escolhe: o robô mostra os horários livres e marca com o primeiro profissional disponível.'
        : 'Com 2 ou mais profissionais marcados, o cliente escolhe com quem quer ser atendido (ou "Qualquer profissional"). Com só 1, ele é usado direto.';
}
