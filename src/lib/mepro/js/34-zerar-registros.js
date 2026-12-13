/* ================= ZERAR REGISTROS DA EMPRESA (somente master/adm) ================= */
const ZERAR_GRUPOS = [
  ['fretes', 'Fretes'],
  ['frota', 'Frota (veículos)'],
  ['motoristas', 'Motoristas'],
  ['manutfrota', 'Manutenções da frota'],
  ['mensalidades', 'Mensalidades'],
  ['treinos', 'Treinos'],
  ['clientes', 'Clientes'],
  ['orcamentos', 'Orçamentos'],
  ['servicos', 'Serviços (e fotos)'],
  ['agendamentos', 'Agendamentos'],
  ['despesas', 'Despesas'],
  ['produtos', 'Produtos'],
  ['maoobra', 'Serviços do catálogo'],
  ['vendas', 'Vendas e promissórias'],
  ['alunos', 'Alunos (e notas)'],
  ['chamadas', 'Listas de presença'],
  ['questoes', 'Questões'],
  ['provas', 'Provas'],
  ['materias', 'Matérias']
];
function contarZerar(k) {
  return k === 'materias' ? (db.config.materias || []).length : (db[k] || []).length;
}
function totalZerar() {
  return ZERAR_GRUPOS.reduce((a, g) => a + contarZerar(g[0]), 0);
}
function abrirZerar(id) {
  if (!soMaster()) return;
  if (id && id !== empAtual) {
    setEmpresa(id);
    render();
  }
  const e = emp(),
    gs = ZERAR_GRUPOS.filter(g => contarZerar(g[0]) > 0),
    t = totalZerar();
  openSheet(
    '🗑️ Zerar registros',
    `
  <div class="card zona" style="margin-top:0"><b>${esc(e.nome)}</b><div class="hint" style="margin:4px 0 0">Todos os registros desta empresa serão <b>apagados definitivamente</b> da nuvem e a empresa começa do zero (numeração volta para o nº 1 e as configurações voltam ao padrão).<br><br>✅ É mantido apenas: o <b>cadastro da empresa</b> (dados, logo, setor e licença) e os <b>usuários de acesso</b>.</div></div>
  <label>Será apagado</label>
  <div class="card" style="margin-top:0">${gs.length ? gs.map(([k, l]) => `<div style="display:flex;justify-content:space-between;gap:10px;padding:5px 0"><span>${l}</span><b>${contarZerar(k)}</b></div>`).join('') : '<div class="hint">Nenhum registro cadastrado – apenas as configurações serão restauradas.</div>'}</div>
  <button class="btn sec w" onclick="copyText(JSON.stringify({tipo:'climapro-empresa',empresa:emp(),dados:db}));toast('Backup copiado – guarde antes de zerar')">${ic('copy')}Copiar backup antes de zerar (recomendado)</button>
  <label style="margin-top:14px">Para confirmar, digite o nome da empresa</label>
  <input class="in" id="zConf" autocomplete="off" placeholder="${esc(e.nome)}" oninput="zerarUi()">
  <div class="btns"><button class="btn bad full" id="zBtn" disabled onclick="executarZerar()">Zerar ${t} registro${t === 1 ? '' : 's'}</button></div>`
  );
}
function zerarUi() {
  const b = $('zBtn');
  if (b) b.disabled = semAcento(val('zConf')) !== semAcento(emp().nome);
}
function executarZerar() {
  if (!isMaster()) {
    toast('Somente o administrador pode zerar os registros');
    return;
  }
  if (semAcento(val('zConf')) !== semAcento(emp().nome)) {
    toast('Digite o nome da empresa para confirmar');
    return;
  }
  if (nuvem.carregando || empOuvindo !== empAtual) {
    toast('Aguarde carregar os dados da empresa…');
    return;
  }
  askConfirm(
    `Apagar TODOS os registros de ${emp().nome}? Isso não pode ser desfeito.`,
    async () => {
      const n = totalZerar(),
        id = empAtual,
        nome = emp().nome;
      root.dados[id] = emptyEmpData();
      db = root.dados[id];
      save();
      await apagarDadosEmpresaNuvem(id);
      delete shadow[`empresas/${id}/meta/config`];
      save();
      closeSheet();
      st.view = 'inicio';
      render();
      toast(`${n} registro${n === 1 ? '' : 's'} apagado${n === 1 ? '' : 's'} · ${nome} começa do zero`);
    },
    'Zerar tudo'
  );
}
async function apagarDadosEmpresaNuvem(id) {
  try {
    const ops = [];
    for (const col of [...COLS, 'fotos']) {
      const qs = await FBM.getDocs(cref(`empresas/${id}/${col}`));
      qs.docs.forEach(d => ops.push({ t: 'del', p: `empresas/${id}/${col}/${d.id}` }));
    }
    ops.push({ t: 'del', p: `empresas/${id}/meta/config` });
    await gravar(ops);
  } catch (e) {
    toast(msgErro(e));
  }
}
function cardMigracao() {
  if (!isMaster()) return '';
  let enviado = null;
  try {
    enviado = localStorage.getItem(KEY + '_enviado');
  } catch (e) {}
  const r = enviado ? null : dadosLocais();
  if (!r) return '';
  return `<div class="card" style="border:2px solid var(--pri)"><b>Dados antigos encontrados neste aparelho</b><div class="hint" style="font-size:14px;margin-top:4px">${r.empresas.length} empresa(s) salvas antes da nuvem. Envie para a nuvem para não perder nada.</div><div class="btns"><button class="btn" onclick="enviarLocalParaNuvem()">Enviar para a nuvem</button><button class="btn sec" onclick="try{localStorage.setItem(KEY+'_enviado','ignorado')}catch(e){};render()">Ignorar</button></div></div>`;
}
function enviarLocalParaNuvem() {
  const r = dadosLocais();
  if (!r || !soMaster()) return;
  const nc = r.empresas.reduce((a, e) => a + ((r.dados[e.id] || {}).clientes || []).length, 0);
  askConfirm(
    `Enviar ${r.empresas.length} empresa(s) e ${nc} clientes salvos neste aparelho para a nuvem? Os usuários antigos precisam ser criados de novo (as senhas não podem ser migradas).`,
    async () => {
      closeSheet();
      toast('Enviando dados para a nuvem…');
      try {
        for (const e of r.empresas) await enviarEmpresa(e, r.dados[e.id]);
        try {
          localStorage.setItem(KEY + '_enviado', String(Date.now()));
        } catch (_) {}
        render();
        toast('Dados enviados para a nuvem ✓');
      } catch (e) {
        toast(msgErro(e));
      }
    },
    'Enviar'
  );
}
async function backupCompleto() {
  if (!soMaster()) return;
  openSheet('Backup completo', carregando('Baixando todas as empresas…'));
  try {
    const out = { versao: 2, empresas: limpo(root.empresas), usuarios: [], dados: {} };
    for (const e of root.empresas) {
      const d = emptyEmpData();
      for (const col of COLS) {
        d[col] = (await FBM.getDocs(cref(`empresas/${e.id}/${col}`))).docs.map(x =>
          Object.assign({}, x.data(), { id: x.id })
        );
      }
      const c = await FBM.getDoc(dref(`empresas/${e.id}/meta/config`));
      if (c.exists()) d.config = Object.assign(d.config, c.data());
      out.dados[e.id] = d;
    }
    window._bk = JSON.stringify(out);
    openSheet(
      'Backup completo',
      `<div class="card" style="font-size:14px">${root.empresas.length} empresa(s), ${(window._bk.length / 1024).toFixed(0)} KB. Toque em copiar e cole numa conversa do WhatsApp consigo mesmo, no e-mail ou no Google Keep.</div><button class="btn w" onclick="copyText(window._bk)">${ic('copy')}Copiar backup</button>`
    );
  } catch (e) {
    openSheet('Backup completo', `<div class="warnbar">${esc(msgErro(e))}</div>`);
  }
}
