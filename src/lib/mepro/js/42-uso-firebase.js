/* ================= USO DO FIREBASE (monitor de cota do plano) =================
   Cada aparelho (web/APK) conta leituras/gravações/exclusões feitas pelo app e soma em uso/{AAAA-MM-DD} (dia do Pacífico = dia da cota).
   Master vê no Painel administrativo, com limites em sistema/usoCfg e alertas (% do limite e projeção do dia). */
const USO_PADRAO = { plano: 'spark', r: 50000, w: 20000, d: 20000, a1: 70, a2: 90 };
const USO_LBL = { r: 'Leituras', w: 'Gravações', d: 'Exclusões' };
const USO_CONSOLE = 'https://console.firebase.google.com/project/' + FB_CONFIG.projectId + '/usage';
const uso = { p: { r: 0, w: 0, d: 0, emp: {} }, cfg: null, hoje: null, hist: null, nivel: 0, orig: null, timer: null };
function usoDia(t) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(t || new Date());
}
function usoFracDia() {
  const p = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles',
    hour: 'numeric',
    minute: 'numeric',
    hourCycle: 'h23'
  }).formatToParts(new Date());
  const g = k => +((p.find(x => x.type === k) || {}).value || 0);
  return Math.max((g('hour') * 60 + g('minute')) / 1440, 0.01);
}
function usoReset() {
  const f = usoFracDia(),
    ms = Date.now() + (1 - f) * 864e5;
  return new Date(ms).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}
