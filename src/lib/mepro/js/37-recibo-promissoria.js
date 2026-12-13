/* ================= RECIBO DE PAGAMENTO DAS PROMISSÓRIAS (vendas e serviços) =================
   tp: 'v' = venda (db.vendas, parcelas[]), 's' = serviço (db.servicos, promParcelas[]).
   i: índice da parcela; -1 = entrada. Só gera recibo de valor já recebido. */
const _UN = [
  '',
  'um',
  'dois',
  'três',
  'quatro',
  'cinco',
  'seis',
  'sete',
  'oito',
  'nove',
  'dez',
  'onze',
  'doze',
  'treze',
  'quatorze',
  'quinze',
  'dezesseis',
  'dezessete',
  'dezoito',
  'dezenove'
];
const _DZ = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];
const _CT = [
  '',
  'cento',
  'duzentos',
  'trezentos',
  'quatrocentos',
  'quinhentos',
  'seiscentos',
  'setecentos',
  'oitocentos',
  'novecentos'
];
function _ext999(n) {
  if (n === 100) return 'cem';
  const c = Math.floor(n / 100),
    r = n % 100,
    p = [];
  if (c) p.push(_CT[c]);
  if (r) {
    if (r < 20) p.push(_UN[r]);
    else {
      const d = Math.floor(r / 10),
        u = r % 10;
      p.push(_DZ[d] + (u ? ' e ' + _UN[u] : ''));
    }
  }
  return p.join(' e ');
}
function _extInt(n) {
  if (!n) return 'zero';
  const g = [
      [1e9, 'bilhão', 'bilhões'],
      [1e6, 'milhão', 'milhões'],
      [1e3, 'mil', 'mil']
    ],
    p = [];
  let r = n;
  g.forEach(([v, s, pl]) => {
    const q = Math.floor(r / v);
    if (q) {
      p.push(v === 1e3 && q === 1 ? 'mil' : _ext999(q) + ' ' + (q === 1 ? s : pl));
      r %= v;
    }
  });
  if (r) p.push((p.length && (r < 100 || r % 100 === 0) ? 'e ' : '') + _ext999(r));
  return p.join(' ').replace(/ e e /g, ' e ');
}
function valorExtenso(v) {
  const t = Math.round((Number(v) || 0) * 100),
    r = Math.floor(t / 100),
    c = t % 100;
  const sr = r ? _extInt(r) + (r >= 1e6 && r % 1e6 === 0 ? ' de' : '') + (r === 1 ? ' real' : ' reais') : '',
    sc = c ? _ext999(c) + (c === 1 ? ' centavo' : ' centavos') : '';
  return [sr, sc].filter(Boolean).join(' e ') || 'zero real';
}

function rcbDados(tp, id, i) {
  let g, o, ps, ent, entForma, num, ref, total;
  if (tp === 'v') {
    o = (db.vendas || []).find(x => x.id === id);
    if (!o) return null;
    ps = o.parcelas || [];
    ent = nv(o.entrada);
    entForma = '';
    num = o.numero;
    ref = `compra nº ${o.numero}`;
    g = 'a';
    total = totalVenda(o);
  } else {
    o = (db.servicos || []).find(x => x.id === id);
    if (!o) return null;
    ps = o.promParcelas || [];
    ent = nv(o.promEntrada);
    entForma = o.promEntForma ? formaNome(o.promEntForma) : '';
    num = o.numero || '';
    ref = `serviço nº ${num}${o.tipo ? ' (' + o.tipo + ')' : ''}`;
    g = 'o';
    total = nv(o.valor);
  }
  let it;
  if (i < 0) {
    if (!(ent > 0)) return null;
    it = { desc: 'Entrada', valor: ent, venc: o.data, pagoEm: o.data, forma: entForma, por: o.por || '' };
  } else {
    const p = ps[i];
    if (!p || !p.pago) return null;
    it = {
      desc: `Parcela ${i + 1}/${ps.length}`,
      valor: nv(p.valor),
      venc: p.venc,
      pagoEm: p.pagoEm,
      forma: p.forma ? formaNome(p.forma) : '',
      por: p.por || ''
    };
  }
  const pagoTot = ent + ps.filter(p => p.pago).reduce((a, p) => a + nv(p.valor), 0),
    saldo = ps.filter(p => !p.pago).reduce((a, p) => a + nv(p.valor), 0);
  return {
    tp,
    id,
    i,
    o,
    c: cli(o.clienteId) || { nome: tp === 'v' ? 'Consumidor' : 'Cliente' },
    ps,
    ent,
    num,
    ref,
    g,
    total,
    it,
    pagoTot,
    saldo,
    nRec: `${num}-${i < 0 ? 'E' : i + 1}`
  };
}

