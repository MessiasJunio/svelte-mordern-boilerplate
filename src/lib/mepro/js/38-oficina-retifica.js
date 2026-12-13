/* ================= OFICINA MECÂNICA + RETÍFICA DE MOTORES =================
   Ficha do serviço na oficina: s.ofic = {km, comb, check[], avarias,            (entrada do veículo)
     ret, comp, motor, nMotor, cil, mancal, biela, plaina, valv, teste, pecas}    (retífica de motor)
   Só aparece quando ehOficina(). */
const OF_COMB = ['Reserva', '1/4', '1/2', '3/4', 'Cheio'];
const OF_CHECK = [
  'Estepe',
  'Macaco / chave de roda',
  'Triângulo',
  'Documento do veículo',
  'Rádio / multimídia',
  'Tapetes',
  'Calotas',
  'Chave reserva'
];
const OF_COMP = [
  'Motor completo',
  'Motor parcial',
  'Cabeçote',
  'Bloco',
  'Virabrequim',
  'Bielas',
  'Comando de válvulas',
  'Bomba injetora / bicos',
  'Outro'
];
const OF_MED = ['STD', '0,25 mm', '0,40 mm', '0,50 mm', '0,75 mm', '1,00 mm'];
const OF_CIL = OF_MED.concat(['Encamisado', 'Só brunido']);
const OF_VALV = ['Assentadas', 'Sedes retificadas', 'Válvulas substituídas', 'Guias substituídas', 'Não mexido'];
const OF_TESTE = ['Não realizado', 'Aprovado', 'Reprovado (trinca)'];
const ofSel = (id, l, v) =>
  `<select class="in" id="${id}"><option value="">—</option>${l.map(x => `<option ${x === v ? 'selected' : ''}>${x}</option>`).join('')}</select>`;
