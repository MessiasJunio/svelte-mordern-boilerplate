/* ================= LICENÇAS ================= */
function fimDoDiaMs(d) {
  const [y, m, dd] = d.split('-').map(Number);
  return new Date(y, m - 1, dd, 23, 59, 59, 999).getTime();
}
function licInfo(e) {
  const L = e && e.licenca;
  if (!L || !L.ate) return { status: 'sem', L: L || {} };
  if (!L.ativa) return { status: 'suspensa', ate: L.ate, L };
  const dias = diffDays(today(), L.ate);
  return { status: dias < 0 ? 'vencida' : 'ativa', ate: L.ate, dias, L };
}
const licencaValida = e => licInfo(e).status === 'ativa';
const empAtiva = e => !e || e.ativa !== false; // empresa desativada pelo master (e.ativa===false)
function vEmpDesativada(e) {
  return `<div class="card" style="text-align:center;padding:22px 18px;margin-top:10px">
    <div style="width:64px;height:64px;border-radius:50%;background:var(--bad-l);color:var(--bad);display:grid;place-items:center;margin:0 auto 10px;font-size:30px">⏻</div>
    <h2 style="margin:0 0 8px;font-size:19px">Empresa desabilitada</h2>
    <div style="font-size:14.5px;line-height:1.5">A empresa <b>${esc(e.nome)}</b> foi desabilitada pelo administrador do sistema.<br>O acesso ao aplicativo está bloqueado.</div>
    <div class="warnbar" style="margin:14px 0 4px;text-align:left"><b>O que fazer:</b> entre em contato com o suporte do aplicativo. Seus dados continuam guardados e voltam a aparecer quando a empresa for reativada.</div></div>
    <div class="card">${contatoSuporteHtml(e)}</div>
    <button class="btn sec w" onclick="logout()">Sair</button>`;
}
function licTag(e) {
  const i = licInfo(e);
  if (i.status === 'ativa')
    return i.dias <= 15
      ? `<span class="tag warn">Vence ${i.dias === 0 ? 'hoje' : 'em ' + i.dias + 'd'}</span>`
      : `<span class="tag ok">Licença até ${fdateShort(i.ate)}</span>`;
  return `<span class="tag bad">${i.status === 'vencida' ? 'Licença vencida' : i.status === 'suspensa' ? 'Licença suspensa' : 'Sem licença'}</span>`;
}
function licDot(e) {
  const ok = licencaValida(e);
  return `<i class="ldot ${ok ? 'ok' : 'bad'}" title="${ok ? 'Licença válida' : 'Licença inválida'}"></i>`;
}
function licTexto(e) {
  const i = licInfo(e);
  return i.status === 'ativa'
    ? `Ativa até ${fdate(i.ate)}${i.dias <= 15 ? ` (vence ${i.dias === 0 ? 'hoje' : 'em ' + i.dias + ' dia' + (i.dias === 1 ? '' : 's')})` : ''}`
    : i.status === 'vencida'
      ? `Vencida em ${fdate(i.ate)}`
      : i.status === 'suspensa'
        ? 'Suspensa pelo administrador'
        : 'Não ativada';
}
function contatoSuporteHtml(e) {
  const sp = root.suporte || {},
    nome = sp.nome || 'Suporte MEPRO APP';
  const msg = `Olá! Preciso renovar a licença do MEPRO APP da empresa ${e.nome || ''}${docEmp(e) ? ' (' + docTxt(e) + ')' : ''}.`;
  let h = `<div class="kv"><span>Suporte</span><span><b>${esc(nome)}</b></span></div>`;
  if (sp.whatsapp) h += `<div class="kv"><span>WhatsApp</span><span>${esc(fmtTel(sp.whatsapp))}</span></div>`;
  if (sp.email) h += `<div class="kv"><span>E-mail</span><span>${esc(sp.email)}</span></div>`;
  if (sp.horario) h += `<div class="kv"><span>Atendimento</span><span>${esc(sp.horario)}</span></div>`;
  h +=
    `<div class="btns"><button class="btn ok ${sp.email ? '' : 'full'}" onclick="abrirSuporte()">❓ Ajuda e suporte</button>` +
    (sp.email
      ? `<a class="btn sec" href="mailto:${esc(sp.email)}?subject=${encodeURIComponent('Renovação de licença MEPRO APP – ' + (e.nome || ''))}&body=${encodeURIComponent(msg)}">E-mail</a>`
      : '') +
    `</div>`;
  return h;
}
function vLicencaBloqueada() {
  const e = emp(),
    i = licInfo(e);
  if (!empAtiva(e)) return vEmpDesativada(e);
  const titulo =
    i.status === 'vencida' ? 'Licença vencida' : i.status === 'suspensa' ? 'Licença suspensa' : 'Licença não ativada';
  const det =
    i.status === 'vencida'
      ? `A licença de uso da empresa <b>${esc(e.nome)}</b> venceu em <b>${fdate(i.ate)}</b>.`
      : i.status === 'suspensa'
        ? `A licença de uso da empresa <b>${esc(e.nome)}</b> está suspensa.`
        : `A empresa <b>${esc(e.nome)}</b> ainda não possui uma licença de uso ativa.`;
  return `<div class="card" style="text-align:center;padding:22px 18px;margin-top:10px">
    <div style="width:64px;height:64px;border-radius:50%;background:var(--bad-l);color:var(--bad);display:grid;place-items:center;margin:0 auto 10px"><svg viewBox="0 0 24 24" width="32" height="32"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg></div>
    <h2 style="margin:0 0 8px;font-size:19px">${titulo}</h2>
    <div style="font-size:14.5px;line-height:1.5">${det}<br>O acesso aos clientes, orçamentos, serviços e agenda está bloqueado até a renovação.</div>
    <div class="warnbar" style="margin:14px 0 4px;text-align:left"><b>O que fazer:</b> procure o suporte do aplicativo para renovar a licença. Seus dados continuam guardados com segurança e voltam a aparecer assim que a licença for renovada.</div></div>
    <div class="card">${contatoSuporteHtml(e)}</div>
    <button class="btn sec w" onclick="logout()">Sair</button>`;
}
function estenderLic(m) {
  const atual = $('eLicAte').value,
    base = atual && atual > today() ? atual : today();
  $('eLicAte').value = addMonths(base, m);
  $('eLicAtiva').checked = true;
  infoLic();
}
function infoLic() {
  const d = $('eLicAte').value,
    at = $('eLicAtiva').checked,
    h = $('eLicInfo');
  if (!h) return;
  if (!at) {
    h.innerHTML = '<span style="color:var(--bad)">Licença desativada – os usuários da empresa ficam bloqueados.</span>';
    return;
  }
  if (!d) {
    h.textContent = 'Informe a data de validade.';
    return;
  }
  const n = diffDays(today(), d);
  h.innerHTML =
    n < 0
      ? `<span style="color:var(--bad)">Data já passou – a empresa ficará bloqueada.</span>`
      : `Válida por mais <b>${n}</b> dia${n === 1 ? '' : 's'} (até ${fdate(d)}).`;
}
function suporteForm() {
  if (!soMaster()) return;
  const sp = root.suporte || {};
  openSheet(
    'Suporte do aplicativo',
    `
  <div class="hint" style="margin-top:0">Estes contatos aparecem para os usuários quando a licença da empresa estiver vencida.</div>
  <label>Nome do suporte</label><input class="in" id="spNome" value="${esc(sp.nome || 'Suporte MEPRO APP')}">
  <label>WhatsApp</label><input class="in" id="spWa" type="tel" inputmode="tel" data-mask="tel" value="${esc(fmtTel(sp.whatsapp))}" placeholder="(92) 99999-9999">
  <label>E-mail</label><input class="in" id="spMail" type="email" value="${esc(sp.email)}">
  <label>CPF/CNPJ do emissor (recibo da assinatura)</label><input class="in" id="spDoc" value="${esc(sp.doc)}" placeholder="Opcional">
  <label>Cidade (recibo da assinatura)</label><input class="in" id="spCid" value="${esc(sp.cidade)}" placeholder="Ex: Manaus - AM">
  <label>Horário de atendimento</label><input class="in" id="spHor" value="${esc(sp.horario)}" placeholder="Seg a sex, 8h às 18h">
  <div class="btns"><button class="btn full" onclick="salvarSuporte()">${ic('check')}Salvar</button><button class="btn sec full" onclick="openSettings()">Voltar</button></div>`
  );
}
function salvarSuporte() {
  if (!soMaster()) return;
  if (!telValido(val('spWa'))) {
    toast('WhatsApp incompleto: use DDD + número');
    return;
  }
  const d = {
    nome: val('spNome'),
    whatsapp: fmtTel(val('spWa')),
    email: val('spMail'),
    horario: val('spHor'),
    doc: val('spDoc'),
    cidade: val('spCid'),
    atualizado: Date.now()
  };
  root.suporte = d;
  FBM.setDoc(dref('sistema/suporte'), d)
    .then(() => toast('Contato do suporte salvo'))
    .catch(e => toast(msgErro(e)));
  openSettings();
}
function cardLicencasMaster() {
  if (!isMaster()) return '';
  const l = root.empresas
    .filter(e => {
      const i = licInfo(e);
      return i.status !== 'ativa' || i.dias <= 15;
    })
    .sort((a, b) => (licInfo(a).ate || '').localeCompare(licInfo(b).ate || ''));
  if (!l.length) return '';
  return (
    `<h2>Licenças que precisam de atenção</h2>` +
    l
      .map(
        e =>
          `<div class="item" onclick="formEmpresa('${e.id}')"><div class="av" style="border-radius:12px">${esc(initials(e.nome))}</div><div class="b"><div class="t">${esc(e.nome)}</div><div class="s">${licTexto(e)}</div></div><div class="r">${licTag(e)}</div></div>`
      )
      .join('')
  );
}
/* ===== Planos de assinatura: tabela padrão (planilha "MEPRO APP — Tabela de planos"); o master edita em sistema/planos (29 abrirTabelaPlanos) ===== */
const PLANOS_PADRAO = [
  {
    id: 'gratis',
    nome: 'Teste grátis (1º mês)',
    maxU: 3,
    mensal: 0,
    gratis: true,
    meses: 1,
    desc: 'Para empresas que estão começando: 1 mês sem custo, uma vez por empresa'
  },
  { id: 'start', nome: 'Start', maxU: 3, mensal: 69 },
  { id: 'equipe', nome: 'Equipe', maxU: 10, mensal: 149 },
  { id: 'empresa', nome: 'Empresa', maxU: 25, mensal: 299 },
  { id: 'business', nome: 'Business', maxU: 50, mensal: 549 },
  { id: 'corporativo', nome: 'Corporativo', maxU: 100, mensal: 1190 },
  { id: 'enterprise', nome: 'Enterprise', maxU: 300, mensal: 0, porUsuario: 12 }
];
const PLANO_MESES_ANUAL = 10; // anual = 12 meses pelo preço de 10
function planosLista() {
  const l = root.planos && root.planos.lista;
  return Array.isArray(l) && l.length ? l : PLANOS_PADRAO;
}
function planoCat(id) {
  return id ? planosLista().find(p => p.id === id) || null : null;
}
function planoMensal(p, maxU) {
  return p ? (p.porUsuario ? nv(p.porUsuario) * (Number(maxU) || p.maxU) : nv(p.mensal)) : 0;
}
/* adicional do robô de atendimento: só p/ empresa com licenca.plano.robo (marcado pelo master); valor mensal em sistema/planos.roboAdic */
const ROBO_ADIC_PADRAO = 9.9;
function roboAdic() {
  const v = root.planos && root.planos.roboAdic;
  return v != null && v !== '' ? nv(v) : ROBO_ADIC_PADRAO;
}
function planoValorCiclo(p, ciclo, maxU, robo) {
  const c = Number(ciclo) || 1,
    m = planoGratis(p) ? 0 : planoMensal(p, maxU) + (robo ? roboAdic() : 0);
  return Math.round(m * (c === 12 ? PLANO_MESES_ANUAL : c) * 100) / 100;
}
const planoGratis = p => !!(p && p.gratis);
function planoEmp(e) {
  return ((e && e.licenca) || {}).plano || {};
}
/* limite de usuários: conta ativos da empresa (proprietário + funcionários; master não conta) */
function usuariosAtivosEmp(eid, exceto) {
  return root.usuarios.filter(u => u.empresaId === eid && u.ativo !== false && u.perfil !== 'master' && u.id !== exceto)
    .length;
}
function limiteUsuarios(eid, exceto) {
  const P = planoEmp(root.empresas.find(x => x.id === eid)),
    max = Number(P.maxU) || 0,
    usados = usuariosAtivosEmp(eid, exceto);
  return { max, usados, livre: !max || usados < max, nome: P.nome || '' };
}
function checarLimiteUsuarios(eid, exceto) {
  const L = limiteUsuarios(eid, exceto);
  if (L.livre) return true;
  toast(
    `Limite do plano ${L.nome} atingido: ${L.usados} de ${L.max} usuários ativos. ${isMaster() ? 'Altere o plano da empresa para liberar mais usuários.' : 'Fale com o suporte para mudar de plano.'}`
  );
  return false;
}
function limiteUsuTxt(eid) {
  const L = limiteUsuarios(eid);
  return L.max ? `plano ${esc(L.nome)}: ${L.usados} de ${L.max} usuários ativos` : '';
}
/* custo de operação estimado do plano (só informativo; planilha "MEPRO APP — Tabela de planos", abas Planos/Premissas) */
const PLANO_TAXA = 0.1; // imposto (~6% Simples) + taxa de pagamento (~4%)
const PLANO_FB_ALVO = 0.2; // ideal: Firebase até 20% do preço
const FB_PONTOS = [
  [3, 2, 5],
  [10, 8, 15],
  [25, 25, 45],
  [50, 70, 110],
  [100, 200, 280],
  [300, 600, 1800]
]; // usuários → Firebase mín/máx R$/mês
[
  ['gratis', 2, 5],
  ['start', 2, 5],
  ['equipe', 8, 15],
  ['empresa', 25, 45],
  ['business', 70, 110],
  ['corporativo', 200, 280],
  ['enterprise', 600, 1800]
].forEach(([id, a, b]) => {
  const p = PLANOS_PADRAO.find(x => x.id === id);
  if (p) {
    p.fbMin = a;
    p.fbMax = b;
  }
});
/* robô de atendimento: Cloudflare Worker grátis até ~20 empresas com robô (100 mil req/dia, 50 subrequisições por execução do cron); depois Workers Paid US$5/mês (~R$30 c/ IOF) rateado + excedente */
const CF_PONTOS = [
  [3, 0, 2],
  [10, 0, 3],
  [25, 0, 5],
  [50, 1, 8],
  [100, 2, 15],
  [300, 5, 40]
]; // usuários → Cloudflare mín/máx R$/mês por empresa
[
  ['gratis', 0, 2],
  ['start', 0, 2],
  ['equipe', 0, 3],
  ['empresa', 0, 5],
  ['business', 1, 8],
  ['corporativo', 2, 15],
  ['enterprise', 5, 40]
].forEach(([id, a, b]) => {
  const p = PLANOS_PADRAO.find(x => x.id === id);
  if (p) {
    p.cfMin = a;
    p.cfMax = b;
  }
});
function pontosEst(P, n) {
  n = Math.max(1, Number(n) || 1);
  if (n <= P[0][0]) return { min: P[0][1], max: P[0][2] };
  for (let i = 1; i < P.length; i++)
    if (n <= P[i][0]) {
      const a = P[i - 1],
        b = P[i],
        t = (n - a[0]) / (b[0] - a[0]);
      return { min: Math.round(a[1] + t * (b[1] - a[1])), max: Math.round(a[2] + t * (b[2] - a[2])) };
    }
  const l = P[P.length - 1];
  return { min: Math.round((l[1] * n) / l[0]), max: Math.round((l[2] * n) / l[0]) };
}
const fbEstimado = n => pontosEst(FB_PONTOS, n),
  cfEstimado = n => pontosEst(CF_PONTOS, n);
