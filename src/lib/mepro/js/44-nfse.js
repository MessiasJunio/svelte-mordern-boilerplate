/* ================= NFS-e (PlugNotas) — serviço e mensalidade =================
   Modos: 'sandbox' = API de testes do PlugNotas (respostas simuladas, sem valor fiscal)
          'simulado' = tudo no aparelho, sem internet (para demonstração)
   Produção (futuro): a chave NÃO pode ficar no app → chamar por Cloud Function. */
const NFSE_SB = {
  url: 'https://api.sandbox.plugnotas.com.br',
  token: '2da392a6-79d2-4304-a8b7-959572c7e44d',
  cnpj: '08187168000160',
  ibge: '4115200',
  tomador: '99999999999999'
};
const NFSE_MODOS = {
  sandbox: '🧪 Sandbox PlugNotas (teste, sem valor fiscal)',
  simulado: '💻 Simulado no aparelho (sem internet)'
};
const NFSE_ST = {
  PROCESSANDO: ['Processando', 'warn'],
  CONCLUIDO: ['Autorizada', 'ok'],
  REJEITADO: ['Rejeitada', 'bad'],
  CANCELADO: ['Cancelada', 'bad'],
  CANCELAMENTO_SOLICITADO: ['Cancelamento pedido', 'warn'],
  ERRO: ['Erro', 'bad']
};
// sugestões por ramo: código do serviço (LC 116, formato PlugNotas) e CNAE
const NFSE_CAMPOS = {
  'servico.codigo': 'Código do serviço',
  'servico.cnae': 'CNAE',
  'servico.discriminacao': 'Discriminação',
  'servico.codigoCidadeIncidencia': 'Código IBGE da cidade',
  'servico.iss.aliquota': 'Alíquota do ISS',
  'prestador.cpfCnpj': 'CNPJ do prestador',
  'tomador.cpfCnpj': 'CPF/CNPJ do cliente',
  'tomador.razaoSocial': 'Nome do cliente',
  'tomador.email': 'E-mail do cliente',
  'tomador.endereco.cep': 'CEP do cliente',
  'tomador.endereco.codigoCidade': 'Cidade do cliente (IBGE)',
  'tomador.endereco.estado': 'UF do cliente'
};
// último erro de emissão por lançamento (só na memória; aparece no card até emitir de novo)
const _nfErr = {};
function nfseErroSet(tipo, id, m) {
  if (m) _nfErr[tipo + ':' + id] = { m, em: Date.now() };
  else delete _nfErr[tipo + ':' + id];
}
const NFSE_SUG = {
  barbearia: ['060101', '9602501'],
  salao: ['060101', '9602501'],
  academia: ['060401', '9313100'],
  _: ['060101', '9602501']
};
function nfseCfg() {
  return Object.assign(
    {
      ativo: false,
      modo: 'sandbox',
      fake: true,
      cnpj: '',
      im: '',
      ibge: '',
      codigo: '',
      cnae: '',
      aliquota: 2,
      disc: ''
    },
    (db.config && db.config.nfse) || {}
  );
}
// liberação da emissão: só o master liga/desliga (empresa.nfseLib, protegido nas regras: proprietário não altera)
function nfseLib(e) {
  e = e || emp();
  return !!e && e.nfseLib === true;
}
function nfseOn() {
  return setorEmp(emp()) === 'servicos' && nfseLib();
}
function nfseSug() {
  return NFSE_SUG[emp().segmento] || NFSE_SUG._;
}
function nfseResumo() {
  const c = nfseCfg();
  return nfseLib() ? (c.modo === 'simulado' ? 'Ligada · simulado' : 'Ligada · sandbox (teste)') : 'Desligada';
}
function nfseDoc(tipo, id) {
  return tipo === 'mens' ? mensais().find(x => x.id === id) : db.servicos.find(x => x.id === id);
}
function nfseValor(tipo, d) {
  return tipo === 'mens' ? (d.status === 'paga' ? nv(d.valorPago) : mnTotal(d)) : nv(d.valor);
}
function nfseReabrir(tipo, id) {
  if (st.view === 'fiscal') render();
  if (!$('sheet').classList.contains('open')) return;
  if (document.querySelector('#sheet .nfv')) return nfseVer(tipo, id);
  tipo === 'mens' ? verMensal(id) : verServico(id);
}