function ofCampos(s) {
  const o = s.ofic || {},
    e = equip(cli(s.clienteId), s.equipId) || {};
  return `<div class="card" style="padding:4px 14px 12px;margin-top:10px"><b style="font-size:14px;display:block;margin-top:8px">🚗 Entrada do veículo</b>
   <div class="row"><div><label>Km na entrada</label><input class="in" id="ofKm" inputmode="numeric" value="${esc(o.km || '')}" placeholder="${esc(e.km || '85000')}" oninput="this.value=this.value.replace(/[^0-9]/g,'')"></div>
   <div><label>Combustível no tanque</label>${ofSel('ofComb', OF_COMB, o.comb)}</div></div>
   <label>Checklist de entrada</label><div class="chips" id="ofCheck" style="margin-top:2px">${OF_CHECK.map(x => `<label class="chip ${(o.check || []).includes(x) ? 'on' : ''}" style="cursor:pointer"><input type="checkbox" value="${x}" ${(o.check || []).includes(x) ? 'checked' : ''} style="display:none" onchange="this.parentNode.classList.toggle('on',this.checked)">${x}</label>`).join('')}</div>
   <label>Avarias / observações na entrada</label><textarea class="in" id="ofAvar" placeholder="Ex: risco na porta traseira esquerda, para-choque trincado, luz de injeção acesa">${esc(o.avarias || '')}</textarea>
  </div>
  <label class="check" style="margin-top:10px"><input type="checkbox" id="ofRet" ${o.ret ? 'checked' : ''} onchange="$('ofRetBox').style.display=this.checked?'':'none'"> ⚙️ Serviço de retífica de motor (ficha técnica)</label>
  <div id="ofRetBox" class="card" style="display:${o.ret ? '' : 'none'};padding:4px 14px 12px;margin-top:8px">
   <div class="row"><div><label>Peça recebida</label>${ofSel('ofComp', OF_COMP, o.comp || { motor: 'Motor completo', cabecote: 'Cabeçote' }[eqCat(e)])}</div><div><label>Motor</label><input class="in" id="ofMotor" value="${esc(o.motor || e.motor || '')}" placeholder="AP 1.8 8V, MWM 4.10…"></div></div>
   <label>Nº do motor</label><input class="in" id="ofNMot" value="${esc(o.nMotor || e.nMotor || '')}" oninput="this.value=this.value.toUpperCase()">
   <div class="row"><div><label>Cilindros</label>${ofSel('ofCil', OF_CIL, o.cil)}</div><div><label>Cabeçote: plaina (mm)</label><input class="in" id="ofPlaina" inputmode="decimal" value="${esc(o.plaina || '')}" placeholder="0,20"></div></div>
   <div class="row"><div><label>Virabrequim: mancal</label>${ofSel('ofMancal', OF_MED.concat(['Não retificado']), o.mancal)}</div><div><label>Virabrequim: biela</label>${ofSel('ofBiela', OF_MED.concat(['Não retificado']), o.biela)}</div></div>
   <div class="row"><div><label>Válvulas / sedes</label>${ofSel('ofValv', OF_VALV, o.valv)}</div><div><label>Teste de trinca / estanqueidade</label>${ofSel('ofTeste', OF_TESTE, o.teste)}</div></div>
   <label>Peças aplicadas (kit, pistões, anéis, bronzinas, juntas…)</label><textarea class="in" id="ofPecas" placeholder="Ex: Kit pistão 0,50 Metal Leve, bronzinas mancal/biela 0,25, jogo de juntas Sabó">${esc(o.pecas || '')}</textarea>
   <div class="hint" style="margin:6px 2px 0">A ficha técnica sai na visualização, no WhatsApp e no PDF do serviço.</div>
  </div>`;
}
function ofLer() {
  if (!$('ofKm')) return null;
  const o = {
    km: val('ofKm'),
    comb: val('ofComb'),
    check: [...document.querySelectorAll('#ofCheck input:checked')].map(x => x.value),
    avarias: val('ofAvar'),
    ret: $('ofRet').checked
  };
  if (o.ret)
    Object.assign(o, {
      comp: val('ofComp'),
      motor: val('ofMotor'),
      nMotor: val('ofNMot'),
      cil: val('ofCil'),
      plaina: val('ofPlaina'),
      mancal: val('ofMancal'),
      biela: val('ofBiela'),
      valv: val('ofValv'),
      teste: val('ofTeste'),
      pecas: val('ofPecas')
    });
  return o.km || o.comb || o.check.length || o.avarias || o.ret ? o : null;
}
/* grava o km e o motor no veículo do cliente */
function ofAtualizarVeiculo(d) {
  const o = d.ofic;
  if (!o) return;
  const e = equip(cli(d.clienteId), d.equipId);
  if (!e) return;
  if (o.km && +o.km > (+e.km || 0)) e.km = o.km;
  if (o.ret && o.motor && !e.motor) e.motor = o.motor;
  if (o.ret && o.nMotor && !e.nMotor) e.nMotor = o.nMotor;
}
function ofPares(s) {
  const o = s && s.ofic;
  if (!o) return { ent: [], ret: [] };
  const ent = [
    ['Km na entrada', o.km ? Number(o.km).toLocaleString('pt-BR') + ' km' : ''],
    ['Combustível', o.comb],
    ['Checklist', (o.check || []).join(', ')],
    ['Avarias / obs.', o.avarias]
  ].filter(x => x[1]);
  const ret = o.ret
    ? [
        ['Peça recebida', o.comp],
        ['Motor', o.motor],
        ['Nº do motor', o.nMotor],
        ['Cilindros', o.cil],
        ['Cabeçote (plaina)', o.plaina ? o.plaina + ' mm' : ''],
        ['Virabrequim – mancal', o.mancal],
        ['Virabrequim – biela', o.biela],
        ['Válvulas / sedes', o.valv],
        ['Teste de trinca', o.teste],
        ['Peças aplicadas', o.pecas]
      ].filter(x => x[1])
    : [];
  return { ent, ret };
}
function ofHtml(s) {
  const { ent, ret } = ofPares(s);
  const kv = l =>
    l
      .map(([k, v]) => `<div class="kv"><span>${k}</span><span style="white-space:pre-line">${esc(v)}</span></div>`)
      .join('');
  return (
    (ent.length
      ? `<div class="card"><b style="font-size:14px">🚗 Entrada do veículo</b><div style="margin-top:6px">${kv(ent)}</div></div>`
      : '') +
    (ret.length
      ? `<div class="card"><b style="font-size:14px">⚙️ Retífica de motor · ficha técnica</b><div style="margin-top:6px">${kv(ret)}</div></div>`
      : '')
  );
}
function ofTexto(s) {
  const { ent, ret } = ofPares(s);
  const t = l => l.map(([k, v]) => `${k}: ${v}`).join('\n');
  return (
    (ent.length ? '\n\n*Entrada do veículo*\n' + t(ent) : '') +
    (ret.length ? '\n\n*Retífica de motor – ficha técnica*\n' + t(ret) : '')
  );
}
function ofPdf(s) {
  const { ent, ret } = ofPares(s);
  const t = l => l.map(([k, v]) => `${k}: ${v}`).join('\n');
  return [
    ent.length ? ['Entrada do veículo', t(ent)] : null,
    ret.length ? ['Retífica de motor – ficha técnica', t(ret)] : null
  ].filter(Boolean);
}
