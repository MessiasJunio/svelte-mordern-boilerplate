/* ================= NOTIFICAÇÕES ================= */
const NOTIF_PAD = {
  hoje: { on: true, hora: '07:00' },
  atraso: { on: true, intervalo: 30, ate: '20:00' },
  bot: { on: true }
};
const NOTIF_INTERV = [10, 15, 20, 30, 45, 60, 90, 120, 180];
// configuração da empresa (vale para todos os usuários dela); só master e proprietário alteram
const podeCfgNotif = () => isGestor();
function notifCfg(cfg) {
  const c = (cfg || (db && db.config) || {}).notif || {};
  return {
    hoje: Object.assign({}, NOTIF_PAD.hoje, c.hoje),
    atraso: Object.assign({}, NOTIF_PAD.atraso, c.atraso),
    bot: Object.assign({}, NOTIF_PAD.bot, c.bot)
  };
}
function notifSalvarCfg(c) {
  if (!podeCfgNotif()) return false;
  db.config.notif = c;
  save();
  return true;
}
const temPonteNotif = () => !!(window.Android && typeof Android.agendarNotif === 'function');
function notifPermitida() {
  if (temPonteNotif()) {
    try {
      return !!Android.notifOk();
    } catch (e) {
      return false;
    }
  }
  return 'Notification' in window && Notification.permission === 'granted';
}
function notifPedirPermissao() {
  if (temPonteNotif()) {
    try {
      Android.pedirNotif();
    } catch (e) {}
    let n = 0;
    const t = setInterval(() => {
      if (++n > 40 || notifPermitida()) {
        clearInterval(t);
        if ($('sheet').classList.contains('open') && $('nfStatus')) $('nfStatus').innerHTML = notifStatusHtml();
      }
    }, 500);
    return;
  }
  if ('Notification' in window && Notification.requestPermission)
    Notification.requestPermission().then(() => {
      if ($('nfStatus')) $('nfStatus').innerHTML = notifStatusHtml();
    });
}
const temAjustesNotif = () => !!(window.Android && typeof Android.ajustesNotif === 'function');
function notifAbrirAjustes() {
  try {
    Android.ajustesNotif();
  } catch (e) {}
}
function notifStatusHtml() {
  const aj = temAjustesNotif()
    ? `<button class="mutlink" style="margin-top:8px;display:block" onclick="notifAbrirAjustes()">Abrir ajustes de notificação do Android →</button>`
    : '';
  if (window.Android && typeof Android.salvar === 'function' && !temPonteNotif())
    return '<b style="color:var(--warn)">● Esta versão do aplicativo não envia notificações</b><div class="hint" style="margin:4px 0 0">Instale a versão mais recente do MEPRO APP.</div>';
  return notifPermitida()
    ? '<b style="color:var(--ok)">● Notificações permitidas neste aparelho</b>' + aj
    : `<b style="color:var(--warn)">● Notificações bloqueadas neste aparelho</b><div class="hint" style="margin:4px 0 0">Sem a permissão os lembretes não aparecem. Se a janela de permissão não aparecer, libere em "Abrir ajustes de notificação".</div><button class="btn w" style="margin-top:8px" onclick="notifPedirPermissao()">Permitir notificações</button>${aj}`;
}
function notifResumoTxt() {
  if (!st.user) return '';
  const c = notifCfg();
  const p = [];
  if (c.hoje.on) p.push(c.hoje.hora);
  if (c.atraso.on) p.push('atrasos a cada ' + c.atraso.intervalo + ' min');
  if (c.bot.on && recOn('whatsbot')) p.push('robô');
  return p.length
    ? ` <span style="font-weight:400;color:var(--mut);font-size:12.5px">· ${p.join(' · ')}</span>`
    : ' <span style="font-weight:400;color:var(--mut);font-size:12.5px">· desligadas</span>';
}
function nfPrev(m) {
  return `<div class="nfprev"><div class="nfprev-h"><span class="nfprev-ic">m</span>MEPRO APP · agora</div><b>${esc(m.ti)}</b><div>${esc(m.tx).replace(/\n/g, '<br>')}</div></div>`;
}
function nfExemplos() {
  const t0 = today(),
    E = emp(),
    ico = nfIco(E),
    ex = (id, h, nome, tipo, extra) =>
      Object.assign({ id, clienteId: '__' + id, data: t0, hora: h, tipo, status: 'agendado' }, extra || {});
  const cl = [
      { id: '__1', nome: 'Ana Souza' },
      { id: '__2', nome: 'Bruno Lima' },
      { id: '__3', nome: 'Carla Dias' }
    ],
    dd = { clientes: cl.concat(db.clientes || []) },
    sv = db.clientes;
  db.clientes = dd.clientes;
  const tp = ehAcademia(E)
    ? ['Avaliação física', 'Treino', 'Aula']
    : segInfo(E) && segInfo(E).k === 'barbearia'
      ? ['Corte de cabelo', 'Barba', 'Corte + barba']
      : ['Manutenção', 'Instalação', 'Visita técnica'];
  try {
    const ag = new Date();
    ag.setHours(7, 0, 0, 0);
    return {
      hoje: nfHoje([ex(1, '09:00', '', tp[0]), ex(2, '10:30', '', tp[1]), ex(3, '14:00', '', tp[2])], ag.getTime()),
      atraso: nfAtraso([{ a: ex(1, '10:30', '', tp[0], { executor: 'Jr' }), min: 15 }]),
      bot: nfBot(
        [ex(1, '16:00', '', tp[0], { data: addDays(t0, 1), aceito: false, executor: 'Jr' })],
        Object.assign({}, E, { recursos: Object.assign({}, E.recursos) }),
        dd
      ),
      canc: nfBotCanc(
        [ex(2, '10:30', '', tp[1], { data: addDays(t0, 1), executor: 'Jr', motivoCancel: 'Tive um imprevisto' })],
        E,
        dd
      )
    };
  } finally {
    db.clientes = sv;
  }
}
function abrirNotif() {
  const c = notifCfg(),
    ed = podeCfgNotif(),
    dis = ed ? '' : 'disabled',
    X = nfExemplos();
  openSheet(
    '🔔 Notificações',
    `
  <style>.nfprev{margin-top:10px;background:var(--bg,#f4f6f8);border:1px solid var(--line,#e3e7eb);border-radius:14px;padding:9px 11px;font-size:12.5px;line-height:1.4;color:var(--tx)}.nfprev b{display:block;font-size:13px;margin:2px 0}.nfprev-h{font-size:11px;color:var(--mut);display:flex;align-items:center;gap:6px}.nfprev-ic{width:16px;height:16px;border-radius:5px;background:var(--pri,#1565c0);color:#fff;font-weight:800;font-size:10px;display:inline-grid;place-items:center}.nfprev-t{font-size:11px;color:var(--mut);margin-top:8px}</style>
  <div class="card" id="nfStatus" style="font-size:14px">${notifStatusHtml()}</div>
  ${pushCard()}
  ${ed ? '' : `<div class="card" style="font-size:13.5px;color:var(--mut)">🔒 Somente o administrador ou o proprietário da empresa pode alterar estas configurações. Você recebe os avisos conforme definido por eles.</div>`}
  <div class="card nfbox">
    <label class="check" style="color:var(--tx);font-weight:700;font-size:15px;margin:0"><input type="checkbox" id="nfHojeOn" ${c.hoje.on ? 'checked' : ''} ${dis} onchange="notifUi()"> 📅 Atendimentos de hoje</label>
    <div class="hint" style="margin:4px 0 0">Um aviso por dia com a lista dos atendimentos agendados para o dia.</div>
    <div id="nfHojeBox"><label>Horário do aviso</label><input class="in" type="time" id="nfHojeHora" value="${c.hoje.hora}" ${dis}></div>
    <div class="nfprev-t">Prévia:</div>${nfPrev(X.hoje)}
  </div>
  <div class="card nfbox">
    <label class="check" style="color:var(--tx);font-weight:700;font-size:15px;margin:0"><input type="checkbox" id="nfAtrOn" ${c.atraso.on ? 'checked' : ''} ${dis} onchange="notifUi()"> ⏰ Atendimentos atrasados</label>
    <div class="hint" style="margin:4px 0 0">Quando passar o horário de um atendimento de hoje, avisa e repete o aviso no intervalo escolhido até o atendimento ser concluído ou reagendado.</div>
    <div id="nfAtrBox"><div class="row"><div><label>Repetir a cada</label><select class="in" id="nfAtrInt" ${dis}>${NOTIF_INTERV.map(m => `<option value="${m}" ${+c.atraso.intervalo === m ? 'selected' : ''}>${m < 60 ? m + ' min' : m / 60 + (m === 60 ? ' hora' : ' horas').replace('.5', ' e meia')}</option>`).join('')}</select></div>
    <div><label>Avisar até</label><input class="in" type="time" id="nfAtrAte" value="${c.atraso.ate}" ${dis}></div></div>
    <div class="hint" style="margin:6px 0 0">Depois desse horário os lembretes de atraso param até o dia seguinte.</div></div>
    <div class="nfprev-t">Prévia:</div>${nfPrev(X.atraso)}
  </div>
  ${
    recOn('whatsbot')
      ? `<div class="card nfbox">
    <label class="check" style="color:var(--tx);font-weight:700;font-size:15px;margin:0"><input type="checkbox" id="nfBotOn" ${c.bot.on ? 'checked' : ''} ${dis}> 🤖 Agendamentos pelo robô (WhatsApp)</label>
    <div class="hint" style="margin:4px 0 0">Avisa na hora quando um cliente <b>agenda</b> ou <b>cancela</b> pelo robô do WhatsApp${recOn('aceite') ? ' e lembra quando o agendamento aguarda o seu aceite' : ''}. Se o MEPRO APP estava fechado, o aviso aparece assim que ele for aberto.</div>
    <div class="nfprev-t">Prévias:</div>${nfPrev(X.bot)}${nfPrev(X.canc)}
  </div>`
      : ''
  }
  ${ed ? `<div class="btns"><button class="btn full" onclick="salvarNotif()">${ic('check')}Salvar</button></div>` : ''}
  <button class="btn sec w" style="margin-top:8px" onclick="testarNotif()">Enviar notificação de teste</button>
  <div class="hint" style="margin-top:10px">As configurações valem para todos os usuários da empresa ${esc(emp().nome)}${isMaster() ? ' (cada empresa tem a sua; o aparelho avisa sobre a empresa que estiver aberta)' : ''}. Se o celular for reiniciado, abra o MEPRO APP uma vez para reativar os lembretes.</div>`
  );
  notifUi();
}
function notifUi() {
  $('nfHojeBox').style.opacity = $('nfHojeOn').checked ? 1 : 0.45;
  $('nfAtrBox').style.opacity = $('nfAtrOn').checked ? 1 : 0.45;
}
function salvarNotif() {
  if (!podeCfgNotif()) {
    toast('Somente o administrador ou o proprietário pode alterar as notificações');
    return;
  }
  const hh = v => /^\d{2}:\d{2}$/.test(v);
  const c = {
    hoje: { on: $('nfHojeOn').checked, hora: val('nfHojeHora') },
    atraso: { on: $('nfAtrOn').checked, intervalo: +val('nfAtrInt') || 30, ate: val('nfAtrAte') },
    bot: { on: $('nfBotOn') ? $('nfBotOn').checked : notifCfg().bot.on }
  };
  if (c.hoje.on && !hh(c.hoje.hora)) {
    toast('Informe o horário do aviso de hoje');
    return;
  }
  if (c.atraso.on && !hh(c.atraso.ate)) {
    toast('Informe até que horas avisar os atrasos');
    return;
  }
  notifSalvarCfg(c);
  _notifUlt = null;
  notifAgendar();
  closeSheet();
  if ((c.hoje.on || c.atraso.on || c.bot.on) && !notifPermitida()) {
    notifPedirPermissao();
    toast('Permita as notificações para receber os avisos');
  } else {
    toast('Notificações salvas ✓');
    notifAtrasosAgora();
  }
}
function notifMostrarJa(ti, tx, n) {
  if (window.Android && typeof Android.mostrarNotif === 'function') {
    try {
      Android.mostrarNotif(ti, tx, n);
      return true;
    } catch (e) {
      return false;
    }
  }
  if (!temPonteNotif()) {
    _notifWeb.push({ t: Date.now(), n, ti, tx, ja: true });
    return true;
  }
  return false;
}
function testarNotif() {
  if (!notifPermitida()) {
    notifPedirPermissao();
    toast('Permita as notificações e toque em testar de novo');
    return;
  }
  notifMostrarJa(
    '🎉 Tudo certo por aqui!',
    'As notificações do MEPRO APP estão funcionando neste aparelho. Agora é só deixar com a gente 😉',
    9
  )
    ? toast('Notificação de teste enviada')
    : toast('Não foi possível enviar a notificação de teste');
}
function notifAtrasosAgora() {
  // mostra na hora os atrasos de hoje (usado ao salvar a configuração)
  const c = notifCfg();
  if (!c.atraso.on || !st.user || !empAtual) return;
  const at = (db.agendamentos || [])
    .filter(a => a.data === today() && atrasoAgenda(a))
    .sort((a, b) => a.hora.localeCompare(b.hora));
  if (!at.length) return;
  const m = nfAtraso(at.map(a => ({ a, min: Math.max(1, (atrasoAgenda(a) || {}).min || 1) })));
  notifMostrarJa(m.ti, m.tx, 2);
}
/* ---------- notificação PUSH (Firebase Cloud Messaging · navegador / app instalado pelo Chrome) ---------- */
const BOT_URL = 'https://dawn-paper-8818.moretezio.workers.dev';
/* APK novo (android/): push nativo pelo Firebase Messaging; o código vem de Android.pushToken() */
const temPushNativo = () => !!(window.Android && typeof Android.pushToken === 'function');
function pushSuportado() {
  if (temPushNativo()) return true;
  return (
    !(window.Android && typeof Android.salvar === 'function') &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window &&
    location.protocol === 'https:'
  );
}
const pushChave = e => 'meproPush_' + (e || empAtual);
function pushLocal(e) {
  try {
    return JSON.parse(localStorage.getItem(pushChave(e)) || 'null');
  } catch (er) {
    return null;
  }
}
function pushLocalSet(e, v) {
  try {
    v ? localStorage.setItem(pushChave(e), JSON.stringify(v)) : localStorage.removeItem(pushChave(e));
  } catch (er) {}
}
async function pushHash(t) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
  return [...new Uint8Array(b)]
    .slice(0, 16)
    .map(x => x.toString(16).padStart(2, '0'))
    .join('');
}
let FMSG = null; // módulo firebase-messaging (SDK modular), carregado só quando o push é usado
async function pushSDK() {
  if (FMSG) return FMSG;
  try {
    FMSG = await MEPRO.carregarMessaging();
  } catch (e) {
    throw new Error('não foi possível carregar o serviço de push');
  }
  return FMSG;
}
async function pushToken() {
  if (temPushNativo()) {
    for (let i = 0; i < 20; i++) {
      let t = '';
      try {
        t = Android.pushToken() || '';
      } catch (e) {}
      if (t) return t;
      await new Promise(r => setTimeout(r, 500));
    }
    throw new Error('o aplicativo ainda não tem o código de push (confira a internet e tente de novo)');
  }
  await pushSDK();
  const reg = await MEPRO.registrarServiceWorker();
  await navigator.serviceWorker.ready;
  return FMSG.getToken(FMSG.getMessaging(FBAPP), { serviceWorkerRegistration: reg });
}
async function pushAtivar() {
  if (!pushSuportado()) {
    toast('Este aparelho não aceita push. Abra o MEPRO APP pelo Chrome.');
    return;
  }
  const b = $('pushBtn');
  if (b) {
    b.disabled = true;
    b.textContent = 'Ativando…';
  }
  try {
    if (temPushNativo()) {
      if (!notifPermitida()) {
        notifPedirPermissao();
        for (let i = 0; i < 30 && !notifPermitida(); i++) await new Promise(r => setTimeout(r, 500));
      }
      if (!notifPermitida()) throw new Error('permissão de notificação negada. Libere nos ajustes do Android.');
    } else {
      const pm = await Notification.requestPermission();
      if (pm !== 'granted')
        throw new Error(
          'permissão de notificação negada. Libere nas configurações do navegador (cadeado ao lado do endereço).'
        );
    }
    const tk = await pushToken();
    if (!tk) throw new Error('não foi possível gerar o código deste aparelho');
    const id = await pushHash(tk),
      ua = navigator.userAgent,
      disp = /Android/i.test(ua)
        ? 'Android'
        : /iPhone|iPad/i.test(ua)
          ? 'iPhone'
          : /Windows/i.test(ua)
            ? 'Windows'
            : /Mac/i.test(ua)
              ? 'Mac'
              : 'Aparelho';
    await FBM.setDoc(dref(`empresas/${empAtual}/push/${id}`), {
      token: tk,
      usuarioId: st.user.id,
      usuario: st.user.nome || '',
      aparelho: temPushNativo()
        ? 'Android · App'
        : disp +
          ' · ' +
          (/Edg\//.test(ua) ? 'Edge' : /Chrome/.test(ua) ? 'Chrome' : /Firefox/.test(ua) ? 'Firefox' : 'Navegador'),
      atualizado: Date.now()
    });
    pushLocalSet(empAtual, { id, tk, em: Date.now() });
    toast('📲 Push ativado neste aparelho!');
    pushTeste(true);
  } catch (e) {
    console.warn('push', e);
    toast('Não foi possível ativar o push: ' + ((e && e.message) || e));
  }
  pushUi();
}
async function pushDesativar() {
  const L = pushLocal();
  if (L) {
    try {
      await FBM.deleteDoc(dref(`empresas/${empAtual}/push/${L.id}`));
    } catch (e) {}
    if (!temPushNativo())
      try {
        await pushSDK();
        await FMSG.deleteToken(FMSG.getMessaging(FBAPP));
      } catch (e) {}
  }
  pushLocalSet(empAtual, null);
  toast('Push desativado neste aparelho');
  pushUi();
}
async function pushTeste(silencioso) {
  const L = pushLocal();
  if (!L) {
    toast('Ative o push primeiro');
    return;
  }
  try {
    const r = await fetch(BOT_URL + '/push/teste', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ empresa: empAtual, token: L.tk })
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.erro || 'erro ' + r.status);
    if (!silencioso) toast('Push de teste enviado — confira a notificação');
  } catch (e) {
    toast('Falha no push de teste: ' + ((e && e.message) || e));
  }
}
function pushCard() {
  if (!recOn('whatsbot')) return '';
  const L = pushLocal(),
    sup = pushSuportado(),
    ehApk = !!(window.Android && typeof Android.salvar === 'function');
  const corpo = !sup
    ? ehApk
      ? `<div class="hint" style="margin:6px 0 0">O aplicativo instalado pelo APK não recebe push. Para receber com o MEPRO APP <b>fechado</b>, abra <b>meproapp.web.app</b> no Chrome do celular e toque em <b>⋮ → Instalar app</b>; depois ative o push por lá.</div>`
      : '<div class="hint" style="margin:6px 0 0">Este navegador não aceita push. Use o Chrome ou o Edge.</div>'
    : L
      ? `<div style="margin-top:6px"><b style="color:var(--ok)">● Push ativo neste aparelho</b></div><div class="btns" style="margin-top:8px"><button class="btn sec" onclick="pushTeste()">Enviar push de teste</button><button class="btn ghost" onclick="pushDesativar()">Desativar</button></div>`
      : `<button class="btn w" id="pushBtn" style="margin-top:8px" onclick="pushAtivar()">📲 Ativar push neste aparelho</button>`;
  return `<div class="card nfbox" id="pushBox"><div style="font-weight:700;font-size:15px">📲 Notificação push</div><div class="hint" style="margin:4px 0 0">Recebe na hora os agendamentos e cancelamentos feitos pelo robô do WhatsApp, <b>mesmo com o MEPRO APP fechado</b>. Ative em cada celular ou computador que deve tocar.</div>${corpo}</div>`;
}
function pushUi() {
  const b = $('pushBox');
  if (b) b.outerHTML = pushCard();
}
// mantém o código do aparelho atualizado (o navegador pode trocá-lo)
async function pushRenovar() {
  const L = pushLocal();
  if (!L || !pushSuportado() || !FS || !(temPushNativo() ? notifPermitida() : Notification.permission === 'granted'))
    return;
  try {
    const tk = await pushToken();
    if (tk && tk !== L.tk) {
      const id = await pushHash(tk);
      await FBM.deleteDoc(dref(`empresas/${empAtual}/push/${L.id}`)).catch(() => {});
      await FBM.setDoc(dref(`empresas/${empAtual}/push/${id}`), {
        token: tk,
        usuarioId: st.user.id,
        usuario: st.user.nome || '',
        atualizado: Date.now()
      });
      pushLocalSet(empAtual, { id, tk, em: Date.now() });
    }
  } catch (e) {
    console.warn('pushRenovar', e);
  }
}
/* aviso de agendamentos novos feitos pelo robô do WhatsApp (marca por aparelho o último já avisado) */
function notifBot(e, dd) {
  const E = (root.empresas || []).find(x => x.id === e);
  if (!st.user || !E || !recOn('whatsbot', E) || setorEmp(E) !== 'servicos') return;
  try {
    notifBotCanc(e, dd, E);
  } catch (er) {
    console.warn('notifBotCanc', er);
  }
  const k = 'meproBotVisto_' + e;
  let visto = null;
  try {
    visto = +localStorage.getItem(k) || null;
  } catch (er) {}
  const novos = (dd.agendamentos || []).filter(
    a => a.origem === 'whatsapp' && a.status === 'agendado' && +a.criado > 0
  );
  const maior = novos.reduce((m, a) => Math.max(m, +a.criado), visto || 0);
  if (visto === null) visto = Date.now() - 24 * 3600000; // 1º uso neste aparelho: avisa só os das últimas 24 h
  const l = novos.filter(a => +a.criado > visto).sort((a, b) => a.criado - b.criado);
  if (!l.length) return;
  try {
    localStorage.setItem(k, String(maior));
  } catch (er) {}
  if (!notifCfg(dd.config).bot.on) return;
  if (document.hidden && pushLocal(e)) return; // o push já avisa
  const m = nfBot(l, E, dd);
  notifMostrarJa(m.ti, m.tx, 3);
}
function notifBotCanc(e, dd, E) {
  // cliente cancelou pelo robô
  const k = 'meproBotCanc_' + e;
  let visto = null;
  try {
    visto = +localStorage.getItem(k) || null;
  } catch (er) {}
  const cs = (dd.agendamentos || []).filter(
    a => a.origem === 'whatsapp' && a.status === 'cancelado' && a.canceladoPor === 'cliente' && +a.canceladoEm > 0
  );
  const maior = cs.reduce((m, a) => Math.max(m, +a.canceladoEm), visto || 0);
  if (visto === null) visto = Date.now() - 24 * 3600000;
  const l = cs.filter(a => +a.canceladoEm > visto).sort((a, b) => a.canceladoEm - b.canceladoEm);
  if (!l.length) return;
  try {
    localStorage.setItem(k, String(maior));
  } catch (er) {}
  if (!notifCfg(dd.config).bot.on || (document.hidden && pushLocal(e))) return;
  const m = nfBotCanc(l, E, dd);
  notifMostrarJa(m.ti, m.tx, 4);
}
/* ---- textos das notificações (curtos, com emoji e uma ação clara) ---- */
const nfRelogio = hm => {
  const h = +String(hm || '').slice(0, 2);
  return isNaN(h) ? '🕘' : String.fromCodePoint(0x1f550 + ((h % 12 || 12) - 1));
};
const nfSaud = t => {
  const h = new Date(t).getHours();
  return h < 12 ? '☀️ Bom dia!' : h < 18 ? '🌤️ Boa tarde!' : '🌙 Boa noite!';
};
const nfIco = E => {
  const g = segInfo(E || emp());
  return g && g.ico ? g.ico : '🛠️';
};
const nfPrim = n =>
  String(n || '')
    .trim()
    .split(/\s+/)[0] || 'Cliente';