/* ---- configuração (Configurações › Recursos) ---- */
function nfseConfig() {
  if (!soGestor()) return;
  const c = nfseCfg(),
    e = emp(),
    [sc, sn] = nfseSug(),
    M = isMaster();
  if (!M && !nfseLib()) {
    toast('A emissão de notas é liberada pelo administrador do sistema');
    return;
  }
  openSheet(
    'Nota fiscal de serviço (NFS-e)',
    `
  <div class="card" style="background:#fff8e6;border-color:#f3d48a;font-size:13px">⚠️ <b>Ambiente de teste.</b> As notas emitidas aqui <b>não têm valor fiscal</b> e não vão para a prefeitura. Serve para conferir o fluxo antes de contratar a emissão real.</div>
  ${M ? `<label class="recopt" style="margin:6px 0 4px"><input type="checkbox" id="nfAtivo" ${nfseLib() ? 'checked' : ''}><span>🧾</span><b>Liberar emissão de NFS-e para esta empresa</b></label><div class="hint" style="margin:0 0 10px">Só o master liga ou desliga. Ligada: botão “Emitir NFS-e” no serviço e na mensalidade + aba Fiscal.${e.nfseLibPor ? ` Última alteração: ${esc(e.nfseLibPor)}${e.nfseLibEm ? ' em ' + fdh(e.nfseLibEm) : ''}.` : ''}</div>` : `<div class="card" style="font-size:13px;margin-top:0">✅ Emissão liberada pelo administrador do sistema. Aqui você ajusta os dados fiscais.</div>`}
  <label>Modo</label><select class="in" id="nfModo">${Object.entries(NFSE_MODOS)
    .map(([k, t]) => `<option value="${k}" ${c.modo === k ? 'selected' : ''}>${t}</option>`)
    .join('')}</select>
  <label class="recopt" style="margin:10px 0"><input type="checkbox" id="nfFake" ${c.fake ? 'checked' : ''}><span>🎭</span><b>Usar prestador fictício do sandbox (CNPJ ${NFSE_SB.cnpj})</b></label>
  <div class="mnut">Dados fiscais da empresa</div>
  <div class="row"><div><label>CNPJ do prestador</label><input class="in" id="nfCnpj" inputmode="numeric" value="${esc(c.cnpj || e.cnpj || '')}" placeholder="00.000.000/0000-00"></div><div><label>Inscrição municipal</label><input class="in" id="nfIm" value="${esc(c.im)}"></div></div>
  <div class="row"><div><label>Código IBGE da cidade</label><input class="in" id="nfIbge" inputmode="numeric" maxlength="7" value="${esc(c.ibge)}" placeholder="ex.: 1302603 (Manaus)"></div><div><label>Alíquota do ISS (%)</label><input class="in" id="nfAliq" inputmode="decimal" value="${esc(String(c.aliquota ?? ''))}"></div></div>
  <div class="row"><div><label>Código do serviço (LC 116)</label><input class="in" id="nfCod" inputmode="numeric" value="${esc(c.codigo)}" placeholder="${sc}"></div><div><label>CNAE</label><input class="in" id="nfCnae" inputmode="numeric" value="${esc(c.cnae)}" placeholder="${sn}"></div></div>
  <div class="hint">Código do serviço = item da LC 116 com 6 números (6.04.01 → 060401). Sugestão para o seu ramo: código ${sc}, CNAE ${sn}. Confirme com o seu contador.</div>
  <label>Texto padrão da nota (opcional)</label><textarea class="in" id="nfDisc" placeholder="Ex.: Serviços de barbearia">${esc(c.disc)}</textarea>
  <button class="btn w" style="margin-top:12px" onclick="nfseSalvarCfg()">${ic('check')}Salvar</button>`
  );
}
function nfseSalvarCfg() {
  if (!formEmpOk() || !soGestor()) return;
  const ibge = soDig(val('nfIbge'));
  if (ibge && ibge.length !== 7) {
    toast('Código IBGE tem 7 números');
    $('nfIbge').focus();
    return;
  }
  const M = isMaster(),
    lib = M && $('nfAtivo') ? $('nfAtivo').checked : nfseLib();
  const d = {
    modo: val('nfModo'),
    fake: $('nfFake').checked,
    cnpj: val('nfCnpj'),
    im: val('nfIm'),
    ibge,
    aliquota: nv(String(val('nfAliq')).replace(',', '.')),
    codigo: soDig(val('nfCod')),
    cnae: soDig(val('nfCnae')),
    disc: val('nfDisc')
  };
  if (d.codigo && d.codigo.length !== 6) {
    toast('Código do serviço: 6 números (ex.: item 6.04.01 = 060401)');
    $('nfCod').focus();
    return;
  }
  if (d.cnae && d.cnae.length !== 7) {
    toast('CNAE: 7 números (ex.: 9313100)');
    $('nfCnae').focus();
    return;
  }
  if (lib && !d.fake && soDig(d.cnpj).length !== 14) {
    toast('Informe o CNPJ do prestador ou use o prestador fictício');
    return;
  }
  if (M && lib !== nfseLib()) {
    Object.assign(emp(), { nfseLib: lib, nfseLibEm: Date.now(), nfseLibPor: st.user.nome });
  }
  db.config.nfse = d;
  save();
  closeSheet();
  if (!lib && st.view === 'fiscal') st.view = 'inicio';
  render();
  toast('NFS-e: configuração salva');
  openSettings();
}