function gerarPdfReciboProm(R) {
  const doc = criarPDF(),
    M = doc.M,
    W = doc.W,
    larg = W - 2 * M,
    c = R.c,
    AZ = '#2c45d6';
  pdfCabMens(doc, 'RECIBO', 'Nº ' + R.nRec);
  doc.ret(M, doc.y - 34, larg, 34, '#f3f5ff');
  doc.texto(M + 12, doc.y - 22, 'VALOR RECEBIDO', 9, { bold: true, cor: AZ });
  doc.texto(W - M - 12, doc.y - 23, money(R.it.valor), 16, { bold: true, cor: AZ, align: 'right' });
  doc.y -= 48;
  const txt = `Recebemos de ${c.nome}${c.documento ? ', ' + (fmtDoc(c.documento).length > 14 ? 'CNPJ ' : 'CPF ') + fmtDoc(c.documento) : ''}, a importância de ${money(R.it.valor)} (${valorExtenso(R.it.valor)}), referente ${R.i < 0 ? 'à entrada' : 'à ' + R.it.desc.toLowerCase()} da promissória (crediário) d${R.g} ${R.ref}, dando por este recibo plena e geral quitação do valor recebido.`;
  pdfQuebrar(txt, 11, larg).forEach(l => {
    doc.texto(M, doc.y - 10, l, 11);
    doc.y -= 16;
  });
  doc.y -= 10;
  pdfTabela(
    doc,
    [
      { t: 'Descrição', w: larg - 330 },
      { t: 'Vencimento', w: 105 },
      { t: 'Pagamento', w: 105 },
      { t: 'Valor', w: 120, align: 'right' }
    ],
    [{ c: [R.it.desc, fdate(R.it.venc), fdate(R.it.pagoEm), money(R.it.valor)] }]
  );
  [
    ['Forma de pagamento', R.it.forma],
    ['Recebido por', R.it.por]
  ]
    .filter(x => x[1])
    .forEach(([k, v]) => {
      doc.texto(M, doc.y - 9, k + ':', 9.5, { cor: '#61727c' });
      doc.texto(M + 125, doc.y - 9, v, 9.5);
      doc.y -= 14;
    });
  doc.y -= 6;
  pdfSecao(doc, 'Situação da promissória');
  pdfTabela(
    doc,
    [
      { t: 'Parcela', w: 80 },
      { t: 'Vencimento', w: 110 },
      { t: 'Valor', w: 110, align: 'right' },
      { t: 'Situação', w: larg - 300 }
    ],
    (R.ent > 0 ? [{ c: ['Entrada', fdate(R.o.data), money(R.ent), 'Recebida'] }] : []).concat(
      R.ps.map((p, k) => ({
        c: [
          `${k + 1}/${R.ps.length}`,
          fdate(p.venc),
          money(p.valor),
          p.pago ? 'Recebida em ' + fdate(p.pagoEm) : 'A receber'
        ],
        destaque: k === R.i
      }))
    )
  );
  [
    ['Valor total', money(R.total)],
    ['Total já pago', money(R.pagoTot)],
    ['Saldo devedor', R.saldo > 0 ? money(R.saldo) : 'QUITADO']
  ].forEach(([k, v], j) => {
    doc.texto(W - M - 130, doc.y - 10, k, j === 2 ? 10.5 : 9.5, {
      align: 'right',
      bold: j === 2,
      cor: j === 2 ? '#16232b' : '#61727c'
    });
    doc.texto(W - M - 5, doc.y - 10, v, j === 2 ? 11 : 9.5, {
      align: 'right',
      bold: j === 2,
      cor: j === 2 ? (R.saldo > 0 ? '#c62828' : '#2e7d32') : '#16232b'
    });
    doc.y -= j === 2 ? 20 : 15;
  });
  doc.garantir(120);
  doc.y -= 10;
  doc.texto(
    M,
    doc.y - 8,
    `${emp().cidade ? emp().cidade + ', ' : ''}${new Date((R.it.pagoEm || today()) + 'T12:00').toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })}.`,
    9.5
  );
  doc.y -= 70;
  const cw = (larg - 40) / 2,
    x = M + (larg - cw) / 2;
  doc.linha(x, doc.y, x + cw, doc.y, '#16232b', 0.8);
  doc.texto(x + cw / 2, doc.y - 13, emp().nome || 'Assinatura', 9.5, { bold: true, align: 'center' });
  if (docTxt(emp())) doc.texto(x + cw / 2, doc.y - 26, docTxt(emp()), 8.5, { align: 'center', cor: '#61727c' });
  return doc.finalizar('Recibo ' + R.nRec);
}
const rcbNome = R =>
  `Recibo-${R.nRec}-${semAcento(R.c.nome)
    .replace(/[^a-z0-9]+/gi, '-')
    .replace(/^-|-$/g, '')}.pdf`;
