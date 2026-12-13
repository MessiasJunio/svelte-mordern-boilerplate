/* ================= NUVEM (Firebase) ================= */
/* MEPRO (src/lib/mepro/app.ts) entrega o Firebase já iniciado e a sessão aberta pela tela de login. */
const FB_CONFIG = MEPRO.config;
const DOMINIO = '@climapro.app';
const COLS = [
  'clientes',
  'orcamentos',
  'servicos',
  'agendamentos',
  'despesas',
  'questoes',
  'provas',
  'produtos',
  'vendas',
  'maoobra',
  'alunos',
  'chamadas',
  'mensalidades',
  'treinos',
  'fretes',
  'frota',
  'motoristas',
  'manutfrota'
];
const loginEmail = u => u.trim().toLowerCase() + DOMINIO;
const FBAPP = MEPRO.app,
  AUTH = MEPRO.auth,
  FS = MEPRO.firestore;
let SEC = null,
  SECAUTH = null,
  empOuvindo = null;
/* Firebase SDK modular: as funções ficam em FBM (ex.: FBM.getDoc, FBM.setDoc) */
const FBM = MEPRO.sdk;
const dref = p => FBM.doc(FS, p),
  cref = p => FBM.collection(FS, p);
const nuvem = { baseOk: false, carregando: false, pend: 0, online: navigator.onLine, erro: '' };
const shadow = {}; // caminho do documento -> JSON (último estado conhecido na nuvem)
let subsEmp = [],
  subsBase = [];
function stable(v) {
  if (Array.isArray(v)) return '[' + v.map(stable).join(',') + ']';
  if (v && typeof v === 'object')
    return (
      '{' +
      Object.keys(v)
        .sort()
        .filter(k => v[k] !== undefined)
        .map(k => JSON.stringify(k) + ':' + stable(v[k]))
        .join(',') +
      '}'
    );
  return JSON.stringify(v === undefined ? null : v);
}
const limpo = o => JSON.parse(JSON.stringify(o));
const carregando = t => `<div class="empty"><div class="spin"></div><div style="margin-top:10px">${t}</div></div>`;
function statusNuvemHtml() {
  return !nuvem.online
    ? '<b style="color:var(--warn)">● Sem internet</b> – alterações guardadas no aparelho'
    : nuvem.pend
      ? '<b style="color:var(--pri)">● Sincronizando…</b>'
      : '<b style="color:var(--ok)">● Sincronizado com a nuvem</b>';
}
function atualizarStatus() {
  const el = $('nuvemDot');
  if (!el) return;
  el.className = 'ndot ' + (!nuvem.online ? 'off' : nuvem.pend ? 'sync' : 'ok');
  el.title = !nuvem.online ? 'Sem internet' : nuvem.pend ? 'Sincronizando' : 'Sincronizado';
}
window.addEventListener('online', () => {
  nuvem.online = true;
  atualizarStatus();
});
window.addEventListener('offline', () => {
  nuvem.online = false;
  atualizarStatus();
});
let _rt = null,
  _rPend = false;
function agendarRender() {
  clearTimeout(_rt);
  _rt = setTimeout(() => {
    const a = document.activeElement;
    if (a && $('main').contains(a) && a.tagName === 'INPUT') {
      _rPend = true;
      return;
    }
    render();
  }, 120);
}
document.addEventListener('focusout', e => {
  if (_rPend && $('main').contains(e.target)) {
    _rPend = false;
    setTimeout(render, 50);
  }
});
function erroNuvem(e) {
  console.error(e);
  nuvem.erro = msgErro(e);
  if (
    e &&
    e.code === 'permission-denied' &&
    st.user &&
    !st.user.master &&
    empAtual &&
    !(licencaValida(emp()) && empAtiva(emp()))
  ) {
    ouvirEmpresa(null);
    agendarRender();
    return;
  }
  if (e && e.code === 'permission-denied' && st.user && !st.user.principal) {
    encerrar('Seu acesso foi alterado. Entre novamente.');
  }
}
function encerrar(msg) {
  pararTudo();
  st.user = null;
  MEPRO.sair(msg);
}
function pararTudo() {
  notifDeb();
  empOuvindo = null;
  subsEmp.forEach(f => f());
  subsBase.forEach(f => f());
  subsEmp = [];
  subsBase = [];
  Object.keys(shadow).forEach(k => delete shadow[k]);
  root = emptyRoot();
  empAtual = null;
  db = emptyEmpData();
  nuvem.baseOk = false;
  nuvem.carregando = false;
  if (typeof supParar === 'function') supParar();
}

