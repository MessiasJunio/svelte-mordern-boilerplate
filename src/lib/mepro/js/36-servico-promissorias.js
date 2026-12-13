/* ================= SERVIÇOS: PROMISSÓRIAS (CREDIÁRIO) =================
   Campos no serviço: formaPag='promissoria', promEntrada, promEntForma, promIntervalo,
   promParcelas=[{venc,valor,pago,pagoEm}]. s.pago só fica true quando todas as parcelas forem recebidas.
   (s.parcelas continua sendo o nº de parcelas do cartão.) */
const ehPromSv = s => !!s && s.formaPag === 'promissoria';
const svTemProm = () => (db.servicos || []).some(s => ehPromSv(s) && osFeita(s));
/* valor ainda em aberto do serviço (promissória: parcelas não pagas) */
const svAberto = s =>
  ehPromSv(s)
    ? (s.promParcelas || []).filter(p => !p.pago).reduce((a, p) => a + nv(p.valor), 0)
    : s.pago
      ? 0
      : nv(s.valor);

/* ---- formulário (dentro do serviço) ---- */
let svPromEdit = [];
function svPromCampos(s) {
  const pr = ehPromSv(s),
    ps = pr ? s.promParcelas || [] : [],
    pagas = ps.filter(p => p.pago).length;
  return `<label class="check" id="sPromLbl"><input type="checkbox" id="sProm" ${pr ? 'checked' : ''} onchange="svPromUi(1)"> 📝 Gerar promissórias (crediário)</label>
  <div id="sPromBox" class="card" style="display:${pr ? '' : 'none'};padding:4px 14px 12px;margin-top:8px">
   ${pagas ? `<div class="hint" style="margin:6px 0 2px;color:var(--warn)">⚠️ ${pagas} parcela${pagas > 1 ? 's já recebidas' : ' já recebida'}. Se mudar valor, quantidade ou datas, as parcelas alteradas voltam para "a receber".</div>` : ''}
   <div class="row"><div><label>Entrada (R$)</label><input class="in" id="sPEnt" inputmode="decimal" value="${pr && s.promEntrada ? moneyIn(s.promEntrada) : ''}" placeholder="0,00" oninput="svPromGerar()"></div>
   <div><label>Nº de parcelas</label><select class="in" id="sPNParc" onchange="svPromGerar()">${Array.from(
     { length: 24 },
     (_, i) => i + 1
   )
     .map(n => `<option ${n === (ps.length || 3) ? 'selected' : ''}>${n}</option>`)
     .join('')}</select></div></div>
   <div id="sPEntFBox" style="display:${pr && nv(s.promEntrada) > 0 ? '' : 'none'}"><label>Forma de pagamento da entrada</label><select class="in" id="sPEntF">${FORMAS_PAG.map(([k, l]) => `<option value="${k}" ${(s.promEntForma || 'dinheiro') === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
   <div class="row"><div><label>1º vencimento</label><input class="in" type="date" id="sPVenc1" value="${(ps[0] && ps[0].venc) || addMonths(s.data || today(), 1)}" onchange="svPromGerar()"></div>
   <div><label>Intervalo</label><select class="in" id="sPInterv" onchange="svPromGerar()">${[
     [30, 'Mensal'],
     [15, 'Quinzenal'],
     [7, 'Semanal']
   ]
     .map(([v, l]) => `<option value="${v}" ${(+s.promIntervalo || 30) === v ? 'selected' : ''}>${l}</option>`)
     .join('')}</select></div></div>
   <div id="sPParcs" style="margin-top:8px"></div>
   <div class="hint" style="margin:6px 2px 0">As promissórias ficam em <b>Receber</b>, com cobrança pelo WhatsApp, e saem no PDF do serviço com o termo de reconhecimento de dívida.</div>
  </div>`;
}
function svPromUi(trocou) {
  const on = $('sProm') && $('sProm').checked;
  if (on && trocou && $('sPago').checked) {
    $('sPago').checked = false;
    $('sPagBox').style.display = 'none';
  }
  $('sPromBox').style.display = on ? '' : 'none';
  if (on) svPromGerar();
}
function svPagoTroca() {
  if ($('sPago').checked && $('sProm') && $('sProm').checked) {
    $('sProm').checked = false;
    $('sPromBox').style.display = 'none';
  }
}
function svPromGerar() {
  if (!$('sPParcs')) return;
  const t = svValorFinal(),
    ent = Math.min(num(val('sPEnt')), t),
    n = +val('sPNParc') || 1,
    d1 = val('sPVenc1') || addMonths(today(), 1),
    iv = +val('sPInterv') || 30;
  const resto = Math.round((t - ent) * 100),
    base = Math.floor(resto / n);
  svPromEdit = Array.from({ length: n }, (_, i) => ({
    venc: iv === 30 ? addMonths(d1, i) : addDays(d1, i * iv),
    valor: (base + (i < resto - base * n ? 1 : 0)) / 100
  }));
  $('sPEntFBox').style.display = ent > 0 ? '' : 'none';
  $('sPParcs').innerHTML = !(t > 0)
    ? '<div class="hint" style="color:var(--warn)">Informe o valor do serviço para calcular as parcelas.</div>'
    : ent >= t
      ? '<div class="hint" style="color:var(--warn)">A entrada cobre o valor total. Use "Pagamento recebido".</div>'
      : `<div class="hint" style="margin:0 0 4px">${ent ? 'Entrada ' + money(ent) + ' + ' : ''}${n}x · total ${money(t)}</div>` +
        svPromEdit
          .map(
            (p, i) =>
              `<div class="rowl"><span>Parcela ${i + 1}/${n} · vence ${fdate(p.venc)}</span><b>${money(p.valor)}</b></div>`
          )
          .join('');
}
/* lê o formulário e grava as promissórias em d; devolve false se houver erro */
function svPromLer(d, id) {
  const t = d.valor;
  if (!(t > 0)) {
    toast('Informe o valor do serviço para gerar as promissórias');
    return false;
  }
  svPromGerar();
  const ent = Math.min(num(val('sPEnt')), t);
  if (ent >= t) {
    toast('A entrada cobre o valor total — marque "Pagamento recebido"');
    return false;
  }
  const ant = id ? (db.servicos.find(x => x.id === id) || {}).promParcelas || [] : [];
  Object.assign(d, {
    formaPag: 'promissoria',
    parcelas: 0,
    promEntrada: ent,
    promEntForma: ent > 0 ? val('sPEntF') : '',
    promIntervalo: +val('sPInterv') || 30,
    promParcelas: svPromEdit.map((p, i) =>
      ant[i] && ant[i].pago && ant[i].valor === p.valor && ant[i].venc === p.venc
        ? ant[i]
        : Object.assign({ pago: false, pagoEm: '' }, p)
    )
  });
  d.pago = !d.promParcelas.some(p => !p.pago);
  d.pagoEm = d.pago ? today() : '';
  return true;
}

/* ---- visualização, WhatsApp e PDF ---- */
function svPromTag(s) {
  const ab = svAberto(s);
  return ab > 0
    ? `<span class="tag warn">Promissória · falta ${money(ab)}</span>`
    : '<span class="tag ok">Promissórias quitadas</span>';
}
function svPromHtml(s) {
  if (!ehPromSv(s) || !osFeita(s)) return '';
  const ps = s.promParcelas || [],
    fin = pode('financeiro');
  return `<h2>Promissórias</h2><div class="card">${nv(s.promEntrada) > 0 ? `<div class="rowl"><span>Entrada · ${fdate(s.data)}${s.promEntForma ? ' · ' + esc(formaNome(s.promEntForma)) : ''}</span><b>${money(s.promEntrada)} <span class="tag ok">Recebida</span> ${btnRecibo('s', s.id, -1)}</b></div>` : ''}
   ${ps
     .map((p, i) => {
       const [t, k] = situParc(p);
       return `<div class="rowl"><span>${i + 1}/${ps.length} · vence ${fdate(p.venc)}${p.pago ? `<br><small style="color:var(--mut)">recebida em ${fdate(p.pagoEm)}</small>` : ''}</span><b>${money(p.valor)} <span class="tag ${k}">${t}</span>${!p.pago && fin ? ` <button class="btn ok" style="padding:4px 8px;font-size:12px" onclick="receberParcelaSv('${s.id}',${i},true)">Receber</button>` : ''}${p.pago ? ' ' + btnRecibo('s', s.id, i) : ''}</b></div>`;
     })
     .join('')}
   <div class="kv" style="margin-top:6px"><span>Em aberto</span><span><b>${money(svAberto(s))}</b></span></div></div>`;
}
function svPromTexto(s) {
  if (!ehPromSv(s) || !osFeita(s)) return '';
  const ps = s.promParcelas || [];
  return (
    '\nPagamento: Promissória (crediário)' +
    (nv(s.promEntrada) > 0 ? `\nEntrada: ${money(s.promEntrada)}` : '') +
    '\n' +
    ps
      .map(
        (p, i) => `Parcela ${i + 1}/${ps.length}: ${money(p.valor)} – vence ${fdate(p.venc)}${p.pago ? ' ✓ paga' : ''}`
      )
      .join('\n')
  );
}
function svPromPdf(doc, sv, larg) {
  const ps = sv.promParcelas || [],
    M = doc.M;
  pdfSecao(doc, 'Promissórias');
  pdfTabela(
    doc,
    [
      { t: 'Parcela', w: 80 },
      { t: 'Vencimento', w: 110 },
      { t: 'Valor', w: 110, align: 'right' },
      { t: 'Situação', w: larg - 300 }
    ],
    (nv(sv.promEntrada) > 0
      ? [
          {
            c: [
              'Entrada',
              fdate(sv.data),
              money(sv.promEntrada),
              'Recebida' + (sv.promEntForma ? ' – ' + formaNome(sv.promEntForma) : '')
            ]
          }
        ]
      : []
    ).concat(
      ps.map((p, i) => ({
        c: [
          `${i + 1}/${ps.length}`,
          fdate(p.venc),
          money(p.valor),
          p.pago ? 'Recebida em ' + fdate(p.pagoEm) : 'A receber'
        ]
      }))
    )
  );
  pdfQuebrar(
    `Pelo presente, reconheço a dívida de ${money(nv(sv.valor) - nv(sv.promEntrada))} referente ao serviço nº ${sv.numero || ''} e me comprometo a pagá-la nas datas e valores acima.`,
    8.8,
    larg
  ).forEach(l => {
    doc.texto(M, doc.y - 8, l, 8.8, { cor: '#61727c' });
    doc.y -= 12;
  });
  doc.y -= 8;
}

/* ---- contas a receber do setor serviços (promissórias + serviços concluídos não pagos) ---- */
function parcelasServ(incluirPagas) {
  const out = [];
  servsFeitos().forEach(s => {
    if (ehPromSv(s))
      (s.promParcelas || []).forEach((p, i, l) => {
        if (incluirPagas || !p.pago)
          out.push({
            s,
            i,
            n: i + 1,
            tot: l.length,
            venc: p.venc,
            valor: nv(p.valor),
            pago: !!p.pago,
            pagoEm: p.pagoEm || ''
          });
      });
    else if (!s.pago || incluirPagas)
      out.push({ s, i: -1, n: 1, tot: 1, venc: s.data, valor: nv(s.valor), pago: !!s.pago, pagoEm: s.pagoEm || '' });
  });
  return out.sort((a, b) => a.venc.localeCompare(b.venc));
}
/* recebimentos de promissórias no período, no formato de serviço (para o caixa dos relatórios) */
function recebPromServ(P) {
  const out = [];
  servsFeitos()
    .filter(ehPromSv)
    .forEach(s => {
      const ps = s.promParcelas || [];
      if (nv(s.promEntrada) > 0 && inR(s.data, P))
        out.push(
          Object.assign({}, s, {
            valor: nv(s.promEntrada),
            pagoEm: s.data,
            formaPag: s.promEntForma || '',
            tipo: s.tipo + ' · entrada da promissória'
          })
        );
      ps.forEach((p, i) => {
        if (p.pago && inR(p.pagoEm, P))
          out.push(
            Object.assign({}, s, {
              valor: nv(p.valor),
              pagoEm: p.pagoEm,
              formaPag: 'promissoria',
              tipo: s.tipo + ` · parcela ${i + 1}/${ps.length}`
            })
          );
      });
    });
  return out;
}
function receberParcelaSv(id, i, volta) {
  const s = db.servicos.find(x => x.id === id);
  if (!s) return;
  if (i < 0) return marcarPago(id, !volta);
  const p = s.promParcelas[i];
  askConfirm(
    `Confirmar o recebimento da parcela ${i + 1}/${s.promParcelas.length} (${money(p.valor)}) do serviço nº ${s.numero || ''}?`,
    () => {
      p.pago = true;
      p.pagoEm = today();
      p.por = (st.user && st.user.nome) || '';
      if (!s.promParcelas.some(x => !x.pago)) {
        s.pago = true;
        s.pagoEm = today();
      }
      save();
      render();
      reciboOpcoes('s', id, i, true);
    },
    'Receber'
  );
}
function desfazerParcelaSv(id, i) {
  const s = db.servicos.find(x => x.id === id);
  if (!s) return;
  const p = s.promParcelas[i];
  askConfirm(
    `Desfazer o recebimento da parcela ${i + 1}/${s.promParcelas.length}?`,
    () => {
      p.pago = false;
      p.pagoEm = '';
      p.por = '';
      s.pago = false;
      s.pagoEm = '';
      save();
      render();
      toast('Parcela voltou para a receber');
    },
    'Desfazer'
  );
}
function itemParcelaSv(p) {
  const s = p.s,
    c = cli(s.clienteId),
    [t, k] = situParc(p),
    dd = diffDays(p.venc, today());
  const msg = `Olá ${c ? c.nome.split(' ')[0] : ''}! Passando para lembrar ${p.i < 0 ? 'do pagamento' : 'da parcela ' + p.n + '/' + p.tot} de ${money(p.valor)} referente ao serviço nº ${s.numero || ''}${s.tipo ? ' (' + s.tipo.toLowerCase() + ')' : ''}${p.venc < today() ? ', vencida em ' : ', com vencimento em '}${fdate(p.venc)}.${emp().nome ? ' – ' + emp().nome : ''}`;
  const fin = pode('financeiro');
  return `<div class="item" onclick="verServico('${s.id}')"><div class="av" style="border-radius:12px;font-size:12px">${fdateShort(p.venc)}</div><div class="b"><div class="t">${esc(c ? c.nome : '(cliente removido)')}</div><div class="s">Serviço nº ${s.numero || '—'} · ${p.i < 0 ? 'pagamento à vista' : 'promissória ' + p.n + '/' + p.tot}</div><div class="s">${p.pago ? 'Recebida em ' + fdate(p.pagoEm) : p.i < 0 ? `Concluído há ${dd} dia${dd === 1 ? '' : 's'}` : p.venc < today() ? `<b style="color:var(--bad)">Vencida há ${dd} dia${dd === 1 ? '' : 's'}</b>` : p.venc === today() ? 'Vence hoje' : 'Vence em ' + -dd + ' dia' + (dd === -1 ? '' : 's')}</div></div>
  <div class="r"><b>${money(p.valor)}</b><br><span class="tag ${p.i < 0 && !p.pago ? 'warn' : k}">${p.i < 0 && !p.pago ? 'A receber' : t}</span>${fin ? `<div style="display:flex;gap:4px;justify-content:flex-end;margin-top:4px">${!p.pago ? `${c && c.telefone ? `<a class="btn sec" style="padding:4px 8px;font-size:12px" target="_blank" rel="noopener" onclick="event.stopPropagation()" href="${waLink(c.telefone, msg)}">Cobrar</a>` : ''}<button class="btn ok" style="padding:4px 8px;font-size:12px" onclick="event.stopPropagation();receberParcelaSv('${s.id}',${p.i})">Receber</button>` : p.i >= 0 ? `${btnRecibo('s', s.id, p.i)}<button class="btn ghost" style="padding:4px 8px;font-size:12px" onclick="event.stopPropagation();desfazerParcelaSv('${s.id}',${p.i})">Desfazer</button>` : ''}</div>` : ''}</div></div>`;
}
function vReceberSv() {
  if (!pode('financeiro')) return empty('money', 'Você não tem permissão para ver o financeiro.');
  const f = st.f.receber || 'abertas',
    t = today(),
    todas = parcelasServ(true),
    ab = todas.filter(p => !p.pago);
  const flt = {
    vencidas: p => !p.pago && p.i >= 0 && p.venc < t,
    semana: p => !p.pago && p.i >= 0 && p.venc >= t && diffDays(t, p.venc) <= 7,
    abertas: p => !p.pago,
    prom: p => !p.pago && p.i >= 0,
    avista: p => !p.pago && p.i < 0,
    recebidas: p => p.pago && p.i >= 0
  };
  const q = st.q.receber || '',
    l = todas
      .filter(flt[f] || flt.abertas)
      .filter(p => match(q, cli(p.s.clienteId)?.nome, p.s.tipo, 'nº ' + (p.s.numero || '')));
  if (f === 'recebidas') l.sort((a, b) => b.pagoEm.localeCompare(a.pagoEm));
  const v = ab.filter(flt.vencidas);
  let h = `<div class="kpis">${kpi('Total a receber', money(soma(ab, p => p.valor)), '', true)}${kpi('Promissórias vencidas', money(soma(v, p => p.valor)), v.length ? 'neg' : '')}${kpi('Vence em 7 dias', money(soma(ab.filter(flt.semana), p => p.valor)))}${kpi('Serviços não pagos', money(soma(ab.filter(flt.avista), p => p.valor)))}</div>`;
  h += searchBox('receber', 'Buscar por cliente, motivo ou nº do serviço');
  h += chips('receber', [
    ['abertas', `Em aberto (${ab.length})`],
    ['vencidas', `Vencidas (${v.length})`],
    ['semana', 'Próx. 7 dias'],
    ['prom', `Promissórias (${ab.filter(flt.prom).length})`],
    ['avista', `Não pagos (${ab.filter(flt.avista).length})`],
    ['recebidas', 'Recebidas']
  ]);
  if (!l.length)
    return (
      h +
      empty(
        'money',
        f === 'vencidas' ? 'Nenhuma promissória vencida. 👍' : 'Nada por aqui.',
        svTemProm()
          ? ''
          : `<div class="hint" style="margin-top:6px">Para gerar promissórias, conclua um serviço e marque “📝 Gerar promissórias (crediário)” no pagamento.</div>`
      )
    );
  return (
    h +
    `<div class="hint" style="margin:0 2px 8px">${l.length} lançamento${l.length === 1 ? '' : 's'} · ${money(soma(l, p => p.valor))}</div>` +
    l.map(itemParcelaSv).join('')
  );
}