const rcbMsg = R =>
  `Olá ${R.c.nome.split(' ')[0]}! Segue o recibo de pagamento ${R.i < 0 ? 'da entrada' : 'da ' + R.it.desc.toLowerCase()} (${money(R.it.valor)}) referente ${R.g === 'a' ? 'à' : 'ao'} ${R.ref}, recebido em ${fdate(R.it.pagoEm)}.${R.saldo > 0 ? ' Saldo restante: ' + money(R.saldo) + '.' : ' Sua promissória está quitada. ✅'} Obrigado!${emp().nome ? ' – ' + emp().nome : ''}`;

/* baixa o PDF */
function reciboProm(tp, id, i) {
  const R = rcbDados(tp, id, i);
  if (!R) return toast('Recibo disponível só para valores já recebidos');
  try {
    entregarArquivo(rcbNome(R), 'application/pdf', gerarPdfReciboProm(R));
  } catch (e) {
    console.error(e);
    toast('Erro ao gerar o recibo');
  }
}
/* envia o PDF pelo WhatsApp: APK (ponte nativa) > compartilhamento do celular > baixa o PDF e abre a conversa */
async function reciboPromWa(tp, id, i) {
  const R = rcbDados(tp, id, i);
  if (!R) return toast('Recibo disponível só para valores já recebidos');
  let u8;
  try {
    u8 = gerarPdfReciboProm(R);
  } catch (e) {
    console.error(e);
    return toast('Erro ao gerar o recibo');
  }
  enviarPdfWhats(rcbNome(R), u8, R.c.telefone, rcbMsg(R));
}
async function enviarPdfWhats(nome, u8, tel, msg) {
  if (window.Android && typeof Android.compartilharWhats === 'function') {
    Android.compartilharWhats(nome, 'application/pdf', bytesParaBase64(u8), phoneDigits(tel || ''), msg);
    return;
  }
  try {
    const f = new File([u8], nome, { type: 'application/pdf' });
    if (navigator.canShare && navigator.canShare({ files: [f] })) {
      await navigator.share({ files: [f], title: nome, text: msg });
      return;
    }
  } catch (e) {
    if (e && e.name === 'AbortError') return;
    console.warn(e);
  }
  entregarArquivo(nome, 'application/pdf', u8);
  if (tel) {
    toast('PDF salvo. Na conversa do WhatsApp, toque no 📎 e anexe o PDF.');
    setTimeout(() => window.open(waLink(tel, msg + '\n\n(PDF em anexo)'), '_blank'), 900);
  } else toast('PDF salvo. Cliente sem telefone cadastrado para o WhatsApp.');
}

/* botão pequeno usado nas listas */
const btnRecibo = (tp, id, i) =>
  `<button class="btn sec" style="padding:4px 8px;font-size:12px" onclick="event.stopPropagation();reciboOpcoes('${tp}','${id}',${i})">🧾 Recibo</button>`;
/* tela de opções do recibo (também aberta logo após registrar um recebimento) */
function reciboOpcoes(tp, id, i, depois) {
  const R = rcbDados(tp, id, i);
  if (!R) return toast('Recibo disponível só para valores já recebidos');
  const volta = tp === 'v' ? `verVenda('${id}')` : `verServico('${id}')`;
  openSheet(
    '🧾 Recibo de pagamento',
    `${depois ? '<div class="hint" style="margin-top:0;color:var(--ok)">✓ Recebimento registrado.</div>' : ''}
  <div class="card"><div class="kv"><span>Recibo</span><span>Nº ${esc(R.nRec)}</span></div>
   <div class="kv"><span>${tCli(1)}</span><span>${esc(R.c.nome)}</span></div>
   <div class="kv"><span>Referente</span><span>${esc(R.it.desc)} · ${esc(R.ref)}</span></div>
   <div class="kv"><span>Pago em</span><span>${fdate(R.it.pagoEm)}</span></div>
   <div class="total"><span>Valor</span><span>${money(R.it.valor)}</span></div>
   <div class="kv"><span>Saldo restante</span><span>${R.saldo > 0 ? `<b style="color:var(--warn)">${money(R.saldo)}</b>` : '<span class="tag ok">Quitada</span>'}</span></div></div>
  <div class="btns"><button class="btn full" onclick="reciboPromWa('${tp}','${id}',${i})">${ic('wa')}Enviar recibo (PDF) no WhatsApp</button>
  <button class="btn sec full" onclick="reciboProm('${tp}','${id}',${i})">📄 Baixar recibo em PDF</button>
  <button class="btn ghost full" onclick="${volta}">Voltar</button></div>
  ${R.c.telefone ? '' : '<div class="hint">Este cliente não tem telefone cadastrado — o envio abre o compartilhamento do celular.</div>'}`
  );
}