function usoAdd(k, n) {
  if (!n) return;
  uso.p[k] += n;
  const e = empAtual || '_';
  const m = uso.p.emp[e] || (uso.p.emp[e] = { r: 0, w: 0, d: 0 });
  m[k] += n;
}
function usoCarregarPend() {
  try {
    const s = JSON.parse(localStorage.getItem('mepro_uso') || 'null');
    if (s && s.r != null) uso.p = Object.assign({ r: 0, w: 0, d: 0, emp: {} }, s);
  } catch (e) {}
}
function usoSalvarPend() {
  try {
    localStorage.setItem('mepro_uso', JSON.stringify(Object.assign({ dia: uso.p.dia || usoDia() }, uso.p)));
  } catch (e) {}
}
/* chamado em iniciarMepro (35): envolve as funções do SDK para contar as operações */
function usoInstrumentar(F) {
  if (uso.orig) return;
  const O = (uso.orig = {
    setDoc: F.setDoc,
    updateDoc: F.updateDoc,
    deleteDoc: F.deleteDoc,
    getDoc: F.getDoc,
    getDocs: F.getDocs,
    onSnapshot: F.onSnapshot,
    writeBatch: F.writeBatch,
    runTransaction: F.runTransaction
  });
  usoCarregarPend();
  if (!uso.p.dia) uso.p.dia = usoDia();
  F.setDoc = (...a) => {
    usoAdd('w', 1);
    return O.setDoc(...a);
  };
  F.updateDoc = (...a) => {
    usoAdd('w', 1);
    return O.updateDoc(...a);
  };
  F.deleteDoc = (...a) => {
    usoAdd('d', 1);
    return O.deleteDoc(...a);
  };
  F.getDoc = (...a) =>
    O.getDoc(...a).then(s => {
      if (!s.metadata || !s.metadata.fromCache) usoAdd('r', 1);
      return s;
    });
  F.getDocs = (...a) =>
    O.getDocs(...a).then(s => {
      if (!s.metadata || !s.metadata.fromCache) usoAdd('r', Math.max(1, s.size || 0));
      return s;
    });
  F.writeBatch = (...a) => {
    const b = O.writeBatch(...a),
      bs = b.set.bind(b),
      bu = b.update.bind(b),
      bd = b.delete.bind(b);
    b.set = (...x) => {
      usoAdd('w', 1);
      return bs(...x);
    };
    b.update = (...x) => {
      usoAdd('w', 1);
      return bu(...x);
    };
    b.delete = (...x) => {
      usoAdd('d', 1);
      return bd(...x);
    };
    return b;
  };
  F.runTransaction = (fs, fn, ...r) =>
    O.runTransaction(
      fs,
      tr => {
        usoAdd('r', 1);
        const g = tr.get.bind(tr),
          s = tr.set.bind(tr),
          u = tr.update.bind(tr);
        tr.get = (...x) => {
          usoAdd('r', 1);
          return g(...x);
        };
        tr.set = (...x) => {
          usoAdd('w', 1);
          return s(...x);
        };
        tr.update = (...x) => {
          usoAdd('w', 1);
          return u(...x);
        };
        return fn(tr);
      },
      ...r
    );
  F.onSnapshot = (ref, ...a) => {
    const i = a.findIndex(x => typeof x === 'function');
    if (i < 0) return O.onSnapshot(ref, ...a);
    const fn = a[i];
    let serv = false;
    a[i] = s => {
      try {
        const m = s.metadata || {};
        if (!m.fromCache && !m.hasPendingWrites) {
          if (typeof s.docChanges === 'function') {
            usoAdd('r', serv ? s.docChanges().length : Math.max(1, s.size || 0));
          } else usoAdd('r', 1);
          serv = true;
        }
      } catch (e) {}
      return fn(s);
    };
    return O.onSnapshot(ref, ...a);
  };
  clearInterval(uso.timer);
  uso.timer = setInterval(() => {
    usoEnviar();
    usoChecar();
  }, 3 * 60e3);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') usoEnviar();
  });
  window.addEventListener('online', () => setTimeout(usoEnviar, 3000));
  setTimeout(usoChecar, 25e3);
}
/* soma os contadores pendentes no doc do dia (1 gravação a cada 3 min, só se houve uso) */
let _usoEnv = false;
async function usoEnviar() {
  const P = uso.p;
  if (_usoEnv || !uso.orig || !FS || !AUTH || !AUTH.currentUser || !navigator.onLine) return;
  if (!(P.r + P.w + P.d)) {
    if (P.dia !== usoDia()) {
      P.dia = usoDia();
      usoSalvarPend();
    }
    return;
  }
  _usoEnv = true;
  const dia = P.dia || usoDia(),
    inc = FBM.increment,
    env = { r: P.r, w: P.w, d: P.d, emp: P.emp };
  uso.p = { r: 0, w: 0, d: 0, emp: {}, dia: usoDia() };
  usoSalvarPend();
  const emp = {};
  Object.entries(env.emp).forEach(([e, m]) => {
    if (m.r + m.w + m.d) emp[e] = { r: inc(m.r), w: inc(m.w), d: inc(m.d) };
  });
  try {
    await uso.orig.setDoc(
      dref('uso/' + dia),
      { r: inc(env.r), w: inc(env.w + 1), d: inc(env.d), at: Date.now(), emp },
      { merge: true }
    );
  } catch (e) {
    console.warn('uso', e.code || e);
    if (e && e.code !== 'permission-denied') {
      ['r', 'w', 'd'].forEach(k => (uso.p[k] += env[k]));
      Object.entries(env.emp).forEach(([e2, m]) => {
        const t = uso.p.emp[e2] || (uso.p.emp[e2] = { r: 0, w: 0, d: 0 });
        ['r', 'w', 'd'].forEach(k => (t[k] += m[k]));
      });
      usoSalvarPend();
    }
  } finally {
    _usoEnv = false;
  }
}
window.addEventListener('pagehide', usoSalvarPend);
function usoCfg() {
  return Object.assign({}, USO_PADRAO, uso.cfg || {});
}
async function usoLerCfg() {
  try {
    const s = await FBM.getDoc(dref('sistema/usoCfg'));
    uso.cfg = s.exists() ? s.data() : {};
  } catch (e) {
    uso.cfg = uso.cfg || {};
  }
}
/* números do dia: % de cada métrica e projeção até o reset da cota */
function usoCalc(h) {
  const C = usoCfg(),
    f = usoFracDia(),
    o = {};
  ['r', 'w', 'd'].forEach(k => {
    const v = +(h && h[k]) || 0,
      lim = +C[k] || 1;
    o[k] = { v, lim, pct: (v / lim) * 100, proj: (v / f / lim) * 100 };
  });
  o.max = Math.max(o.r.pct, o.w.pct, o.d.pct);
  o.projMax = Math.max(o.r.proj, o.w.proj, o.d.proj);
  o.nivel = o.max >= 100 ? 3 : o.max >= C.a2 ? 2 : o.max >= C.a1 || (usoFracDia() > 0.25 && o.projMax >= 100) ? 1 : 0;
  return o;
}
/* master: confere a cada 3 min (no máx. 1 leitura a cada 10 min) e avisa quando sobe de nível */
let _usoChk = 0;
async function usoChecar(forcar) {
  if (!st.user || !st.user.master || !FBM || !FS) return;
  if (!forcar && Date.now() - _usoChk < 10 * 60e3) return;
  _usoChk = Date.now();
  if (!uso.cfg) await usoLerCfg();
  try {
    await usoEnviar();
    const s = await FBM.getDoc(dref('uso/' + usoDia()));
    uso.hoje = s.exists() ? s.data() : {};
  } catch (e) {
    console.warn('uso', e.code || e);
    return;
  }
  const c = usoCalc(uso.hoje);
  uso.nivel = c.nivel;
  const chave = 'mepro_usoAv',
    dia = usoDia();
  let ant = 0;
  try {
    const a = JSON.parse(localStorage.getItem(chave) || '{}');
    if (a.dia === dia) ant = a.n || 0;
  } catch (e) {}
  if (c.nivel > ant) {
    try {
      localStorage.setItem(chave, JSON.stringify({ dia, n: c.nivel }));
    } catch (e) {}
    const msg =
      c.nivel === 3
        ? `Limite do Firebase atingido hoje (${Math.round(c.max)}%). O app pode parar de sincronizar até ${usoReset()}.`
        : c.nivel === 2
          ? `Uso do Firebase em ${Math.round(c.max)}% do limite diário.`
          : c.max >= usoCfg().a1
            ? `Uso do Firebase em ${Math.round(c.max)}% do limite diário.`
            : `No ritmo atual, o uso do Firebase deve passar do limite hoje (projeção ${Math.round(c.projMax)}%).`;
    toast('⚠️ ' + msg);
    try {
      if ('Notification' in window && Notification.permission === 'granted')
        new Notification('MEPRO APP · Uso do Firebase', { body: msg, tag: 'mepro-uso' });
    } catch (e) {}
    if ($('admBody')) admRender();
  }
  if ($('usoBody')) usoRender();
}
const usoN = n => Math.round(n).toLocaleString('pt-BR');
const usoCor = p =>
  p >= 100
    ? 'var(--err,#c62828)'
    : p >= usoCfg().a2
      ? '#e65100'
      : p >= usoCfg().a1
        ? 'var(--warn,#f9a825)'
        : 'var(--ok,#2e7d32)';