/* ---- montar a nota ---- */
const _nfIbge = {};
async function nfseIbgeCep(cep) {
  cep = soDig(cep);
  if (cep.length !== 8) return '';
  if (_nfIbge[cep]) return _nfIbge[cep];
  try {
    const r = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
    const j = await r.json();
    return (_nfIbge[cep] = (j && j.ibge) || '');
  } catch (e) {
    return '';
  }
}
function nfseDisc(tipo, d) {
  const cf = nfseCfg();
  let t;
  if (tipo === 'mens')
    t = `Mensalidade de ${mesNomeLongo(d.competencia)}${d.planoNome ? ' - plano ' + d.planoNome : ''} (nº ${d.numero})`;
  else
    t =
      (d.itens && d.itens.length
        ? d.itens
            .map(i => (i.qtd && i.qtd != 1 ? i.qtd + 'x ' : '') + (i.nome || i.desc || ''))
            .filter(x => x.trim())
            .join('; ')
        : '') ||
      [d.tipo, d.descricao].filter(Boolean).join(' - ') ||
      'Prestação de serviço';
  return ((cf.disc ? cf.disc + '. ' : '') + t + (tipo === 'mens' ? '' : ` (serviço nº ${d.numero || ''})`)).slice(
    0,
    1900
  );
}
async function nfsePayload(tipo, d) {
  const cf = nfseCfg(),
    c = cli(d.clienteId) || {},
    F = cf.fake,
    [sc, sn] = nfseSug();
  const docT = soDig(c.documento);
  if (!docT && !F) throw new Error(`Cadastre o CPF/CNPJ de ${c.nome || 'cliente'} para emitir a nota`);
  const ibgeT = (await nfseIbgeCep(c.cep)) || (F ? NFSE_SB.ibge : '');
  d.nfseTent = (+d.nfseTent || 0) + 1;
  return [
    {
      idIntegracao: `${tipo === 'mens' ? 'MN' : 'OS'}${d.numero || ''}-${String(d.id).slice(-6)}-${d.nfseTent}`
        .replace(/[^A-Za-z0-9-]/g, '')
        .slice(0, 50),
      prestador: { cpfCnpj: F ? NFSE_SB.cnpj : soDig(cf.cnpj || emp().cnpj) },
      tomador: Object.assign(
        { cpfCnpj: docT || NFSE_SB.tomador, razaoSocial: c.nome || 'Consumidor' },
        c.email ? { email: c.email } : {},
        c.cep || F
          ? {
              endereco: {
                tipoLogradouro: 'Rua',
                logradouro: c.logradouro || c.endereco || 'Não informado',
                numero: c.numero || 'S/N',
                complemento: c.complemento || '',
                tipoBairro: 'Bairro',
                bairro: c.bairro || 'Centro',
                codigoCidade: ibgeT,
                descricaoCidade: c.cidade || '',
                estado: c.uf || '',
                cep: soDig(c.cep) || '00000000'
              }
            }
          : {}
      ),
      servico: [
        {
          codigo: cf.codigo || sc,
          cnae: cf.cnae || sn,
          discriminacao: nfseDisc(tipo, d),
          codigoCidadeIncidencia: F ? NFSE_SB.ibge : cf.ibge,
          iss: { tipoTributacao: 6, exigibilidade: 1, retido: false, aliquota: nv(cf.aliquota) },
          valor: { servico: Math.round(nfseValor(tipo, d) * 100) / 100 }
        }
      ]
    }
  ];
}

/* ---- comunicação (sandbox real ou simulado) ---- */
async function nfseReq(met, cam, corpo, bin) {
  const cf = nfseCfg();
  if (cf.modo === 'simulado') return nfseSim(met, cam, corpo, bin);
  const ctl = new AbortController(),
    to = setTimeout(() => ctl.abort(), 25000);
  let r;
  try {
    r = await fetch(NFSE_SB.url + cam, {
      method: met,
      signal: ctl.signal,
      headers: Object.assign({ 'x-api-key': NFSE_SB.token }, corpo ? { 'Content-Type': 'application/json' } : {}),
      body: corpo ? JSON.stringify(corpo) : undefined
    });
  } catch (e) {
    throw new Error(
      e.name === 'AbortError'
        ? 'O PlugNotas demorou para responder. Tente de novo.'
        : 'Sem conexão com o PlugNotas (internet ou bloqueio do navegador). Use o modo Simulado para testar sem internet.'
    );
  } finally {
    clearTimeout(to);
  }
  if (bin) {
    if (!r.ok) throw new Error('PDF indisponível (' + r.status + ')');
    return new Uint8Array(await r.arrayBuffer());
  }
  let j = null;
  try {
    j = await r.json();
  } catch (e) {}
  if (!r.ok) {
    const e = (j && j.error) || {},
      fs =
        e.data && e.data.fields
          ? Object.entries(e.data.fields).map(([k, v]) => `${NFSE_CAMPOS[k.replace(/\[\d+\]/g, '')] || k}: ${v}`)
          : [];
    throw new Error(
      'PlugNotas: ' + (e.message || (j && j.message) || 'erro ' + r.status) + (fs.length ? ' — ' + fs.join('; ') : '')
    );
  }
  return j;
}
function nfseSim(met, cam, corpo, bin) {
  const acha = id => [...db.servicos, ...mensais()].find(x => x.nfse && x.nfse.id === id);
  return new Promise(ok =>
    setTimeout(() => {
      if (met === 'POST' && cam === '/nfse')
        return ok({
          documents: corpo.map(n => ({
            idIntegracao: n.idIntegracao,
            prestador: n.prestador.cpfCnpj,
            id: 'sim' + uid()
          })),
          message: 'Nota(as) em processamento',
          protocol: 'SIM-' + Date.now()
        });
      const id = cam.split('/').pop(),
        d = acha(id);
      if (cam.startsWith('/nfse/cancelar/')) return ok({ message: 'Cancelamento em processamento' });
      if (!d) return ok([]);
      if (d.nfse.situacao === 'CANCELAMENTO_SOLICITADO')
        return ok([{ id, situacao: 'CANCELADO', mensagem: 'Nota cancelada (simulado)' }]);
      if (d.nfse.numero)
        return ok([{ id, situacao: d.nfse.situacao, numeroNfse: d.nfse.numero, codigoVerificacao: d.nfse.codVer }]);
      db.config.seqNfseSim = (+db.config.seqNfseSim || 0) + 1;
      ok([
        {
          id,
          situacao: 'CONCLUIDO',
          numeroNfse: String(db.config.seqNfseSim),
          serie: 'TST',
          codigoVerificacao: Math.random().toString(36).slice(2, 11).toUpperCase(),
          mensagem: 'Autorizada (simulado)',
          autorizacao: fdate(today())
        }
      ]);
    }, 600)
  );
}