// conta: { id, dados } — dados = documento usuarios/{id}, ou null para o master principal
function entrouNaNuvem(conta) {
  pararTudo();
  if (!conta.dados) {
    st.user = {
      id: conta.id,
      nome: MASTER.nome,
      usuario: MASTER.usuario,
      master: true,
      principal: true,
      perfil: 'master'
    };
  } else {
    const u = normUser(Object.assign({}, conta.dados, { id: conta.id }));
    root.usuarios = [u];
    st.user =
      u.perfil === 'master'
        ? { id: u.id, nome: u.nome, usuario: u.usuario, master: true, perfil: 'master' } // master adicional (criado por outro master)
        : {
            id: u.id,
            nome: u.nome,
            usuario: u.usuario,
            empresaId: u.empresaId,
            perfil: u.perfil,
            perms: Object.assign({}, u.perms),
            master: false
          };
  }
  ouvirBase();
  render();
}
function ouvirLista(ref, setter, prefixo, onFirst) {
  let first = true;
  return FBM.onSnapshot(
    ref,
    qs => {
      Object.keys(shadow).forEach(k => {
        if (k.startsWith(prefixo) && k.split('/').length === 2) delete shadow[k];
      });
      const arr = [];
      (qs.docs || [qs]).forEach(d => {
        if (!d.exists()) return;
        const x = Object.assign({}, d.data(), { id: d.id });
        shadow[prefixo + d.id] = stable(x);
        arr.push(x);
      });
      setter(arr);
      if (first) {
        first = false;
        onFirst && onFirst();
      } else agendarRender();
    },
    erroNuvem
  );
}
function ouvirBase() {
  const U = st.user;
  let falta = 2;
  subsBase.push(
    FBM.onSnapshot(
      dref('sistema/suporte'),
      d => {
        root.suporte = d.exists() ? d.data() : {};
        agendarRender();
      },
      e => console.warn('suporte', e.code)
    )
  );
  if (U.master)
    subsBase.push(
      FBM.onSnapshot(
        dref('sistema/planos'),
        d => {
          root.planos = d.exists() ? d.data() : null;
        },
        e => console.warn('planos', e.code)
      )
    );
  if (U.master)
    subsBase.push(
      FBM.onSnapshot(
        dref('sistema/master'),
        d => {
          root.master = d.exists() ? d.data() : {};
          atualizarFotoTopo();
        },
        e => console.warn('master', e.code)
      )
    );
  const ok = () => {
    if (--falta === 0) {
      nuvem.baseOk = true;
      escolherEmpresaInicial();
      render();
    }
  };
  if (U.master) {
    subsBase.push(ouvirLista(cref('empresas'), a => (root.empresas = a), 'empresas/', ok));
    subsBase.push(ouvirLista(cref('usuarios'), a => (root.usuarios = a.map(normUser)), 'usuarios/', ok));
  } else {
    subsBase.push(ouvirLista(dref('empresas/' + U.empresaId), a => (root.empresas = a), 'empresas/', ok));
    if (U.perfil === 'proprietario')
      subsBase.push(
        ouvirLista(
          FBM.query(cref('usuarios'), FBM.where('empresaId', '==', U.empresaId)),
          a => (root.usuarios = a.map(normUser)),
          'usuarios/',
          ok
        )
      );
    else subsBase.push(ouvirLista(dref('usuarios/' + U.id), a => (root.usuarios = a.map(normUser)), 'usuarios/', ok));
  }
}
function acessoLiberado() {
  return !!empAtual && (isMaster() || (licencaValida(emp()) && empAtiva(emp())));
}
function sincronizarAcesso() {
  const ok = acessoLiberado();
  if (ok && empOuvindo !== empAtual) ouvirEmpresa(empAtual);
  else if (!ok && empOuvindo) ouvirEmpresa(null);
}
function ouvirEmpresa(e) {
  subsEmp.forEach(f => f());
  subsEmp = [];
  empOuvindo = e || null;
  Object.keys(shadow).forEach(k => {
    if (k.split('/').length > 2) delete shadow[k];
  });
  if (!e || !FS) {
    nuvem.carregando = false;
    return;
  }
  nuvem.carregando = true;
  nuvem.parts = {};
  nuvem.histCarr = false;
  nuvem.corte = corteRecente();
  const filtra = (root.empresas.find(x => x.id === e) || {}).dadosV === 2;
  nuvem.filtrado = filtra;
  nuvem.histOk = !filtra;
  let falta = COLS.reduce((a, c) => a + (filtra && LANC.includes(c) ? 2 : 1), 0) + 1;
  subsEmp.push(
    FBM.onSnapshot(
      dref(`empresas/${e}/meta/seq`),
      d => {
        if (d.exists()) Object.entries(d.data()).forEach(([k, v]) => aplicarSeq(e, k, +v || 0));
      },
      er => console.warn('seq', er.code)
    )
  );
  const pronto = () => {
    if (--falta === 0) {
      nuvem.carregando = false;
      render();
      setTimeout(processarNum, 800);
      if (!filtra) setTimeout(() => migrarIndices(e), 1500);
    }
  };
  COLS.forEach(col => {
    const P = (nuvem.parts[col] = { r: new Map(), a: new Map(), h: new Map() }),
      ref = cref(`empresas/${e}/${col}`);
    /* 'a' = em aberto mais antigo que o corte (os recentes já vêm em 'r') → cada doc é lido 1x só. Precisa do índice _a+_d (firestore.indexes.json);
       enquanto o índice não existe (failed-precondition) volta para a consulta antiga só _a==1. */
    const qs =
      filtra && LANC.includes(col)
        ? [
            ['r', FBM.query(ref, FBM.where('_d', '>=', nuvem.corte))],
            [
              'a',
              FBM.query(ref, FBM.where('_a', '==', 1), FBM.where('_d', '<', nuvem.corte)),
              FBM.query(ref, FBM.where('_a', '==', 1))
            ]
          ]
        : [['r', ref]];
    const ouvir = (k, q, alt, feito) => {
      let first = !feito;
      subsEmp.push(
        FBM.onSnapshot(
          q,
          s => {
            P[k] = new Map(s.docs.map(d => [d.id, Object.assign({}, d.data(), { id: d.id })]));
            montarCol(e, col);
            if (col === 'agendamentos')
              try {
                notifBot(e, root.dados[e]);
              } catch (er) {
                console.warn('notifBot', er);
              }
            if (first) {
              first = false;
              pronto();
            } else agendarRender();
          },
          err => {
            if (alt && err.code === 'failed-precondition') {
              if (empOuvindo !== e) return;
              console.warn('índice _a+_d ausente, usando consulta antiga:', col);
              ouvir(k, alt, null, !first);
              return;
            }
            erroNuvem(err);
            if (first) {
              first = false;
              pronto();
            }
          }
        )
      );
    };
    qs.forEach(([k, q, alt]) => ouvir(k, q, alt));
  });
  let first = true;
  subsEmp.push(
    FBM.onSnapshot(
      dref(`empresas/${e}/meta/config`),
      d => {
        const dd = root.dados[e] || (root.dados[e] = emptyEmpData());
        if (d.exists()) {
          dd.config = Object.assign(emptyEmpData().config, d.data());
          shadow[`empresas/${e}/meta/config`] = stable(dd.config);
        } else delete shadow[`empresas/${e}/meta/config`];
        if (first) {
          first = false;
          pronto();
        } else agendarRender();
      },
      err => {
        erroNuvem(err);
        if (first) {
          first = false;
          pronto();
        }
      }
    )
  );
  setTimeout(() => {
    if (empOuvindo === e) pushRenovar();
  }, 5000);
}
// grava na nuvem só o que mudou desde o último estado conhecido
function diffLista(arr, prefixo, ops, podeApagar) {
  const vistos = new Set();
  const col = prefixo.split('/')[2],
    lanc = prefixo.startsWith('empresas/') && LANC.includes(col),
    P = lanc && nuvem.parts && nuvem.parts[col];
  arr.forEach(x => {
    if (!x || !x.id) return;
    const k = prefixo + x.id;
    vistos.add(k);
    if (shadow[k] !== stable(limpo(x))) {
      if (shadow[k] === undefined && SEQ_COL[col] && x.numero && Date.now() - (+x.criado || 0) < 6e5)
        filaNumAdd(prefixo.split('/')[1], col, x.id);
      if (lanc) marcaDoc(x);
      const o = limpo(x);
      ops.push({ t: 'set', p: k, d: o });
      shadow[k] = stable(o);
    }
  });
  if (podeApagar)
    Object.keys(shadow).forEach(k => {
      if (k.startsWith(prefixo) && k.slice(prefixo.length).indexOf('/') < 0 && !vistos.has(k)) {
        ops.push({ t: 'del', p: k });
        delete shadow[k];
        if (P) P.h.delete(k.slice(prefixo.length));
      }
    });
}
/* ---------- carga recente (12 meses) + histórico sob demanda ----------
   lançamentos (LANC) ganham _d = data mais recente relevante (data, vencimentos, próxima, criado) e _a = 1 se em aberto.
   empresa.dadosV===2 → ouve só _d >= corte e _a == 1; senão (legado) ouve tudo e o proprietário/master migra os índices. */