function nfCli(a, dd) {
  const c = ((dd || db).clientes || []).find(x => x.id === a.clienteId);
  return c ? c.nome : '';
}
const nfLista = (l, f, max) =>
  l.slice(0, max).map(f).join('\n') + (l.length > max ? `\n➕ e mais ${l.length - max}` : '');
function nfHoje(l, t) {
  const n = l.length,
    p = l[0],
    cp = nfCli(p);
  return {
    ti: `${nfSaud(t)} Hoje ${n > 1 ? 'tem ' + n + ' atendimentos' : 'tem 1 atendimento'} 📅`,
    tx:
      nfLista(
        l,
        a =>
          `${nfRelogio(a.hora)} ${a.hora || '--:--'} · ${nfPrim(nfCli(a)) || 'Cliente'}${a.tipo ? ' – ' + a.tipo : ''}`,
        6
      ) +
      (n > 1
        ? `\n🚀 Começa às ${p.hora || '--:--'}${cp ? ' com ' + nfPrim(cp) : ''}. Bom trabalho!`
        : '\n🚀 Bom trabalho!')
  };
}
function nfAtraso(at) {
  // at: [{a, min}]
  if (at.length === 1) {
    const { a, min } = at[0],
      c = nfCli(a);
    return {
      ti: `⏰ Atrasado há ${textoAtraso({ min })}: ${a.hora} · ${c ? nfPrim(c) : 'cliente'}`,
      tx: `${nfIco()} ${a.tipo || 'Atendimento'}${a.executor ? ' com ' + a.executor : ''}\n✅ Já atendeu? Conclua ou reagende no MEPRO APP para manter a agenda em dia.`
    };
  }
  return {
    ti: `⏰ ${at.length} atendimentos atrasados`,
    tx:
      nfLista(at, x => `• ${x.a.hora} ${nfPrim(nfCli(x.a)) || 'Cliente'} – há ${textoAtraso({ min: x.min })}`, 6) +
      '\n👉 Conclua ou reagende no MEPRO APP.'
  };
}
function nfBot(l, E, dd) {
  const pend = l.filter(a => a.aceito === false && recOn('aceite', E)).length,
    ico = nfIco(E),
    nomeE = (root.empresas || []).length > 1 ? ` (${E.nome})` : '';
  if (l.length === 1) {
    const a = l[0],
      c = nfCli(a, dd);
    return {
      ti: `📲 ${c ? nfPrim(c) : 'Um cliente'} agendou pelo WhatsApp!${nomeE}`,
      tx:
        `${ico} ${a.tipo || 'Atendimento'} · 📅 ${dayLabel(a.data)}, ${a.hora || '--:--'}${a.executor ? ' · com ' + a.executor : ''}\n` +
        (pend ? '👉 Toque para abrir e aceitar o horário.' : '✅ Já está confirmado na agenda.')
    };
  }
  return {
    ti: `📲 ${l.length} novos agendamentos pelo WhatsApp!${nomeE}`,
    tx:
      nfLista(
        l,
        a =>
          `• ${nfPrim(nfCli(a, dd)) || 'Cliente'} – ${a.tipo || 'Atendimento'} · ${dayLabel(a.data)} ${a.hora || ''}`,
        5
      ) +
      (pend
        ? `\n👉 ${pend > 1 ? pend + ' aguardam' : '1 aguarda'} o seu aceite no MEPRO APP.`
        : '\n✅ Todos já confirmados na agenda.')
  };
}
function nfBotCanc(l, E, dd) {
  const ico = nfIco(E),
    nomeE = (root.empresas || []).length > 1 ? ` (${E.nome})` : '';
  if (l.length === 1) {
    const a = l[0],
      c = nfCli(a, dd);
    return {
      ti: `❌ ${c ? nfPrim(c) : 'Um cliente'} cancelou pelo WhatsApp${nomeE}`,
      tx: `${ico} ${a.tipo || 'Atendimento'} · 📅 ${dayLabel(a.data)}, ${a.hora || '--:--'}${a.executor ? ' · com ' + a.executor : ''}${a.motivoCancel ? '\n💬 Motivo: ' + a.motivoCancel : ''}\n🗓️ O horário ficou livre na agenda.`
    };
  }
  return {
    ti: `❌ ${l.length} cancelamentos pelo WhatsApp${nomeE}`,
    tx:
      nfLista(
        l,
        a =>
          `• ${nfPrim(nfCli(a, dd)) || 'Cliente'} – ${a.tipo || 'Atendimento'} · ${dayLabel(a.data)} ${a.hora || ''}${a.motivoCancel ? ' (💬 ' + a.motivoCancel + ')' : ''}`,
        5
      ) + '\n🗓️ Os horários ficaram livres na agenda.'
  };
}
function msHora(data, hm) {
  const [y, mo, d] = data.split('-').map(Number),
    [h, m] = hm.split(':').map(Number);
  return new Date(y, mo - 1, d, h, m, 0, 0).getTime();
}
function linhaAg(a) {
  const c = cli(a.clienteId);
  return `${a.hora || '--:--'} · ${c ? c.nome : '(cliente)'}${a.tipo ? ' – ' + a.tipo : ''}`;
}
function notifPlano() {
  if (!st.user || !empAtual || !acessoLiberado() || setorEmp(emp()) !== 'servicos') return [];
  const c = notifCfg(),
    agora = Date.now() - 3000,
    t0 = today(),
    out = []; // alarmes exatos: basta estar no futuro
  const ags = (db.agendamentos || []).filter(
    a => a.status === 'agendado' && !(a.osId && osSit(db.servicos.find(x => x.id === a.osId)) === 'andamento')
  );
  if (c.hoje.on)
    for (let i = 0; i < 7; i++) {
      const d = addDays(t0, i),
        t = msHora(d, c.hoje.hora);
      if (t <= agora + 5000) continue;
      const l = ags.filter(a => a.data === d).sort((a, b) => (a.hora || '').localeCompare(b.hora || ''));
      if (!l.length) continue; /*hoje*/
      const m = nfHoje(l, t);
      out.push({ t, n: 1, ti: m.ti + (root.empresas.length > 1 ? ' · ' + emp().nome : ''), tx: m.tx });
    }
  if (c.atraso.on) {
    const X = Math.max(5, +c.atraso.intervalo || 30) * 60000;
    for (let i = 0; i < 2; i++) {
      const d = addDays(t0, i),
        fim = msHora(d, c.atraso.ate);
      const l = ags
        .filter(a => a.data === d && a.hora)
        .map(a => ({ a, L: msHora(d, a.hora) + 60000 }))
        .filter(x => x.L <= fim);
      // um aviso a cada intervalo; quando outro atendimento atrasa, avisa na hora e o intervalo recomeça
      const Ls = [...new Set(l.map(x => x.L))].sort((a, b) => a - b),
        ts = [];
      for (let t = Ls[0]; Ls.length && t <= fim;) {
        ts.push(t);
        const nx = Ls.find(v => v > t + 1000);
        t = Math.min(t + X, nx === undefined ? Infinity : nx);
      }
      for (const t of ts) {
        if (t <= agora + 5000) continue;
        const at = l.filter(x => x.L <= t + 1000).sort((a, b) => a.L - b.L);
        if (!at.length) continue;
        const m = nfAtraso(at.map(x => ({ a: x.a, min: Math.max(1, Math.round((t - x.L) / 60000) + 1) })));
        out.push({ t, n: 2, ti: m.ti, tx: m.tx });
      }
    }
  }
  return out.sort((a, b) => a.t - b.t).slice(0, 60);
}
let _notifT = null,
  _notifUlt = null,
  _notifWeb = [];