/* ---- ações ---- */
let _nfOcup = false;
function nfseEmitir(tipo, id) {
  if (!pode('financeiro')) {
    toast('Sem permissão para emitir nota');
    return;
  }
  const d = nfseDoc(tipo, id);
  if (!d || _nfOcup) return;
  if (!(nfseValor(tipo, d) > 0)) {
    toast('O valor precisa ser maior que zero');
    return;
  }
  {
    const cf = nfseCfg(),
      cod = cf.codigo || nfseSug()[0];
    if (cod.length !== 6) {
      nfseErroSet(
        tipo,
        id,
        `Código do serviço “${cod}” inválido: precisa ter 6 números (ex.: 060401). Corrija em Configurações › NFS-e.`
      );
      nfseReabrir(tipo, id);
      return;
    }
  }
  if (d.nfse && !['REJEITADO', 'CANCELADO', 'ERRO'].includes(d.nfse.situacao)) {
    toast('Já existe nota para este lançamento');
    return;
  }
  const c = cli(d.clienteId),
    cf = nfseCfg();
  askConfirm(
    `Emitir a NFS-e de ${money(nfseValor(tipo, d))} para ${c ? c.nome : 'o cliente'}${c && c.documento ? ' (' + c.documento + ')' : ' (sem CPF/CNPJ' + (cf.fake ? ': usa tomador fictício' : '') + ')'}? — ${tipo === 'mens' ? 'Mensalidade de ' + mesNomeLongo(d.competencia) : 'Serviço nº ' + (d.numero || '—')} · ${cf.modo === 'simulado' ? 'modo simulado' : 'sandbox PlugNotas'} (teste, sem valor fiscal).`,
    () => nfseEnviar(tipo, id),
    'Emitir nota'
  );
}
async function nfseEnviar(tipo, id) {
  const d = nfseDoc(tipo, id);
  if (!d || _nfOcup) return;
  _nfOcup = true;
  toast('Enviando a nota…');
  try {
    const p = await nfsePayload(tipo, d),
      r = await nfseReq('POST', '/nfse', p),
      doc0 = (r && r.documents && r.documents[0]) || {};
    if (!doc0.id) throw new Error('PlugNotas não devolveu o id da nota');
    const hist = d.nfse ? [...(d.nfseHist || []), d.nfse] : d.nfseHist || [];
    d.nfseHist = hist.slice(-5);
    d.nfse = {
      id: doc0.id,
      idIntegracao: p[0].idIntegracao,
      protocolo: r.protocol || '',
      situacao: 'PROCESSANDO',
      modo: nfseCfg().modo,
      teste: true,
      valor: p[0].servico[0].valor.servico,
      tomador: p[0].tomador.cpfCnpj,
      emitidaEm: Date.now(),
      por: st.user.nome
    };
    nfseErroSet(tipo, id, '');
    save();
    nfseReabrir(tipo, id);
    _nfOcup = false;
    setTimeout(() => nfseConsultar(tipo, id, true), 2500);
  } catch (e) {
    _nfOcup = false;
    nfseErroSet(tipo, id, e.message || 'Erro ao emitir');
    toast('Falha na emissão: veja o motivo na tela');
    console.error(e);
    nfseReabrir(tipo, id);
  }
}
async function nfseConsultar(tipo, id, auto) {
  const d = nfseDoc(tipo, id);
  if (!d || !d.nfse) return;
  try {
    let r = await nfseReq('GET', '/nfse/' + encodeURIComponent(d.nfse.id));
    r = Array.isArray(r) ? r[0] : r;
    if (!r) {
      if (!auto) toast('Nota ainda não encontrada. Tente em instantes.');
      return;
    }
    const rt = r.retorno || {}; // sandbox: status + retorno{numeroNfse,codigoVerificacao,mensagemRetorno,dataAutorizacao}
    Object.assign(d.nfse, {
      situacao: String(r.status || r.situacao || d.nfse.situacao).toUpperCase(),
      numero: String(r.numeroNfse || rt.numeroNfse || d.nfse.numero || ''),
      serie: r.serie || (r.rps && r.rps.serie) || d.nfse.serie || '',
      codVer: r.codigoVerificacao || rt.codigoVerificacao || d.nfse.codVer || '',
      msg: r.mensagem || rt.mensagemRetorno || '',
      autorizada: r.autorizacao || rt.dataAutorizacao || d.nfse.autorizada || '',
      consultadaEm: Date.now()
    });
    save();
    nfseReabrir(tipo, id);
    if (!auto) toast('Situação: ' + (NFSE_ST[d.nfse.situacao] || [d.nfse.situacao])[0]);
  } catch (e) {
    if (!auto) toast(e.message);
  }
}
async function nfsePdf(tipo, id) {
  const d = nfseDoc(tipo, id);
  if (!d || !d.nfse) return;
  const nome = `NFSe-TESTE-${d.nfse.numero || d.nfse.idIntegracao}.pdf`;
  if (d.nfse.modo !== 'simulado') {
    try {
      const u8 = await nfseReq('GET', '/nfse/pdf/' + encodeURIComponent(d.nfse.id), null, true);
      if (u8.length > 500 && String.fromCharCode(...u8.slice(0, 4)) === '%PDF') {
        entregarArquivo(nome, 'application/pdf', u8);
        return;
      }
    } catch (e) {
      console.warn(e);
    }
    toast('PDF do sandbox indisponível: gerando espelho de teste');
  }
  try {
    entregarArquivo(nome, 'application/pdf', nfseEspelho(tipo, d));
  } catch (e) {
    console.error(e);
    toast('Erro ao gerar o PDF');
  }
}
function nfseCancelar(tipo, id) {
  const d = nfseDoc(tipo, id);
  if (!d || !d.nfse || !pode('financeiro')) return;
  askConfirm(
    'Cancelar esta NFS-e de teste?',
    async () => {
      try {
        await nfseReq('POST', '/nfse/cancelar/' + encodeURIComponent(d.nfse.id), {
          codigo: '1',
          motivo: 'Emitida por engano (teste MEPRO APP)'
        });
        d.nfse.situacao = 'CANCELAMENTO_SOLICITADO';
        d.nfse.canceladaEm = Date.now();
        d.nfse.canceladaPor = st.user.nome;
        save();
        nfseReabrir(tipo, id);
        setTimeout(() => nfseConsultar(tipo, id, true), 2500);
      } catch (e) {
        toast(e.message);
      }
    },
    'Cancelar nota'
  );
}