const LANC = [
  'orcamentos',
  'servicos',
  'agendamentos',
  'despesas',
  'vendas',
  'chamadas',
  'mensalidades',
  'fretes',
  'manutfrota'
];
const corteRecente = () => addDays(today(), -365);
const ST_ABERTO = ['aberta', 'atrasada', 'pendente', 'agendado', 'aprovado', 'programado', 'carregado', 'transito'];
const arrP = x => [
  ...(Array.isArray(x.parcelas) ? x.parcelas : []),
  ...(Array.isArray(x.promParcelas) ? x.promParcelas : [])
];
function marcaDoc(x) {
  const ds = [];
  const add = v => {
    if (typeof v === 'string') {
      if (/^\d{4}-\d{2}-\d{2}/.test(v)) ds.push(v.slice(0, 10));
      else if (/^\d{4}-\d{2}$/.test(v)) ds.push(v + '-01');
    }
  };
  ['data', 'dataCarga', 'dataEntrega', 'venc', 'validade', 'proxima', 'proxData', 'vencRec', 'competencia'].forEach(k =>
    add(x[k])
  );
  arrP(x).forEach(p => p && add(p.venc));
  if (x.criado > 0)
    try {
      ds.push(new Date(x.criado).toISOString().slice(0, 10));
    } catch (e) {}
  x._d = ds.length ? ds.sort().pop() : '9999-12-31';
  x._a =
    x.pago === false ||
    ST_ABERTO.includes(x.status) ||
    (x.status === 'entregue' && x.recebido === false) ||
    arrP(x).some(p => p && !p.pago)
      ? 1
      : 0;
  return x;
}
function montarCol(e, col) {
  const P = nuvem.parts && nuvem.parts[col];
  if (!P) return;
  const dd = root.dados[e] || (root.dados[e] = emptyEmpData()),
    pref = `empresas/${e}/${col}/`,
    m = new Map([...P.h, ...P.a, ...P.r]);
  Object.keys(shadow).forEach(k => {
    if (k.startsWith(pref)) delete shadow[k];
  });
  dd[col] = [...m.values()]
    .filter(x => !x.empresaId || x.empresaId === e)
    .map(x => {
      shadow[pref + x.id] = stable(x);
      return x;
    });
}
async function carregarHistorico() {
  if (!nuvem.filtrado || nuvem.histOk || !empOuvindo) return;
  if (nuvem.histCarr) return nuvem.histCarr;
  const e = empOuvindo;
  toast('Carregando histórico completo…');
  nuvem.histCarr = (async () => {
    try {
      for (const col of LANC) {
        const s = await FBM.getDocs(FBM.query(cref(`empresas/${e}/${col}`), FBM.where('_d', '<', nuvem.corte)));
        if (empOuvindo !== e) return;
        const P = nuvem.parts[col];
        s.docs.forEach(d => P.h.set(d.id, Object.assign({}, d.data(), { id: d.id })));
        montarCol(e, col);
      }
      nuvem.histOk = true;
      render();
      toast('Histórico completo carregado');
    } catch (er) {
      erroNuvem(er);
    } finally {
      nuvem.histCarr = false;
    }
  })();
  return nuvem.histCarr;
}
function checarHist() {
  if (!nuvem.filtrado || nuvem.histOk || nuvem.histCarr || nuvem.carregando) return;
  const c = nuvem.corte.slice(0, 7);
  if (
    Object.values(st).some(
      v =>
        typeof v === 'string' && (/^\d{4}-\d{2}/.test(v) ? v.slice(0, 7) < c : /^\d{4}$/.test(v) && v < c.slice(0, 4))
    )
  )
    carregarHistorico();
}
const histLink = () =>
  nuvem.filtrado && !nuvem.histOk
    ? `<div class="hint">Mostrando lançamentos dos últimos 12 meses e os em aberto. <button class="mutlink" onclick="carregarHistorico()">Carregar histórico completo</button></div>`
    : '';