function notifDeb() {
  clearTimeout(_notifT);
  _notifT = setTimeout(notifAgendar, 1500);
}
function notifAgendar() {
  let plano = [];
  try {
    plano = notifPlano();
  } catch (e) {
    console.warn('notif', e);
  }
  const js = JSON.stringify(plano);
  const semAtraso = !(st.user && empAtual) || !(db.agendamentos || []).some(a => a.data === today() && atrasoAgenda(a));
  if (temPonteNotif()) {
    if (js !== _notifUlt) {
      try {
        Android.agendarNotif(js);
        _notifUlt = js;
      } catch (e) {
        console.warn('notif', e);
      }
    }
    if (semAtraso) {
      try {
        Android.cancelarNotif(2);
      } catch (e) {}
    }
  } else {
    _notifWeb = _notifWeb.filter(x => x.ja).concat(plano);
    _notifUlt = js;
  }
}
// sem a ponte Android (navegador): dispara enquanto o app estiver aberto
setInterval(() => {
  if (temPonteNotif() || !_notifWeb.length) return;
  const ag = Date.now();
  const v = _notifWeb.filter(x => x.t <= ag);
  if (!v.length) return;
  _notifWeb = _notifWeb.filter(x => x.t > ag);
  const x = v[v.length - 1];
  window._notifMostradas = (window._notifMostradas || []).concat(v);
  try {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(x.ti, { body: x.tx, tag: 'climapro' + x.n });
      return;
    }
  } catch (e) {}
  toast(x.ti);
}, 5000);
setInterval(() => {
  _notifUlt = null;
  notifAgendar();
}, 10 * 60000);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) notifDeb();
});