function usoBarra(p) {
  return `<div style="height:8px;border-radius:5px;background:rgba(0,0,0,.08);overflow:hidden;margin:5px 0 3px"><div style="height:100%;width:${Math.min(100, p).toFixed(1)}%;background:${usoCor(p)}"></div></div>`;
}
/* linha-resumo no Painel administrativo (29) */
function usoResumoHtml() {
  if (!isMaster()) return '';
  const h = uso.hoje;
  if (!h) {
    setTimeout(() => usoChecar(true), 300);
    return `<div class="card" style="margin:0 0 8px;cursor:pointer" onclick="abrirUsoFirebase()">📈 <b>Uso do Firebase</b> <span class="hint">· carregando…</span></div>`;
  }
  const c = usoCalc(h),
    cor = usoCor(c.max);
  return `<div class="card" style="margin:0 0 8px;cursor:pointer;${c.nivel ? `border-left:4px solid ${cor}` : ''}" onclick="abrirUsoFirebase()"><div style="display:flex;justify-content:space-between;gap:8px"><b>📈 Uso do Firebase hoje</b><b style="color:${cor}">${Math.round(c.max)}%${c.nivel ? ' ⚠️' : ''}</b></div>
    <div class="hint">Leituras ${Math.round(c.r.pct)}% · Gravações ${Math.round(c.w.pct)}% · Exclusões ${Math.round(c.d.pct)}% · projeção ${Math.round(c.projMax)}%</div>${usoBarra(c.max)}</div>`;
}
function abrirUsoFirebase() {
  if (!soMaster()) return;
  openSheet(
    '📈 Uso do Firebase',
    `<div class="hint" style="margin:-4px 2px 10px">Estimativa do consumo do plano do Firebase (Firestore), somada por todos os aparelhos com o app. A cota diária zera à meia-noite do Pacífico (aqui: ${usoReset()}).</div><div id="usoBody">${carregando('Carregando uso…')}</div>`
  );
  usoCarregarTela();
}
async function usoCarregarTela() {
  await usoLerCfg();
  await usoChecar(true);
  try {
    const s = await FBM.getDocs(FBM.query(cref('uso'), FBM.orderBy(FBM.documentId(), 'desc'), FBM.limit(30)));
    uso.hist = s.docs.map(d => Object.assign({}, d.data(), { id: d.id }));
  } catch (e) {
    uso.hist = [];
    console.warn('uso hist', e.code || e);
  }
  usoRender();
}
function usoRender() {
  const b = $('usoBody');
  if (!b) return;
  const C = usoCfg(),
    c = usoCalc(uso.hoje || {});
  let h = '';
  if (c.nivel)
    h += `<div class="card" style="margin-top:0;border-left:4px solid ${usoCor(c.max)}"><b>⚠️ ${c.nivel === 3 ? 'Limite diário atingido' : c.nivel === 2 ? 'Uso alto' : 'Atenção ao consumo'}</b><div class="hint">${c.nivel === 3 ? `No plano gratuito o Firebase bloqueia novas operações até ${usoReset()}. Os aparelhos continuam salvando localmente e sincronizam depois.` : `Maior uso: ${Math.round(c.max)}% · projeção para o fim do dia: ${Math.round(c.projMax)}%.`}</div></div>`;
  h += `<div class="card" style="margin-top:0">${['r', 'w', 'd']
    .map(k => {
      const x = c[k];
      return `<div style="margin:4px 0 10px"><div style="display:flex;justify-content:space-between"><b>${USO_LBL[k]}</b><span><b style="color:${usoCor(x.pct)}">${x.pct.toFixed(1)}%</b></span></div>${usoBarra(x.pct)}<div class="hint">${usoN(x.v)} de ${usoN(x.lim)} por dia · projeção ${usoN((x.proj * x.lim) / 100)} (${Math.round(x.proj)}%)</div></div>`;
    })
    .join('')}
    <div class="hint">Plano: <b>${C.plano === 'blaze' ? 'Blaze (pago)' : 'Spark (gratuito)'}</b> · atualizado ${uso.hoje && uso.hoje.at ? new Date(uso.hoje.at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '—'}</div></div>`;
  const em = Object.entries((uso.hoje && uso.hoje.emp) || {})
    .map(([id, m]) => ({ id, m, t: (+m.r || 0) + (+m.w || 0) + (+m.d || 0) }))
    .sort((a, b2) => b2.t - a.t)
    .slice(0, 8);
  if (em.length)
    h += `<div class="card"><b>Quem mais consumiu hoje</b>${em
      .map(x => {
        const e = root.empresas.find(y => y.id === x.id);
        return `<div style="display:flex;justify-content:space-between;gap:8px;margin-top:6px"><span>${esc(x.id === '_' ? '(sem empresa / login)' : e ? e.nome : x.id)}</span><span class="hint" style="white-space:nowrap">${usoN(+x.m.r || 0)} L · ${usoN(+x.m.w || 0)} G · ${usoN(+x.m.d || 0)} E</span></div>`;
      })
      .join('')}</div>`;
  const H = uso.hist || [];
  if (H.length) {
    const mx = Math.max(1, ...H.map(d => Math.max((+d.r || 0) / C.r, (+d.w || 0) / C.w, (+d.d || 0) / C.d) * 100));
    h += `<div class="card"><b>Últimos ${H.length} dias</b><div class="hint">maior % do dia entre leituras, gravações e exclusões</div>${H.map(
      d => {
        const p = Math.max((+d.r || 0) / C.r, (+d.w || 0) / C.w, (+d.d || 0) / C.d) * 100;
        return `<div style="display:grid;grid-template-columns:52px 1fr 44px;gap:6px;align-items:center;margin-top:5px;font-size:.85em"><span>${d.id.slice(8, 10)}/${d.id.slice(5, 7)}</span><div style="height:7px;border-radius:4px;background:rgba(0,0,0,.08)"><div style="height:100%;border-radius:4px;width:${Math.min(100, (p / Math.max(mx, 100)) * 100).toFixed(1)}%;background:${usoCor(p)}"></div></div><b style="text-align:right;color:${usoCor(p)}">${Math.round(p)}%</b></div>`;
      }
    ).join('')}</div>`;
  }
  h += `<div class="card"><b>Limites e alertas</b>
    <label class="lbl">Plano</label><select class="in" id="usoPl" onchange="usoPlano(this.value)"><option value="spark" ${C.plano !== 'blaze' ? 'selected' : ''}>Spark (gratuito)</option><option value="blaze" ${C.plano === 'blaze' ? 'selected' : ''}>Blaze (pago) – limites = cota grátis / orçamento</option></select>
    <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px">${['r', 'w', 'd'].map(k => `<div><label class="lbl">${USO_LBL[k]}/dia</label><input class="in" id="usoL${k}" inputmode="numeric" value="${C[k]}"></div>`).join('')}</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px"><div><label class="lbl">Alerta (%)</label><input class="in" id="usoA1" inputmode="numeric" value="${C.a1}"></div><div><label class="lbl">Alerta crítico (%)</label><input class="in" id="usoA2" inputmode="numeric" value="${C.a2}"></div></div>
    <div class="btns"><button class="btn full" onclick="usoSalvarCfg()">Salvar limites</button></div></div>
  <div class="hint" style="margin:4px 2px 10px">Conta o que o MEPRO APP faz (web e APK). Não entram: Área do Aluno, uso pelo console, leituras feitas pelas regras de segurança (get/exists também são cobradas) e armazenamento (1 GiB no plano grátis). Os números oficiais estão no console.</div>
  <div class="btns"><a class="btn sec full" href="${USO_CONSOLE}" target="_blank" rel="noopener">🔗 Abrir uso no console do Firebase</a><button class="btn sec full" onclick="usoCarregarTela()">🔄 Atualizar</button><button class="btn sec full" onclick="abrirAdmin()">📊 Painel administrativo</button></div>`;
  b.innerHTML = h;
}
function usoPlano(v) {
  if (v === 'spark') {
    ['r', 'w', 'd'].forEach(k => {
      const i = $('usoL' + k);
      if (i) i.value = USO_PADRAO[k];
    });
  }
}
async function usoSalvarCfg() {
  if (!soMaster()) return;
  const n = id => Math.round(Number(String(val(id)).replace(/\D/g, ''))) || 0;
  const d = {
    plano: val('usoPl') || 'spark',
    r: n('usoLr'),
    w: n('usoLw'),
    d: n('usoLd'),
    a1: n('usoA1'),
    a2: n('usoA2'),
    em: Date.now(),
    por: st.user.nome || ''
  };
  if (!d.r || !d.w || !d.d) return toast('Informe os três limites');
  if (!(d.a1 > 0 && d.a1 < d.a2 && d.a2 <= 100))
    return toast('Alertas: o primeiro deve ser menor que o crítico (até 100%)');
  try {
    await FBM.setDoc(dref('sistema/usoCfg'), d);
    uso.cfg = d;
    toast('Limites salvos');
    usoRender();
    if ($('admBody')) admRender();
  } catch (e) {
    toast(msgErro(e));
  }
}