/* ---- espelho em PDF (simulado ou quando o sandbox não devolve PDF) ---- */
function nfseEspelho(tipo, d) {
  const n = d.nfse,
    c = cli(d.clienteId) || {},
    cf = nfseCfg(),
    e = emp(),
    doc = criarPDF(),
    M = doc.M,
    larg = doc.W - 2 * M;
  pdfCabMens(doc, 'NFS-e', n.numero ? 'Nº ' + n.numero : 'Em processamento');
  doc.ret(M, doc.y - 26, larg, 26, '#fdecea');
  doc.texto(M + larg / 2, doc.y - 17, 'NFS-e SEM VALIDADE JURÍDICA — AMBIENTE DE TESTE', 11, {
    bold: true,
    align: 'center',
    cor: '#b3261e'
  });
  doc.y -= 40;
  const kv = (k, v) => {
    doc.texto(M, doc.y - 9, k + ':', 9.5, { cor: '#61727c' });
    doc.texto(M + 140, doc.y - 9, v || '—', 9.5, { max: larg - 140 });
    doc.y -= 15;
  };
  pdfSecao(doc, 'Prestador');
  kv('Nome', e.nome);
  kv('CNPJ', cf.fake ? NFSE_SB.cnpj + ' (fictício)' : fmtDoc(cf.cnpj || e.cnpj));
  kv('Inscrição municipal', cf.im);
  kv('Endereço', enderecoCompleto(e));
  pdfSecao(doc, 'Tomador');
  kv('Nome', c.nome);
  kv('CPF/CNPJ', c.documento ? fmtDoc(c.documento) : n.tomador + ' (fictício)');
  kv('Endereço', enderecoCompleto(c));
  pdfSecao(doc, 'Serviço');
  pdfQuebrar(nfseDisc(tipo, d), 9.5, larg)
    .slice(0, 12)
    .forEach(l => {
      doc.texto(M, doc.y - 9, l, 9.5);
      doc.y -= 13;
    });
  doc.y -= 4;
  kv('Código (LC 116)', cf.codigo || nfseSug()[0]);
  kv('CNAE', cf.cnae || nfseSug()[1]);
  pdfTabela(
    doc,
    [
      { t: 'Descrição', w: larg - 130 },
      { t: 'Valor', w: 130, align: 'right' }
    ],
    [
      { c: ['Valor do serviço', money(n.valor)] },
      { c: [`ISS (${pct(nv(cf.aliquota))}%)`, money((n.valor * nv(cf.aliquota)) / 100)] },
      { c: ['VALOR LÍQUIDO', money(n.valor)], destaque: true }
    ]
  );
  doc.y -= 6;
  kv('Situação', (NFSE_ST[n.situacao] || [n.situacao])[0]);
  kv('Código de verificação', n.codVer);
  kv('Emitida em', fdh(n.emitidaEm));
  kv('ID PlugNotas', n.id);
  kv('Modo', NFSE_MODOS[n.modo] || n.modo);
  return doc.finalizar('NFS-e teste');
}