async function migrarIndices(e) {
  const em = root.empresas.find(x => x.id === e);
  if (!em || em.dadosV === 2 || !isGestor() || empOuvindo !== e || nuvem.carregando) return;
  const dd = root.dados[e],
    ops = [];
  LANC.forEach(col =>
    (dd[col] || []).forEach(x => {
      const k = `empresas/${e}/${col}/${x.id}`;
      marcaDoc(x);
      const o = limpo(x),
        j = stable(o);
      if (shadow[k] !== j) {
        ops.push({ p: k, d: o });
        shadow[k] = j;
      }
    })
  );
  try {
    for (let i = 0; i < ops.length; i += 400) {
      const b = FBM.writeBatch(FS);
      ops.slice(i, i + 400).forEach(o => b.set(dref(o.p), o.d));
      await b.commit();
    }
    if (empOuvindo !== e) return;
    em.dadosV = 2;
    save();
    console.info('MEPRO APP: índices de data gravados', ops.length);
  } catch (er) {
    console.warn('migrarIndices', er);
  }
}
/* ---------- numeração segura entre aparelhos ----------
   empresas/{e}/meta/seq guarda o PRÓXIMO número livre de cada contador. Todo doc numerado novo entra na fila (localStorage, sobrevive offline)
   e é confirmado por transação: se o número já foi usado por outro aparelho, recebe o próximo livre e o usuário é avisado. */