function planoCustos(p, maxU) {
  const mx = Number(maxU) || Number(p.maxU) || 1,
    pr = planoMensal(p, mx),
    dv = v => v != null && v !== '';
  const okF = x => x && dv(x.fbMin) && dv(x.fbMax),
    okC = x => x && dv(x.cfMin) && dv(x.cfMax),
    pad = PLANOS_PADRAO.find(x => x.id && x.id === p.id && x.maxU === Number(p.maxU)),
    mesmo = mx === Number(p.maxU);
  const rF = okF(p) ? p : pad,
    rC = okC(p) ? p : pad,
    tem = okF(rF) && mesmo,
    temC = okC(rC) && mesmo;
  const fb = tem ? { min: nv(rF.fbMin), max: nv(rF.fbMax) } : fbEstimado(mx),
    cf = temC ? { min: nv(rC.cfMin), max: nv(rC.cfMax) } : cfEstimado(mx);
  const taxa = Math.round(pr * PLANO_TAXA * 100) / 100,
    custo = fb.max; // Cloudflare só de quem usa o robô (coberto pelo adicional roboAdic); WhatsApp: cada empresa paga a Meta pelo próprio número
  return {
    preco: pr,
    fbMin: fb.min,
    fbMax: fb.max,
    cfMin: cf.min,
    cfMax: cf.max,
    custoMax: custo,
    estimado: !tem,
    cfEstimado: !temC,
    taxa,
    liquido: Math.round((pr - custo - taxa) * 100) / 100,
    pct: pr ? fb.max / pr : null,
    pctTotal: pr ? custo / pr : null
  };
}
function custoPlanoHtml(p, maxU) {
  const c = planoCustos(p, maxU),
    alto = c.pct != null && c.pct > PLANO_FB_ALVO,
    altoT = c.pctTotal != null && c.pctTotal > PLANO_FB_ALVO + 0.05;
  return `Custo estimado: Firebase ${money(c.fbMin)}–${money(c.fbMax)}/mês${c.pct != null ? ` (<b${alto ? ' style="color:var(--bad)"' : ''}>${Math.round(c.pct * 100)}%</b> do preço)` : ''} · 🤖 robô (só quem contrata: Cloudflare ${money(c.cfMin)}–${money(c.cfMax)}/mês, adicional ${money(roboAdic())}/mês)${c.estimado || c.cfEstimado ? ' · calculado pelo nº de usuários' : ''}${c.preco ? ` · custo total até ${money(c.custoMax)} (<b${altoT ? ' style="color:var(--bad)"' : ''}>${Math.round(c.pctTotal * 100)}%</b>) · impostos e taxas ${money(c.taxa)} · líquido ~<b${c.liquido < 0 ? ' style="color:var(--bad)"' : ''}>${money(c.liquido)}</b>/mês` : ` · sem receita (custo de até ${money(c.custoMax)}/mês por empresa)`}`;
}