/* ---- bloco na tela do serviço / mensalidade ---- */
function nfseBloco(tipo, id) {
  const er = _nfErr[tipo + ':' + id],
    eh = er
      ? `<div class="card" style="background:var(--bad-l);color:var(--bad);font-size:13px;margin-bottom:8px">⚠️ <b>Falha na emissão</b> (${fdh(er.em)})<div style="margin-top:4px;color:var(--tx)">${esc(er.m)}</div></div>`
      : '';
  return eh + nfseBlocoN(tipo, id);
}
function nfseBlocoN(tipo, id) {
  if (!nfseOn()) return '';
  const d = nfseDoc(tipo, id);
  if (!d) return '';
  const n = d.nfse,
    P = pode('financeiro');
  if (tipo === 'serv' && osSit(d) !== 'concluida' && !n) return '';
  if (tipo === 'mens' && d.status === 'cancelada' && !n) return '';
  const pode2 = !n || ['REJEITADO', 'CANCELADO', 'ERRO'].includes(n.situacao);
  if (!n)
    return P
      ? `<button class="btn sec w" style="margin-bottom:10px" onclick="nfseEmitir('${tipo}','${id}')">🧾 Emitir NFS-e <span class="tag warn" style="margin-left:4px">teste</span></button>`
      : '';
  const [sl, sc] = NFSE_ST[n.situacao] || [n.situacao, 'warn'];
  return `<div class="card"><b style="font-size:14px">🧾 NFS-e</b> <span class="tag ${sc}">${sl}</span> <span class="tag warn">teste · sem valor fiscal</span>
   ${n.numero ? `<div class="kv"><span>Número</span><span><b>${esc(n.numero)}</b>${n.serie ? ' · série ' + esc(n.serie) : ''}</span></div>` : ''}
   ${n.codVer ? `<div class="kv"><span>Verificação</span><span>${esc(n.codVer)}</span></div>` : ''}
   <div class="kv"><span>Valor</span><span>${money(n.valor)}</span></div>
   <div class="kv"><span>Emitida</span><span>${fdh(n.emitidaEm)}${n.por ? ' por ' + esc(n.por) : ''}</span></div>
   ${n.msg ? `<div class="hint" style="margin:4px 0 0">${esc(n.msg)}</div>` : ''}
   <div class="btns" style="margin-top:8px"><button class="btn sec" onclick="nfseConsultar('${tipo}','${id}')">🔄 Atualizar</button><button class="btn sec" onclick="nfsePdf('${tipo}','${id}')">📄 PDF</button>
   ${P && ['CONCLUIDO', 'PROCESSANDO'].includes(n.situacao) ? `<button class="btn ghost full" onclick="nfseCancelar('${tipo}','${id}')">Cancelar nota</button>` : ''}
   ${P && pode2 ? `<button class="btn full" onclick="nfseEmitir('${tipo}','${id}')">🧾 Emitir de novo</button>` : ''}</div></div>`;
}