const SEQ_COL = {
  orcamentos: 'seqOrc',
  servicos: 'seqOS',
  provas: 'seqProva',
  mensalidades: 'seqMens',
  treinos: 'seqTreino',
  vendas: 'seqVenda',
  fretes: 'seqFrete',
  manutfrota: 'seqManutF'
};
const SEQ_ULT = ['seqVenda', 'seqProva']; // nesses o config guarda o último usado (nos demais, o próximo)
let filaNum = (() => {
    try {
      return JSON.parse(localStorage.getItem('mepro_filaNum') || '[]');
    } catch (e) {
      return [];
    }
  })(),
  numRodando = false;
const filaNumGrava = () => {
  try {
    localStorage.setItem('mepro_filaNum', JSON.stringify(filaNum));
  } catch (e) {}
};
function filaNumAdd(e, col, id) {
  if (!e || filaNum.some(i => i.id === id)) return;
  filaNum.push({ e, col, id });
  filaNumGrava();
  setTimeout(processarNum, 300);
}
function aplicarSeq(e, k, prox) {
  const c = root.dados[e] && root.dados[e].config;
  if (!c || !prox) return;
  if (SEQ_ULT.includes(k)) c[k] = Math.max(+c[k] || 0, prox - 1);
  else c[k] = Math.max(+c[k] || 1, prox);
}
async function processarNum() {
  if (numRodando || !FS || !empOuvindo || nuvem.carregando || !navigator.onLine) return;
  numRodando = true;
  try {
    for (const it of filaNum.filter(i => i.e === empOuvindo)) {
      const e = it.e,
        k = SEQ_COL[it.col],
        x = ((root.dados[e] && root.dados[e][it.col]) || []).find(y => y.id === it.id);
      if (x && k) {
        const n0 = +x.numero || 0;
        const n = await FBM.runTransaction(FS, async tr => {
          const r = dref(`empresas/${e}/meta/seq`),
            d = await tr.get(r),
            prox = d.exists() ? +d.data()[k] || 0 : 0,
            n = n0 >= prox ? n0 : prox;
          tr.set(r, { [k]: n + 1 }, { merge: true });
          return n;
        });
        if (empOuvindo !== e) break;
        aplicarSeq(e, k, n + 1);
        if (n !== n0) {
          x.numero = n;
          save();
          render();
          toast(`Nº ${n0} já tinha sido usado em outro aparelho — este registro ficou com o nº ${n}`);
        }
      }
      filaNum = filaNum.filter(i => i.id !== it.id);
      filaNumGrava();
    }
  } catch (er) {
    console.warn('numeração', er);
    if (er && er.code === 'permission-denied') {
      filaNum = filaNum.filter(i => i.e !== empOuvindo);
      filaNumGrava();
    } else setTimeout(processarNum, 15000);
  } finally {
    numRodando = false;
  }
}
window.addEventListener('online', () => setTimeout(processarNum, 2000));
function save() {
  if (!FS || !st.user || !nuvem.baseOk) return;
  const ops = [];
  if (isGestor()) diffLista(root.empresas, 'empresas/', ops, isMaster());
  diffLista(root.usuarios, 'usuarios/', ops, isGestor());
  if (empAtual && empOuvindo === empAtual && !nuvem.carregando && root.dados[empAtual]) {
    const dd = root.dados[empAtual];
    COLS.forEach(col => diffLista(dd[col] || [], `empresas/${empAtual}/${col}/`, ops, true));
    const k = `empresas/${empAtual}/meta/config`,
      j = stable(limpo(dd.config));
    if (shadow[k] !== j) {
      ops.push({ t: 'set', p: k, d: limpo(dd.config) });
      shadow[k] = j;
    }
  }
  gravar(ops);
}
function gravar(ops) {
  if (!ops.length) return Promise.resolve();
  const lotes = [];
  for (let i = 0; i < ops.length; i += 400) lotes.push(ops.slice(i, i + 400));
  return Promise.all(
    lotes.map(l => {
      const b = FBM.writeBatch(FS);
      l.forEach(o => (o.t === 'set' ? b.set(dref(o.p), o.d) : b.delete(dref(o.p))));
      nuvem.pend++;
      atualizarStatus();
      return b
        .commit()
        .catch(e => {
          toast('Não foi possível salvar na nuvem: ' + msgErro(e));
          console.error(e);
        })
        .finally(() => {
          nuvem.pend--;
          atualizarStatus();
        });
    })
  );
}
async function criarContaAuth(login, pwd) {
  if (!SEC) {
    SEC = FBM.initializeApp(FB_CONFIG, 'contas');
    SECAUTH = FBM.initializeAuth(SEC, { persistence: FBM.inMemoryPersistence });
  }
  const c = await FBM.createUserWithEmailAndPassword(SECAUTH, loginEmail(login), pwd);
  const id = c.user.uid;
  await FBM.signOut(SECAUTH);
  return id;
}
async function enviarEmpresa(e, dados) {
  const ops = [
    { t: 'set', p: 'empresas/' + e.id, d: limpo(e) },
    { t: 'set', p: `empresas/${e.id}/meta/config`, d: limpo(dados.config || emptyEmpData().config) }
  ];
  COLS.forEach(col =>
    (dados[col] || []).forEach(x => ops.push({ t: 'set', p: `empresas/${e.id}/${col}/${x.id}`, d: limpo(x) }))
  );
  await gravar(ops);
}