/* ================= Menu Fiscal (aba da barra; só aparece com a NFS-e ligada) ================= */
IC.nota = '<path d="M6 2h9l5 5v15H6z"/><path d="M14 2v6h6M9 13h8M9 17h8M9 9h3"/>';
const NFSE_GRP = {
  CONCLUIDO: 'aut',
  PROCESSANDO: 'proc',
  CANCELAMENTO_SOLICITADO: 'canc',
  CANCELADO: 'canc',
  REJEITADO: 'rej',
  ERRO: 'rej'
};
// tudo que tem nota + o que pode ter (serviço concluído / mensalidade paga, com valor)
function nfseLanc() {
  const L = [],
    dt = ms => (ms ? iso(new Date(ms)) : '');
  db.servicos.forEach(s => {
    if (s.nfse || (osSit(s) === 'concluida' && nv(s.valor) > 0))
      L.push({
        tipo: 'serv',
        d: s,
        orig: 'Serviço nº ' + (s.numero || '—'),
        data: s.nfse ? dt(s.nfse.emitidaEm) : s.data || '',
        valor: s.nfse ? nv(s.nfse.valor) : nv(s.valor)
      });
  });
  mensais().forEach(m => {
    if (m.nfse || (m.status === 'paga' && nv(m.valorPago) > 0))
      L.push({
        tipo: 'mens',
        d: m,
        orig: 'Mensalidade ' + mesNome(m.competencia),
        data: m.nfse ? dt(m.nfse.emitidaEm) : m.pagoEm || '',
        valor: m.nfse ? nv(m.nfse.valor) : nv(m.valorPago)
      });
  });
  L.forEach(x => {
    x.g = x.d.nfse ? NFSE_GRP[x.d.nfse.situacao] || 'proc' : 'sem';
    x.c = cli(x.d.clienteId);
  });
  return L.sort(
    (a, b) =>
      (b.data || '').localeCompare(a.data || '') ||
      (b.d.nfse ? b.d.nfse.emitidaEm : 0) - (a.d.nfse ? a.d.nfse.emitidaEm : 0)
  );
}
function vFiscal() {
  if (!nfseOn()) return '<div class="empty">Emissão de notas desligada.</div>';
  const ym = st.mesF || (st.mesF = mesAtual()),
    f = st.f.fiscal || 'todas',
    q = semAcento((st.q.fiscal || '').toLowerCase()).trim(),
    cf = nfseCfg();
  const all = nfseLanc(),
    mes = all.filter(x => (x.data || '').slice(0, 7) === ym),
    cont = g => mes.filter(x => x.g === g),
    soma = l => l.reduce((a, x) => a + x.valor, 0);
  const proc = all.filter(x => x.g === 'proc' || (x.d.nfse && x.d.nfse.situacao === 'CANCELAMENTO_SOLICITADO'));
  let h = `<div class="card" style="background:#fff8e6;border-color:#f3d48a;font-size:12.5px;margin-top:0">🧪 ${esc(NFSE_MODOS[cf.modo] || cf.modo)}. Notas sem valor fiscal.</div>
  <div class="mnmes"><button class="hbtn2" onclick="st.mesF=mesSoma(st.mesF,-1);render()" aria-label="Mês anterior">‹</button><b>${(t => t[0].toUpperCase() + t.slice(1))(mesNomeLongo(ym))}</b><button class="hbtn2" onclick="st.mesF=mesSoma(st.mesF,1);render()" aria-label="Próximo mês">›</button></div>
  <div class="kpis">${kpi(`Autorizadas (${cont('aut').length})`, money(soma(cont('aut'))), 'pos')}${kpi(`Sem nota (${cont('sem').length})`, money(soma(cont('sem'))), cont('sem').length ? 'neg' : '')}${kpi('Processando', cont('proc').length)}${kpi('Rejeitadas / canceladas', cont('rej').length + ' / ' + cont('canc').length)}</div>
  ${proc.length ? `<button class="btn w" style="margin-bottom:8px" onclick="nfseAtualizarTodas()">🔄 Atualizar ${proc.length} nota(s) em processamento</button>` : ''}
  <div class="mnacoes"${isGestor() ? '' : ' style="grid-template-columns:1fr"'}><button class="btn sec" onclick="nfsePdfMes()">📄 Relatório do mês</button>${isGestor() ? `<button class="btn sec" onclick="nfseConfig()">⚙️ Configurar</button>` : ''}</div>`;
  h += chips('fiscal', [
    ['todas', `Emitidas (${mes.filter(x => x.g !== 'sem').length})`],
    ['aut', `Autorizadas (${cont('aut').length})`],
    ['proc', `Processando (${cont('proc').length})`],
    ['rej', `Rejeitadas (${cont('rej').length})`],
    ['canc', `Canceladas (${cont('canc').length})`],
    ['sem', `Sem nota (${cont('sem').length})`]
  ]);
  h += searchBox('fiscal', 'Buscar cliente, nº da nota ou do serviço');
  let l = mes.filter(x => (f === 'todas' ? x.g !== 'sem' : x.g === f));
  if (q)
    l = all.filter(
      x =>
        (f === 'todas' ? x.g !== 'sem' : x.g === f) &&
        semAcento(
          [x.c && x.c.nome, x.orig, x.d.nfse && x.d.nfse.numero, x.d.nfse && x.d.nfse.codVer, x.c && x.c.documento]
            .filter(Boolean)
            .join(' ')
            .toLowerCase()
        ).includes(q)
    );
  if (f === 'sem' && l.length && pode('financeiro'))
    h += `<div class="hint" style="margin:0 0 8px">Serviços concluídos e mensalidades pagas ainda sem nota. Toque para emitir.</div>`;
  return (
    h +
    (l.length
      ? l.map(nfseItem).join('')
      : empty('nota', q ? 'Nada encontrado.' : f === 'sem' ? 'Tudo com nota neste mês. 👍' : 'Nenhuma nota neste mês.'))
  );
}
function nfseItem(x) {
  const n = x.d.nfse,
    [sl, sc] = n ? NFSE_ST[n.situacao] || [n.situacao, 'warn'] : ['Sem nota', ''];
  return `<div class="item" onclick="nfseVer('${x.tipo}','${x.d.id}')"><div class="av" style="border-radius:12px;font-size:11px;line-height:1.1;text-align:center">${n && n.numero ? 'Nº<br>' + esc(String(n.numero).slice(-5)) : '🧾'}</div><div class="b"><div class="t">${esc(x.c ? x.c.nome : '(cliente removido)')}</div><div class="s">${esc(x.orig)} · ${fdate(x.data)}${n && n.por ? ' · ' + esc(n.por) : ''}</div></div><div class="r"><b>${money(x.valor)}</b><span class="tag ${sc}">${sl}</span></div></div>`;
}
function nfseVer(tipo, id) {
  const d = nfseDoc(tipo, id);
  if (!d) return closeSheet();
  const c = cli(d.clienteId),
    n = d.nfse;
  const orig =
    tipo === 'mens' ? `Mensalidade nº ${d.numero} · ${mesNomeLongo(d.competencia)}` : `Serviço nº ${d.numero || '—'}`;
  openSheet(
    n && n.numero ? 'NFS-e nº ' + esc(n.numero) : 'Nota fiscal de serviço',
    `<i class="nfv" hidden></i>
  <div class="card"><div class="kv"><span>${tCli(1)}</span><span><button class="mutlink" onclick="verCliente('${d.clienteId}')">${esc(c ? c.nome : '—')}</button></span></div>
   <div class="kv"><span>CPF/CNPJ</span><span>${c && c.documento ? esc(c.documento) : '<span style="color:var(--warn)">não cadastrado</span>'}</span></div>
   <div class="kv"><span>Origem</span><span><button class="mutlink" onclick="${tipo === 'mens' ? `verMensal('${id}')` : `verServico('${id}')`}">${esc(orig)} ›</button></span></div>
   <div class="kv"><span>Valor</span><span><b>${money(n ? n.valor : nfseValor(tipo, d))}</b></span></div>
   ${n ? `<div class="kv"><span>ID de integração</span><span style="font-size:12px">${esc(n.idIntegracao)}</span></div>${n.protocolo ? `<div class="kv"><span>Protocolo</span><span style="font-size:12px;word-break:break-all">${esc(n.protocolo)}</span></div>` : ''}` : ''}
   <div class="kv"><span>Discriminação</span><span style="white-space:pre-line;font-size:13px">${esc(nfseDisc(tipo, d))}</span></div></div>
  ${nfseBloco(tipo, id) || (n ? '' : '<div class="hint">Só quem tem permissão financeira pode emitir.</div>')}
  ${
    (d.nfseHist || []).length
      ? `<div class="card"><b style="font-size:14px">Tentativas anteriores</b>${d.nfseHist
          .slice()
          .reverse()
          .map(
            h =>
              `<div class="kv"><span>${fdh(h.emitidaEm)}</span><span>${h.numero ? 'nº ' + esc(h.numero) + ' · ' : ''}<span class="tag ${(NFSE_ST[h.situacao] || ['', 'warn'])[1]}">${(NFSE_ST[h.situacao] || [h.situacao])[0]}</span></span></div>`
          )
          .join('')}</div>`
      : ''
  }`
  );
}
async function nfseAtualizarTodas() {
  const l = nfseLanc().filter(x => x.d.nfse && ['PROCESSANDO', 'CANCELAMENTO_SOLICITADO'].includes(x.d.nfse.situacao));
  if (!l.length) return;
  toast(`Consultando ${l.length} nota(s)…`);
  for (const x of l) await nfseConsultar(x.tipo, x.d.id, true);
  render();
  toast('Notas atualizadas');
}
function nfsePdfMes() {
  const ym = st.mesF || mesAtual(),
    l = nfseLanc()
      .filter(x => x.g !== 'sem' && (x.data || '').slice(0, 7) === ym)
      .reverse(),
    aut = l.filter(x => x.g === 'aut');
  try {
    const doc = criarPDF(),
      larg = doc.W - 2 * doc.M;
    pdfCabMens(doc, 'NFS-e', mesNome(ym));
    doc.ret(doc.M, doc.y - 22, larg, 22, '#fdecea');
    doc.texto(doc.M + larg / 2, doc.y - 15, 'AMBIENTE DE TESTE — NOTAS SEM VALIDADE JURÍDICA', 9.5, {
      bold: true,
      align: 'center',
      cor: '#b3261e'
    });
    doc.y -= 32;
    pdfSecao(
      doc,
      `Notas de ${mesNomeLongo(ym)}`,
      `${l.length} emitida(s) · ${aut.length} autorizada(s) · total autorizado ${money(aut.reduce((a, x) => a + x.valor, 0))}`
    );
    pdfTabela(
      doc,
      [
        { t: 'Emissão', w: 62 },
        { t: 'Nº', w: 52 },
        { t: 'Cliente', w: larg - 62 - 52 - 110 - 80 - 80 },
        { t: 'Origem', w: 110 },
        { t: 'Situação', w: 80 },
        { t: 'Valor', w: 80, align: 'right' }
      ],
      l
        .map(x => ({
          c: [
            fdate(x.data),
            x.d.nfse.numero || '—',
            x.c ? x.c.nome : '—',
            x.orig,
            (NFSE_ST[x.d.nfse.situacao] || [x.d.nfse.situacao])[0],
            money(x.valor)
          ]
        }))
        .concat(
          aut.length
            ? [{ c: ['', '', 'TOTAL AUTORIZADO', '', '', money(aut.reduce((a, x) => a + x.valor, 0))], destaque: true }]
            : []
        ),
      { vazio: 'Nenhuma nota emitida neste mês.' }
    );
    entregarArquivo(`NFSe-TESTE-${ym}.pdf`, 'application/pdf', doc.finalizar('NFS-e ' + mesNome(ym)));
  } catch (e) {
    console.error(e);
    toast('Erro ao gerar o PDF');
  }
}
