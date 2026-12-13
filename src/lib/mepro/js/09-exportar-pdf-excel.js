/* ================= EXPORTAR RELATÓRIOS (PDF / EXCEL) ================= */
// ---- entrega do arquivo: no app Android usa a ponte nativa ("Salvar como"); no navegador, download comum
function bytesParaBase64(u8) {
  let s = '';
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return btoa(s);
}
function entregarArquivo(nome, mime, u8) {
  if (window.Android && typeof Android.salvar === 'function') {
    Android.salvar(nome, mime, bytesParaBase64(u8));
    toast('Escolha onde salvar o arquivo…');
    return;
  }
  try {
    const url = URL.createObjectURL(new Blob([u8], { type: mime }));
    const a = document.createElement('a');
    a.href = url;
    a.download = nome;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    toast('Arquivo gerado: ' + nome);
  } catch (e) {
    toast('Não foi possível gerar o arquivo');
  }
}
window.arquivoSalvo = () => toast('Arquivo salvo ✓');
window.arquivoErro = () => toast('Não foi possível salvar o arquivo');
function nomeArquivo(ext) {
  const P = periodo(st.rel.tipo, st.rel.ref);
  const lim = t =>
    semAcento(t)
      .replace(/[^a-z0-9]+/gi, '-')
      .replace(/^-|-$/g, '');
  return `Relatorio-${lim(emp().nome || 'MEPRO APP')}-${lim(P.label)}.${ext}`;
}

// ---- dados do relatório (mesmas regras da tela de Relatórios)
function dadosRelatorio() {
  const T = st.rel.tipo,
    P = periodo(T, st.rel.ref),
    B = buckets(T, P),
    fin = pode('financeiro'),
    A = agStats(P);
  const r = {
    titulo: 'Relatório ' + PER_TIPOS.find(x => x[0] === T)[1].toLowerCase(),
    periodo: P.label,
    ini: P.ini,
    fim: P.fim,
    fin,
    A,
    empresa: emp(),
    gerado: new Date().toLocaleString('pt-BR'),
    por: st.user.nome,
    buckets: B.map(b => Object.assign({}, b, { a: agStats(b) }))
  };
  if (fin) {
    r.C = caixa(P);
    r.bc = B.map(b => caixa(b));
    r.mov = [
      ...r.C.receb.map(s => ({
        d: s.pagoEm || s.data,
        tipo: 'Entrada',
        desc: (cli(s.clienteId)?.nome || 'Cliente') + (s.tipo ? ' – ' + s.tipo : ''),
        v: Number(s.valor) || 0
      })),
      ...r.C.desp.map(x => ({
        d: x.data,
        tipo: 'Saída',
        desc: x.descricao + (x.categoria ? ' – ' + x.categoria : ''),
        v: -(Number(x.valor) || 0)
      }))
    ].sort((a, b) => a.d.localeCompare(b.d));
    r.porPeriodo = PER_TIPOS.map(([k, l]) => {
      const c = caixa(periodo(k, today()));
      return { l, ent: c.entradas, sai: c.saidas, saldo: c.saldo, fat: c.faturado, pend: c.vPend };
    });
    r.pendencias = servsFeitos()
      .filter(x => !x.pago)
      .sort((a, b) => a.data.localeCompare(b.data))
      .map(x => ({
        d: x.data,
        cliente: cli(x.clienteId)?.nome || '—',
        tipo: x.tipo + (ehPromSv(x) ? ' (promissória)' : ''),
        v: svAberto(x),
        dias: diffDays(x.data, today())
      }));
    r.servicos = r.C.servs
      .slice()
      .sort((a, b) => a.data.localeCompare(b.data))
      .map(s => ({
        d: s.data,
        cliente: cli(s.clienteId)?.nome || '—',
        tipo: s.tipo,
        v: Number(s.valor) || 0,
        pago: !!s.pago,
        pagoEm: s.pagoEm || '',
        forma: pagTexto(s)
      }));
    {
      const porF = {};
      r.C.receb.forEach(x => {
        const k = x.formaPag || '_';
        porF[k] = porF[k] || { n: 0, v: 0 };
        porF[k].n++;
        porF[k].v += Number(x.valor) || 0;
      });
      r.porForma = [...FORMAS_VEN.map(([k, l]) => ({ l, o: porF[k] })), { l: 'Não informada', o: porF['_'] }]
        .filter(x => x.o)
        .map(x => ({ l: x.l, n: x.o.n, v: x.o.v }));
    }
  }
  r.agenda = db.agendamentos
    .filter(a => inR(a.data, P))
    .sort((a, b) => (a.data + (a.hora || '')).localeCompare(b.data + (b.hora || '')))
    .map(a => ({
      d: a.data,
      h: a.hora || '',
      cliente: cli(a.clienteId)?.nome || '—',
      tipo: a.tipo,
      prof: execNomeAg(a) || '—',
      status:
        a.status === 'concluido'
          ? 'Concluído'
          : a.status === 'cancelado'
            ? 'Cancelado'
            : atrasoAgenda(a)
              ? 'Atrasado'
              : 'Agendado'
    }));
  r.barb = ehBarbearia() ? barbStats(P) : null;
  return r;
}

/* ---------------- PDF (gerador próprio, fonte Helvetica, A4) ---------------- */
const HW = (() => {
  const w = {};
  const s = ' !"#$%&\'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~';
  const v = [
    278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556,
    556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833,
    722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556,
    556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334,
    260, 334, 584
  ];
  for (let i = 0; i < s.length; i++) w[s[i]] = v[i];
  return w;
})();
function pdfTxt(t) {
  // texto -> bytes WinAnsi seguros
  const m = {
    '–': '\x96',
    '—': '\x97',
    '•': '\x95',
    '…': '\x85',
    '“': '\x93',
    '”': '\x94',
    '‘': '\x91',
    '’': '\x92',
    '€': '\x80',
    '✓': 'v',
    '✗': 'x',
    '→': '->',
    '−': '-',
    '·': '\xb7'
  };
  let o = '';
  for (const ch of String(t ?? '')) {
    if (m[ch] !== undefined) o += m[ch];
    else {
      const c = ch.charCodeAt(0);
      o += c < 256 && ch.length === 1 ? ch : '?';
    }
  }
  return o;
}
function pdfLargura(t, tam, negrito) {
  let w = 0;
  for (const ch of String(t)) {
    const b = ch.normalize('NFD')[0];
    w += HW[ch] || HW[b] || 556;
  }
  return ((w * tam) / 1000) * (negrito ? 1.06 : 1);
}
function pdfEsc(s) {
  return s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}
function cortar(t, tam, max, neg) {
  t = String(t ?? '');
  if (pdfLargura(t, tam, neg) <= max) return t;
  while (t.length > 1 && pdfLargura(t + '…', tam, neg) > max) t = t.slice(0, -1);
  return t + '…';
}
function criarPDF() {
  const W = 595.28,
    H = 841.89,
    M = 40;
  const pages = [];
  let ops = [],
    y = H - M;
  const imgs = [];
  const cor = h => {
    const n = parseInt(h.slice(1), 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255].map(x => x.toFixed(3)).join(' ');
  };
  const doc = {
    W,
    H,
    M,
    get y() {
      return y;
    },
    set y(v) {
      y = v;
    },
    novaPagina() {
      if (ops.length) pages.push(ops);
      ops = [];
      y = H - M;
    },
    garantir(h) {
      if (y - h < M + 20) this.novaPagina();
    },
    texto(x, yy, t, tam = 10, o = {}) {
      const f = o.bold ? '/F2' : '/F1';
      const tt = o.max ? cortar(t, tam, o.max, o.bold) : String(t ?? '');
      let xx = x;
      if (o.align === 'right') xx = x - pdfLargura(tt, tam, o.bold);
      else if (o.align === 'center') xx = x - pdfLargura(tt, tam, o.bold) / 2;
      ops.push(
        `BT ${f} ${tam} Tf ${cor(o.cor || '#16232b')} rg ${xx.toFixed(2)} ${yy.toFixed(2)} Td (${pdfEsc(pdfTxt(tt))}) Tj ET`
      );
    },
    ret(x, yy, w, h, fill) {
      ops.push(`${cor(fill)} rg ${x.toFixed(2)} ${yy.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`);
    },
    imagem(x, yy, w, h, dataUrl, pw, ph) {
      let k = imgs.findIndex(i => i.src === dataUrl);
      if (k < 0) {
        imgs.push({ src: dataUrl, pw, ph, bin: atob(dataUrl.split(',')[1]) });
        k = imgs.length - 1;
      }
      ops.push(`q ${w.toFixed(2)} 0 0 ${h.toFixed(2)} ${x.toFixed(2)} ${yy.toFixed(2)} cm /Im${k + 1} Do Q`);
    },
    linha(x1, y1, x2, y2, c = '#dfe6ea', lw = 0.6) {
      ops.push(`${cor(c)} RG ${lw} w ${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S`);
    },
    finalizar(titulo) {
      if (ops.length || !pages.length) pages.push(ops);
      const objs = [];
      const add = s => {
        objs.push(s);
        return objs.length;
      };
      add('<< /Type /Catalog /Pages 2 0 R >>');
      add('');
      add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
      add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
      const kids = [];
      const imRef = imgs.map(im =>
        add(
          `<< /Type /XObject /Subtype /Image /Width ${im.pw} /Height ${im.ph} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.bin.length} >>\nstream\n${im.bin}\nendstream`
        )
      );
      const xo = imRef.length ? ` /XObject << ${imRef.map((r, i) => `/Im${i + 1} ${r} 0 R`).join(' ')} >>` : '';
      pages.forEach((p, i) => {
        const rod = `BT /F1 8 Tf 0.38 0.45 0.49 rg ${M} 22 Td (${pdfEsc(pdfTxt('MEPRO APP · ' + (emp().nome || '') + ' · página ' + (i + 1) + ' de ' + pages.length))}) Tj ET`;
        const content = p.concat([rod]).join('\n');
        const c = add(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
        kids.push(
          add(
            `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >>${xo} >> /Contents ${c} 0 R >>`
          )
        );
      });
      objs[1] = `<< /Type /Pages /Kids [${kids.map(k => k + ' 0 R').join(' ')}] /Count ${kids.length} >>`;
      let out = '%PDF-1.4\n%\xe2\xe3\xcf\xd3\n';
      const offs = [];
      objs.forEach((o, i) => {
        offs.push(out.length);
        out += `${i + 1} 0 obj\n${o}\nendobj\n`;
      });
      const xref = out.length;
      out +=
        `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` +
        offs.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('');
      out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R /Info << /Producer (MEPRO APP) /Title (${pdfEsc(pdfTxt(titulo || 'Relatório MEPRO APP'))}) >> >>\nstartxref\n${xref}\n%%EOF`;
      const u8 = new Uint8Array(out.length);
      for (let i = 0; i < out.length; i++) u8[i] = out.charCodeAt(i) & 255;
      return u8;
    }
  };
  return doc;
}
function pdfLogoCab(doc, h) {
  const e = emp();
  if (!e || !e.logo || !e.logoW) return 0;
  const s = h - 22,
    x = doc.M,
    y = doc.H - h + 11;
  doc.ret(x, y, s, s, '#ffffff');
  const pad = 3,
    k = Math.min((s - 2 * pad) / e.logoW, (s - 2 * pad) / e.logoH),
    w = e.logoW * k,
    hh = e.logoH * k;
  doc.imagem(x + (s - w) / 2, y + (s - hh) / 2, w, hh, e.logo, e.logoW, e.logoH);
  return s + 12;
}
function pdfTabela(doc, cols, linhas, o = {}) {
  // cols: [{t,w,align}]
  const x0 = doc.M,
    lh = 16,
    tam = 8.6;
  const larg = cols.reduce((a, c) => a + c.w, 0);
  const cab = () => {
    doc.garantir(lh * 2);
    doc.ret(x0, doc.y - lh + 4, larg, lh, '#e3f3f8');
    let x = x0;
    cols.forEach(c => {
      doc.texto(c.align === 'right' ? x + c.w - 5 : c.align === 'center' ? x + c.w / 2 : x + 5, doc.y - 7, c.t, tam, {
        bold: true,
        align: c.align,
        max: c.w - 8,
        cor: '#08546a'
      });
      x += c.w;
    });
    doc.y -= lh;
  };
  cab();
  linhas.forEach((l, i) => {
    if (doc.y - lh < doc.M + 20) {
      doc.novaPagina();
      cab();
    }
    if (l.destaque) doc.ret(x0, doc.y - lh + 4, larg, lh, '#f3f6f8');
    let x = x0;
    cols.forEach((c, k) => {
      const v = l.c[k];
      doc.texto(c.align === 'right' ? x + c.w - 5 : c.align === 'center' ? x + c.w / 2 : x + 5, doc.y - 7, v, tam, {
        align: c.align,
        max: c.w - 8,
        bold: !!l.destaque,
        cor: (l.cores && l.cores[k]) || '#16232b'
      });
      x += c.w;
    });
    doc.linha(x0, doc.y - lh + 4, x0 + larg, doc.y - lh + 4, '#eef2f4');
    doc.y -= lh;
  });
  if (!linhas.length) {
    doc.texto(x0 + 5, doc.y - 8, o.vazio || 'Nenhum registro.', 8.6, { cor: '#61727c' });
    doc.y -= lh;
  }
  doc.y -= 8;
}
function pdfSecao(doc, t, sub) {
  doc.garantir(60);
  doc.y -= 6;
  doc.texto(doc.M, doc.y - 12, t, 12.5, { bold: true });
  doc.y -= 16;
  if (sub) {
    doc.texto(doc.M, doc.y - 9, sub, 8.5, { cor: '#61727c' });
    doc.y -= 13;
  }
  doc.y -= 4;
}
function pdfBarras(doc, labels, series, fmt) {
  // gráfico de barras agrupadas
  const h = 150,
    w = doc.W - 2 * doc.M,
    x0 = doc.M + 46,
    cw = w - 50;
  doc.garantir(h + 40);
  let ly = doc.y - 8,
    lx = doc.M;
  series.forEach(s => {
    doc.ret(lx, ly - 6, 8, 8, s.cor);
    doc.texto(lx + 12, ly - 5, s.nome, 8.5, { cor: '#61727c' });
    lx += pdfLargura(s.nome, 8.5) + 30;
  });
  doc.y -= 20;
  const top = doc.y,
    base = top - h;
  const mx = Math.max(0, ...series.flatMap(s => s.vals));
  const max = fmt === money ? niceMax(mx) : Math.max(4, Math.ceil(mx / 4) * 4);
  for (let k = 0; k <= 4; k++) {
    const yy = base + (h * k) / 4;
    doc.linha(x0, yy, x0 + cw, yy, k ? '#e8edf0' : '#c9d3d9');
    doc.texto(x0 - 5, yy - 3, fmt === money ? moneyK((max * k) / 4) : String(Math.round((max * k) / 4)), 7.5, {
      align: 'right',
      cor: '#61727c'
    });
  }
  const n = labels.length,
    gw = cw / n,
    ns = series.length,
    bw = Math.max(2, Math.min(14, (gw * 0.72 - (ns - 1) * 2) / ns));
  labels.forEach((l, i) => {
    const cx = x0 + gw * i + gw / 2,
      tot = ns * bw + (ns - 1) * 2;
    series.forEach((s, k) => {
      const v = s.vals[i] || 0;
      if (v <= 0) return;
      const bh = Math.max(1.5, (v / max) * h);
      doc.ret(cx - tot / 2 + k * (bw + 2), base, bw, bh, s.cor);
    });
    if (n <= 12 || i % Math.ceil(n / 12) === 0) doc.texto(cx, base - 11, l, 7.5, { align: 'center', cor: '#61727c' });
  });
  doc.y = base - 22;
}
function gerarPDF() {
  const r = dadosRelatorio(),
    doc = criarPDF(),
    e = r.empresa,
    M = doc.M;
  // cabeçalho
  doc.ret(0, doc.H - 78, doc.W, 78, '#0b6e8a');
  const dx = pdfLogoCab(doc, 78);
  doc.texto(M + dx, doc.H - 34, e.nome || 'MEPRO APP', 17, { bold: true, cor: '#ffffff', max: doc.W - 2 * M - dx });
  doc.texto(
    M + dx,
    doc.H - 50,
    [docEmp(e) ? docTxt(e) : '', enderecoCompleto(e), e.telefone].filter(Boolean).join('  ·  '),
    8.5,
    { cor: '#e3f3f8', max: doc.W - 2 * M - dx }
  );
  doc.texto(
    M + dx,
    doc.H - 65,
    `${r.titulo[0].toUpperCase() + r.titulo.slice(1)} – ${r.periodo} (${fdate(r.ini)} a ${fdate(r.fim)})`,
    10,
    { bold: true, cor: '#ffffff' }
  );
  doc.y = doc.H - 92;
  doc.texto(M, doc.y, `Gerado em ${r.gerado} por ${r.por}`, 8, { cor: '#61727c' });
  doc.y -= 14;
  if (r.fin) {
    const C = r.C;
    pdfSecao(doc, 'Resumo financeiro');
    const kp = [
      ['Entradas (recebido)', money(C.entradas), '#1f8a4c'],
      ['Saídas (despesas)', money(C.saidas), '#c0392b'],
      ['Saldo do período', money(C.saldo), C.saldo < 0 ? '#c0392b' : '#1f8a4c'],
      [rbT('Faturado em serviços', 'Faturado em atendimentos'), money(C.faturado), '#16232b'],
      ['Pendente de pagamento', money(C.vPend), '#b26a00']
    ];
    const kw = (doc.W - 2 * M - 4 * 6) / 5;
    kp.forEach(([l, v, c], i) => {
      const x = M + i * (kw + 6);
      doc.ret(x, doc.y - 44, kw, 44, '#f3f6f8');
      doc.texto(x + 7, doc.y - 20, v, 10.5, { bold: true, cor: c, max: kw - 10 });
      doc.texto(x + 7, doc.y - 34, l, 7.5, { cor: '#61727c', max: kw - 10 });
    });
    doc.y -= 56;
    pdfSecao(doc, 'Fluxo de caixa', 'Entradas = pagamentos recebidos · Saídas = despesas lançadas');
    if (st.rel.tipo !== 'dia')
      pdfBarras(
        doc,
        r.buckets.map(b => b.label),
        [
          { nome: 'Entradas', cor: C1, vals: r.bc.map(x => x.entradas) },
          { nome: 'Saídas', cor: C2, vals: r.bc.map(x => x.saidas) }
        ],
        money
      );
    pdfTabela(
      doc,
      [
        { t: 'Período', w: 175 },
        { t: 'Entradas', w: 115, align: 'right' },
        { t: 'Saídas', w: 115, align: 'right' },
        { t: 'Saldo', w: 110, align: 'right' }
      ],
      r.buckets
        .map((b, i) => ({
          c: [b.full, money(r.bc[i].entradas), money(r.bc[i].saidas), money(r.bc[i].saldo)],
          cores: [0, 0, 0, r.bc[i].saldo < 0 ? '#c0392b' : 0]
        }))
        .concat([{ destaque: true, c: ['Total', money(C.entradas), money(C.saidas), money(C.saldo)] }])
    );
    pdfSecao(doc, 'Caixa por período', 'Períodos atuais, contados até hoje');
    pdfTabela(
      doc,
      [
        { t: 'Período', w: 95 },
        { t: 'Entradas', w: 85, align: 'right' },
        { t: 'Saídas', w: 85, align: 'right' },
        { t: 'Saldo', w: 85, align: 'right' },
        { t: 'Faturado', w: 85, align: 'right' },
        { t: 'Pendente', w: 80, align: 'right' }
      ],
      r.porPeriodo.map(p => ({ c: [p.l, money(p.ent), money(p.sai), money(p.saldo), money(p.fat), money(p.pend)] }))
    );
    pdfSecao(doc, `Movimentações do período (${r.mov.length})`);
    pdfTabela(
      doc,
      [
        { t: 'Data', w: 62 },
        { t: 'Tipo', w: 58 },
        { t: 'Descrição', w: 285 },
        { t: 'Valor', w: 110, align: 'right' }
      ],
      r.mov.map(m => ({
        c: [fdate(m.d), m.tipo, m.desc, (m.v < 0 ? '− ' : '+ ') + money(Math.abs(m.v))],
        cores: [0, 0, 0, m.v < 0 ? '#c0392b' : '#1f8a4c']
      })),
      { vazio: 'Nenhuma movimentação no período.' }
    );
    if (r.porForma.length) {
      pdfSecao(doc, 'Recebido por forma de pagamento');
      pdfTabela(
        doc,
        [
          { t: 'Forma de pagamento', w: 250 },
          { t: 'Quantidade', w: 90, align: 'right' },
          { t: 'Recebido', w: 110, align: 'right' },
          { t: '%', w: 65, align: 'right' }
        ],
        r.porForma
          .map(f => ({
            c: [f.l, String(f.n), money(f.v), C.entradas ? Math.round((f.v / C.entradas) * 100) + '%' : '—']
          }))
          .concat([
            { destaque: true, c: ['Total', String(soma(r.porForma, f => f.n)), money(soma(r.porForma, f => f.v)), ''] }
          ])
      );
    }
    const tot = C.vPagos + C.vPend;
    pdfSecao(
      doc,
      rbT('Serviços', 'Atendimentos') + ' pagos x pendentes',
      `${rbT('Serviços realizados', 'Atendimentos realizados')} no período: ${C.servs.length}`
    );
    pdfTabela(
      doc,
      [
        { t: 'Situação', w: 200 },
        { t: 'Quantidade', w: 100, align: 'right' },
        { t: 'Valor', w: 115, align: 'right' },
        { t: '%', w: 100, align: 'right' }
      ],
      [
        { c: ['Pagos', String(C.pagos.length), money(C.vPagos), tot ? Math.round((C.vPagos / tot) * 100) + '%' : '—'] },
        {
          c: ['Pendentes', String(C.pend.length), money(C.vPend), tot ? Math.round((C.vPend / tot) * 100) + '%' : '—'],
          cores: [0, 0, '#b26a00', 0]
        }
      ]
    );
    pdfSecao(
      doc,
      `Pendências de pagamento – todas (${r.pendencias.length})`,
      `Total em aberto: ${money(soma(r.pendencias, x => x.v))}`
    );
    pdfTabela(
      doc,
      [
        { t: 'Data', w: 62 },
        { t: 'Cliente', w: 170 },
        { t: 'Serviço', w: 150 },
        { t: 'Dias', w: 43, align: 'right' },
        { t: 'Valor', w: 90, align: 'right' }
      ],
      r.pendencias.map(p => ({
        c: [fdate(p.d), p.cliente, p.tipo, String(p.dias), money(p.v)],
        cores: [0, 0, 0, p.dias > 30 ? '#c0392b' : 0, 0]
      })),
      { vazio: 'Nenhuma pendência.' }
    );
  }
  const A = r.A,
    X = r.barb;
  if (X) {
    const fin = r.fin,
      pc = (v, t) => (t ? Math.round((v / t) * 100) + '%' : '—');
    pdfSecao(
      doc,
      'Atendimentos',
      'Agendados = horários na agenda (sem cancelados) · Realizados = atendimentos registrados'
    );
    pdfTabela(
      doc,
      [
        { t: 'Indicador', w: 330 },
        { t: 'Valor', w: 185, align: 'right' }
      ],
      [
        { c: ['Atendimentos realizados', String(X.n)] },
        { c: ['Agendados', String(A.agendadas)] },
        { c: ['Agendamentos concluídos', String(A.concluidos)] },
        { c: ['Horário passou sem atendimento', String(A.atrasados)], cores: [0, A.atrasados ? '#c0392b' : 0] },
        { c: ['Horários marcados (futuros)', String(A.futuros)] },
        { c: ['Cancelados', String(A.cancelados)] },
        { destaque: true, c: ['Taxa de comparecimento', A.taxa === null ? '—' : A.taxa + '%'] },
        ...(fin ? [{ c: ['Ticket médio', money(X.ticket)] }] : [])
      ]
    );
    if (st.rel.tipo !== 'dia')
      pdfBarras(
        doc,
        r.buckets.map(b => b.label),
        [
          { nome: 'Agendados', cor: C1, vals: r.buckets.map(b => b.a.agendadas) },
          { nome: 'Realizados', cor: C2, vals: r.buckets.map(b => b.a.realizadas) }
        ],
        v => String(v)
      );
    const tabQ = (tit, l, tot, vazio) => {
      pdfSecao(doc, tit);
      pdfTabela(
        doc,
        fin
          ? [
              { t: 'Nome', w: 250 },
              { t: 'Quantidade', w: 90, align: 'right' },
              { t: 'Valor', w: 110, align: 'right' },
              { t: '%', w: 65, align: 'right' }
            ]
          : [
              { t: 'Nome', w: 400 },
              { t: 'Quantidade', w: 115, align: 'right' }
            ],
        l.map(x => ({ c: fin ? [x.k, String(x.n), money(x.v), pc(x.v, tot)] : [x.k, String(x.n)] })),
        { vazio }
      );
    };
    tabQ('Por profissional', X.prof, X.fat, 'Nenhum atendimento no período.');
    tabQ(
      'Serviços mais feitos',
      X.serv,
      soma(X.serv, x => x.v),
      'Nenhum serviço no período.'
    );
    if (X.prod.length)
      tabQ(
        'Produtos vendidos no atendimento',
        X.prod,
        soma(X.prod, x => x.v),
        ''
      );
    pdfSecao(doc, 'Clientes', 'Atendidos no período');
    pdfTabela(
      doc,
      [
        { t: 'Indicador', w: 330 },
        { t: 'Quantidade', w: 185, align: 'right' }
      ],
      [
        { c: ['Clientes atendidos', String(X.clientes)] },
        { c: ['Novos (1º atendimento)', String(X.novos)] },
        { c: ['Já eram clientes', String(X.recorrentes)] },
        { c: ['Vieram 2 vezes ou mais no período', String(X.voltaram)] },
        {
          c: ['Para chamar (30+ dias sem vir, sem horário)', String(X.sumidos.length)],
          cores: [0, X.sumidos.length ? '#b26a00' : 0]
        }
      ]
    );
  } else {
    pdfSecao(
      doc,
      'Manutenções agendadas x realizadas',
      'Agendadas = atendimentos na agenda (sem cancelados) · Realizadas = serviços registrados'
    );
    pdfTabela(
      doc,
      [
        { t: 'Indicador', w: 330 },
        { t: 'Valor', w: 185, align: 'right' }
      ],
      [
        { c: ['Agendadas', String(A.agendadas)] },
        { c: ['Realizadas (serviços registrados)', String(A.realizadas)] },
        { c: ['Agendamentos concluídos', String(A.concluidos)] },
        {
          c: ['Atrasados (horário passou, não concluídos)', String(A.atrasados)],
          cores: [0, A.atrasados ? '#c0392b' : 0]
        },
        { c: ['A realizar (futuros)', String(A.futuros)] },
        { c: ['Cancelados', String(A.cancelados)] },
        { destaque: true, c: ['Taxa de realização', A.taxa === null ? '—' : A.taxa + '%'] },
        { c: ['Manutenções previstas no período', String(A.previstas)] },
        { c: ['Previstas já realizadas', String(A.prevFeitas)] },
        { c: ['Previstas em aberto', String(A.prevAbertas)], cores: [0, A.prevAbertas ? '#c0392b' : 0] }
      ]
    );
    if (st.rel.tipo !== 'dia')
      pdfBarras(
        doc,
        r.buckets.map(b => b.label),
        [
          { nome: 'Agendadas', cor: C1, vals: r.buckets.map(b => b.a.agendadas) },
          { nome: 'Realizadas', cor: C2, vals: r.buckets.map(b => b.a.realizadas) }
        ],
        v => String(v)
      );
  }
  pdfSecao(doc, `Agenda do período (${r.agenda.length})`);
  if (X)
    pdfTabela(
      doc,
      [
        { t: 'Data', w: 62 },
        { t: 'Hora', w: 40 },
        { t: 'Cliente', w: 130 },
        { t: 'Serviço', w: 118 },
        { t: 'Profissional', w: 80 },
        { t: 'Situação', w: 85 }
      ],
      r.agenda.map(a => ({
        c: [fdate(a.d), a.h, a.cliente, a.tipo, a.prof, a.status],
        cores: [0, 0, 0, 0, 0, a.status === 'Atrasado' ? '#c0392b' : a.status === 'Concluído' ? '#1f8a4c' : 0]
      })),
      { vazio: 'Nenhum atendimento no período.' }
    );
  else
    pdfTabela(
      doc,
      [
        { t: 'Data', w: 62 },
        { t: 'Hora', w: 40 },
        { t: 'Cliente', w: 170 },
        { t: 'Atendimento', w: 158 },
        { t: 'Situação', w: 85 }
      ],
      r.agenda.map(a => ({
        c: [fdate(a.d), a.h, a.cliente, a.tipo, a.status],
        cores: [0, 0, 0, 0, a.status === 'Atrasado' ? '#c0392b' : a.status === 'Concluído' ? '#1f8a4c' : 0]
      })),
      { vazio: 'Nenhum atendimento no período.' }
    );
  if (r.fin) {
    pdfSecao(doc, `${rbT('Serviços realizados', 'Atendimentos realizados')} no período (${r.servicos.length})`);
    pdfTabela(
      doc,
      [
        { t: 'Data', w: 58 },
        { t: 'Cliente', w: 125 },
        { t: 'Serviço', w: 115 },
        { t: 'Pagamento', w: 142 },
        { t: 'Valor', w: 75, align: 'right' }
      ],
      r.servicos
        .map(s => ({
          c: [fdate(s.d), s.cliente, s.tipo, s.pago ? s.forma || 'Pago' : 'Pendente', money(s.v)],
          cores: [0, 0, 0, s.pago ? '#1f8a4c' : '#b26a00', 0]
        }))
        .concat(
          r.servicos.length ? [{ destaque: true, c: ['Total', '', '', '', money(soma(r.servicos, x => x.v))] }] : []
        ),
      { vazio: 'Nenhum serviço no período.' }
    );
  }
  return doc.finalizar();
}
/* ---------- PDF do orçamento, com assinaturas ---------- */
function pdfQuebrar(t, tam, larg, negrito) {
  const out = [];
  String(t || '')
    .split('\n')
    .forEach(par => {
      let l = '';
      par
        .split(/\s+/)
        .filter(Boolean)
        .forEach(w => {
          const tt = l ? l + ' ' + w : w;
          if (pdfLargura(tt, tam, negrito) > larg && l) {
            out.push(l);
            l = w;
          } else l = tt;
        });
      out.push(l);
    });
  return out;
}
function tecnicoOrc(o) {
  const sv = db.servicos.filter(s => s.orcId === o.id).sort((a, b) => (b.data || '').localeCompare(a.data || ''))[0];
  if (sv && sv.tecnico) return sv.tecnico;
  const ag = db.agendamentos.find(a => a.orcId === o.id && a.tecnico);
  return ag ? ag.tecnico : '';
}
function gerarPdfOrc(o) {
  const doc = criarPDF(),
    e = emp(),
    M = doc.M,
    W = doc.W,
    c = cli(o.clienteId) || {},
    es = orcEquips(o),
    larg = W - 2 * M;
  const AZ = '#0b6e8a',
    MUT = '#61727c',
    TX = '#16232b';
  // cabeçalho
  doc.ret(0, doc.H - 84, W, 84, AZ);
  const dx = pdfLogoCab(doc, 84);
  doc.texto(M + dx, doc.H - 36, e.nome || 'MEPRO APP', 17, { bold: true, cor: '#ffffff', max: larg - 170 - dx });
  doc.texto(M + dx, doc.H - 52, [docTxt(e), e.telefone].filter(Boolean).join('  ·  '), 8.5, {
    cor: '#e3f3f8',
    max: larg - 170 - dx
  });
  doc.texto(M + dx, doc.H - 65, enderecoCompleto(e), 8.5, { cor: '#e3f3f8', max: larg - 170 - dx });
  doc.texto(W - M, doc.H - 36, 'ORÇAMENTO', 15, { bold: true, cor: '#ffffff', align: 'right' });
  doc.texto(W - M, doc.H - 53, 'Nº ' + o.numero, 12, { bold: true, cor: '#ffffff', align: 'right' });
  doc.texto(W - M, doc.H - 68, 'Emitido em ' + fdate(o.data), 8.5, { cor: '#e3f3f8', align: 'right' });
  doc.y = doc.H - 104;
  // cliente
  const bloco = (titulo, linhas) => {
    const h = 18 + linhas.length * 13;
    doc.garantir(h + 10);
    doc.ret(M, doc.y - h, larg, h, '#f3f7f9');
    doc.texto(M + 10, doc.y - 13, titulo, 9, { bold: true, cor: AZ });
    let yy = doc.y - 27;
    linhas.forEach(([k, v]) => {
      doc.texto(M + 10, yy, k, 8.8, { cor: MUT });
      doc.texto(M + 95, yy, v || '—', 9.2, { cor: TX, max: larg - 105 });
      yy -= 13;
    });
    doc.y -= h + 10;
  };
  bloco('DADOS DO CLIENTE', [
    ['Nome', c.nome],
    ['CPF/CNPJ', c.documento ? fmtDoc(c.documento) : ''],
    ['Telefone', [c.telefone, c.email].filter(Boolean).join('  ·  ')],
    ['Endereço', enderecoCompleto(c)]
  ]);
  const info = [
    ['Validade', o.validade ? fdate(o.validade) : '—'],
    ['Situação', (ORC_ST[o.status] || [o.status])[0]]
  ];
  if (es.length) info.unshift([es.length > 1 ? tEq(1, 1) : tEq(1), es.map(equipName).join(';  ')]);
  // equipamentos podem ser muitos: quebra em linhas
  const eqLin = es.flatMap((q, i) => pdfQuebrar((es.length > 1 ? i + 1 + '. ' : '') + equipName(q), 9.2, larg - 110));
  const linhasInfo = (eqLin.length ? eqLin.map((l, i) => [i ? '' : es.length > 1 ? tEq(1, 1) : tEq(1), l]) : []).concat(
    info.slice(es.length ? 1 : 0)
  );
  bloco('DADOS DO ORÇAMENTO', linhasInfo);
  // itens
  itensPdf(doc, o.itens, o.desconto, orcTotal(o), AZ);
  // pagamento e observações
  const extra = [];
  if (o.pagamento) extra.push(['Forma de pagamento', o.pagamento]);
  if (o.obs) extra.push(['Observações', o.obs]);
  eqRels(o).forEach(([q, t]) => extra.push(['Relatório técnico – ' + equipName(q), t]));
  extra.forEach(([k, v]) => {
    const ls = String(v)
      .split('\n')
      .flatMap(x => pdfQuebrar(x, 9.2, larg));
    doc.garantir(24 + Math.min(ls.length, 4) * 12);
    doc.texto(M, doc.y - 10, k, 9, { bold: true, cor: AZ });
    doc.y -= 24;
    ls.forEach(l => {
      doc.garantir(14);
      doc.texto(M, doc.y, l, 9.2, { cor: TX });
      doc.y -= 12;
    });
    doc.y -= 4;
  });
  // termo + assinaturas
  doc.garantir(170);
  doc.y -= 10;
  pdfQuebrar(
    'Declaro que estou de acordo com os serviços e valores descritos neste orçamento e, após a execução, que os serviços foram realizados conforme descrito.',
    8.8,
    larg
  ).forEach(l => {
    doc.texto(M, doc.y - 8, l, 8.8, { cor: MUT });
    doc.y -= 12;
  });
  doc.y -= 8;
  doc.texto(M, doc.y - 8, 'Local e data: ______________________________________,  _____ / _____ / ________', 9, {
    cor: TX
  });
  doc.y -= 60;
  const cw = (larg - 40) / 2,
    tec = tecnicoOrc(o);
  const ass = (x, titulo, nome, docu) => {
    doc.linha(x, doc.y, x + cw, doc.y, '#16232b', 0.8);
    doc.texto(x + cw / 2, doc.y - 13, titulo, 9.5, { bold: true, align: 'center' });
    doc.texto(x + cw / 2, doc.y - 26, nome || 'Nome: ________________________________', 9, {
      align: 'center',
      cor: nome ? TX : MUT,
      max: cw
    });
    if (docu !== undefined)
      doc.texto(x + cw / 2, doc.y - 38, docu || 'CPF/CNPJ: ___________________________', 8.5, {
        align: 'center',
        cor: docu ? MUT : MUT,
        max: cw
      });
  };
  ass(
    M,
    'Assinatura do cliente',
    c.nome,
    c.documento ? (fmtDoc(c.documento).length > 14 ? 'CNPJ ' : 'CPF ') + fmtDoc(c.documento) : ''
  );
  ass(M + cw + 40, 'Assinatura do técnico responsável', tec ? 'Técnico: ' + tec : '', undefined);
  doc.y -= 50;
  return doc.finalizar('Orçamento ' + o.numero + ' - ' + (e.nome || 'MEPRO APP'));
}
/* ---------- PDF do serviço (com logo e assinaturas) ---------- */
function gerarPdfOS(sv) {
  const doc = criarPDF(),
    e = emp(),
    M = doc.M,
    W = doc.W,
    c = cli(sv.clienteId) || {},
    larg = W - 2 * M,
    sit = osSit(sv);
  const AZ = '#0b6e8a',
    MUT = '#61727c',
    TX = '#16232b';
  doc.ret(0, doc.H - 84, W, 84, AZ);
  const dx = pdfLogoCab(doc, 84);
  doc.texto(M + dx, doc.H - 36, e.nome || 'MEPRO APP', 17, { bold: true, cor: '#ffffff', max: larg - 190 - dx });
  doc.texto(M + dx, doc.H - 52, [docTxt(e), e.telefone].filter(Boolean).join('  ·  '), 8.5, {
    cor: '#e3f3f8',
    max: larg - 190 - dx
  });
  doc.texto(M + dx, doc.H - 65, enderecoCompleto(e), 8.5, { cor: '#e3f3f8', max: larg - 190 - dx });
  doc.texto(W - M, doc.H - 34, 'SERVIÇO', 14, { bold: true, cor: '#ffffff', align: 'right' });
  doc.texto(W - M, doc.H - 51, 'Nº ' + (sv.numero || '—'), 12, { bold: true, cor: '#ffffff', align: 'right' });
  doc.texto(W - M, doc.H - 66, OS_ST[sit][0] + (sv.orcNumero ? '  ·  Orçamento nº ' + sv.orcNumero : ''), 8.5, {
    cor: '#e3f3f8',
    align: 'right'
  });
  doc.y = doc.H - 104;
  const bloco = (titulo, linhas) => {
    linhas = linhas.flatMap(([k, v]) => pdfQuebrar(String(v || '—'), 9.2, larg - 120).map((l, i) => [i ? '' : k, l]));
    const h = 18 + linhas.length * 13;
    doc.garantir(h + 10);
    doc.ret(M, doc.y - h, larg, h, '#f3f7f9');
    doc.texto(M + 10, doc.y - 13, titulo, 9, { bold: true, cor: AZ });
    let yy = doc.y - 27;
    linhas.forEach(([k, v]) => {
      doc.texto(M + 10, yy, k, 8.8, { cor: MUT });
      doc.texto(M + 108, yy, v, 9.2, { cor: TX, max: larg - 118 });
      yy -= 13;
    });
    doc.y -= h + 10;
  };
  bloco('DADOS DO CLIENTE', [
    ['Nome', c.nome],
    ['CPF/CNPJ', c.documento ? fmtDoc(c.documento) : ''],
    ['Telefone', [c.telefone, c.email].filter(Boolean).join('  ·  ')],
    ['Endereço', enderecoCompleto(c)]
  ]);
  const eqs = (sv.equipIds && sv.equipIds.length ? sv.equipIds : [sv.equipId]).map(id => equip(c, id)).filter(Boolean);
  const ag = sv.agendaId ? db.agendamentos.find(a => a.id === sv.agendaId) : agendaDaOS(sv);
  const ini = sv.dataInicio || (sit === 'concluida' ? sv.data : '');
  const info = [
    ['Situação', OS_ST[sit][0]],
    ['Tipo de serviço', sv.tipo]
  ];
  if (sv.orcNumero) info.push(['Orçamento', 'Nº ' + sv.orcNumero]);
  eqs.forEach((q, i) =>
    info.push([i ? '' : eqs.length > 1 ? tEq(1, 1) : tEq(1), (eqs.length > 1 ? i + 1 + '. ' : '') + equipName(q)])
  );
  if (ag) info.push(['Agendamento', fdate(ag.data) + (ag.hora ? ' às ' + ag.hora : '')]);
  info.push(
    ['Início', sit === 'pendente' || !ini ? '—' : dtHora(ini, sv.horaInicio)],
    [tSv('ent'), sv.data && sit === 'concluida' ? dtHora(sv.data, sv.horaFim) : '—']
  );
  if (sit === 'concluida') {
    const t = tempoOS(Object.assign({}, sv, { dataInicio: ini }));
    if (t) info.push(['Tempo de execução', t]);
  }
  if (sv.tecnico) info.push([tSv('tec'), sv.tecnico]);
  if (garTxt(sv)) info.push(['Garantia', garTxt(sv)]);
  if (sv.proxima && !ehBarbearia()) info.push(['Próxima manutenção', fdate(sv.proxima)]);
  bloco('DADOS DO SERVIÇO', info);
  if (sv.itens && sv.itens.length) {
    itensPdf(doc, sv.itens, sv.desconto, itensTotal(sv.itens, sv.desconto), AZ);
    if (Math.abs(itensTotal(sv.itens, sv.desconto) - nv(sv.valor)) > 0.009) {
      doc.texto(W - M - 110, doc.y - 10, 'Valor final do serviço', 10, { align: 'right', bold: true });
      doc.texto(W - M - 5, doc.y - 10, money(sv.valor), 11, { align: 'right', bold: true, cor: AZ });
      doc.y -= 22;
    }
  } else {
    doc.garantir(60);
    doc.linha(W - M - 230, doc.y - 2, W - M, doc.y - 2, '#c9d3d9', 0.8);
    doc.y -= 4;
    if (nv(sv.desconto) > 0) {
      doc.texto(W - M - 110, doc.y - 10, 'Valor do serviço', 9.5, { align: 'right', cor: '#61727c' });
      doc.texto(W - M - 5, doc.y - 10, money(nv(sv.valor) + nv(sv.desconto)), 9.5, { align: 'right' });
      doc.y -= 15;
      doc.texto(W - M - 110, doc.y - 10, 'Desconto' + (sv.descontoPct ? ' (' + pct(sv.descontoPct) + '%)' : ''), 9.5, {
        align: 'right',
        cor: '#61727c'
      });
      doc.texto(W - M - 5, doc.y - 10, '- ' + money(sv.desconto), 9.5, { align: 'right' });
      doc.y -= 17;
    }
    doc.texto(W - M - 110, doc.y - 10, nv(sv.desconto) > 0 ? 'TOTAL' : 'VALOR', 11, { align: 'right', bold: true });
    doc.texto(W - M - 5, doc.y - 10, money(sv.valor), 12, { align: 'right', bold: true, cor: AZ });
    doc.y -= 22;
  }
  const extra = [];
  if (sit === 'concluida' && ehPromSv(sv)) {
    doc.texto(
      M,
      doc.y - 10,
      'Forma de pagamento: Promissória (crediário)' +
        (svAberto(sv) > 0 ? ' – em aberto ' + money(svAberto(sv)) : ' – quitada'),
      9.5,
      { bold: true }
    );
    doc.y -= 22;
    svPromPdf(doc, sv, larg);
  } else if (sit === 'concluida')
    extra.push([
      'Pagamento',
      sv.pago
        ? 'Pago' + (pagTexto(sv) ? ' – ' + pagTexto(sv) : '') + (sv.pagoEm ? ' em ' + fdate(sv.pagoEm) : '')
        : 'A receber' + (sv.formaPag ? ' – ' + formaNome(sv.formaPag) : '')
    ]);
  if (sv.descricao)
    extra.push([
      sv.itens && sv.itens.length ? (ehBarbearia() ? 'Observações' : 'Observações do técnico') : 'Serviço realizado',
      sv.descricao
    ]);
  ofPdf(sv).forEach(x => extra.push(x));
  if (sv.relatorio) extra.push([tSv('rel'), sv.relatorio]);
  eqRels(sv).forEach(([q, t]) => extra.push(['Relatório técnico – ' + equipName(q), t]));
  (sv.reaberturas || []).forEach((r, i, l) =>
    extra.push([
      (l.length > 1 ? `Reabertura ${i + 1} – ` : 'Reabertura – ') + fdh(r.em) + (r.por ? ' por ' + r.por : ''),
      r.motivo
    ])
  );
  extra.forEach(([k, v]) => {
    const ls = String(v)
      .split('\n')
      .flatMap(x => pdfQuebrar(x, 9.2, larg));
    doc.garantir(24 + Math.min(ls.length, 4) * 12);
    doc.texto(M, doc.y - 10, k, 9, { bold: true, cor: AZ });
    doc.y -= 24;
    ls.forEach(l => {
      doc.garantir(14);
      doc.texto(M, doc.y, l, 9.2, { cor: TX });
      doc.y -= 12;
    });
    doc.y -= 4;
  });
  doc.garantir(140);
  doc.y -= 6;
  pdfQuebrar(
    sit === 'concluida'
      ? 'Declaro que os serviços descritos neste documento foram executados e entregues conforme o combinado.'
      : 'Declaro estar de acordo com a execução dos serviços descritos neste documento.',
    8.8,
    larg
  ).forEach(l => {
    doc.texto(M, doc.y - 8, l, 8.8, { cor: MUT });
    doc.y -= 12;
  });
  doc.y -= 8;
  doc.texto(M, doc.y - 8, 'Local e data: ______________________________________,  _____ / _____ / ________', 9, {
    cor: TX
  });
  doc.y -= 50;
  const cw = (larg - 40) / 2;
  const ass = (x, titulo, nome, docu) => {
    doc.linha(x, doc.y, x + cw, doc.y, '#16232b', 0.8);
    doc.texto(x + cw / 2, doc.y - 13, titulo, 9.5, { bold: true, align: 'center' });
    doc.texto(x + cw / 2, doc.y - 26, nome || 'Nome: ________________________________', 9, {
      align: 'center',
      cor: nome ? TX : MUT,
      max: cw
    });
    if (docu !== undefined)
      doc.texto(x + cw / 2, doc.y - 38, docu || 'CPF/CNPJ: ___________________________', 8.5, {
        align: 'center',
        cor: MUT,
        max: cw
      });
  };
  ass(
    M,
    'Assinatura do cliente',
    c.nome,
    c.documento ? (fmtDoc(c.documento).length > 14 ? 'CNPJ ' : 'CPF ') + fmtDoc(c.documento) : ''
  );
  ass(M + cw + 40, tSv('ass'), sv.tecnico ? tSv('tec') + ': ' + sv.tecnico : '', undefined);
  doc.y -= 50;
  return doc.finalizar('Serviço ' + (sv.numero || '') + ' - ' + (e.nome || 'MEPRO APP'));
}
function exportarPdfOS(id, wa) {
  const sv = db.servicos.find(x => x.id === id);
  if (!sv) return;
  const lim = t =>
      semAcento(t)
        .replace(/[^a-z0-9]+/gi, '-')
        .replace(/^-|-$/g, ''),
    c = cli(sv.clienteId);
  try {
    const nome = `Servico-${sv.numero || 'sn'}-${lim(c ? c.nome : 'cliente')}.pdf`,
      u8 = gerarPdfOS(sv);
    if (wa) {
      const msg = `Olá${c ? ' ' + c.nome.split(' ')[0] : ''}! Segue o PDF do serviço${sv.numero ? ' nº ' + sv.numero : ''}.${emp().nome ? ' – ' + emp().nome : ''}`;
      enviarPdfWhats(nome, u8, c ? c.telefone : '', msg);
    } else entregarArquivo(nome, 'application/pdf', u8);
  } catch (e) {
    console.error(e);
    toast('Erro ao gerar o PDF');
  }
}
function exportarPdfOrc(id) {
  const o = db.orcamentos.find(x => x.id === id);
  if (!o) return;
  const lim = t =>
    semAcento(t)
      .replace(/[^a-z0-9]+/gi, '-')
      .replace(/^-|-$/g, '');
  const c = cli(o.clienteId);
  try {
    entregarArquivo(`Orcamento-${o.numero}-${lim(c ? c.nome : 'cliente')}.pdf`, 'application/pdf', gerarPdfOrc(o));
  } catch (e) {
    console.error(e);
    toast('Erro ao gerar o PDF');
  }
}
function exportarPDF() {
  try {
    entregarArquivo(nomeArquivo('pdf'), 'application/pdf', gerarPDF());
  } catch (e) {
    console.error(e);
    toast('Erro ao gerar o PDF');
  }
}

/* ---------------- EXCEL (.xlsx: zip + XML, sem bibliotecas) ---------------- */
const CRC_T = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(u8) {
  let c = 0xffffffff;
  for (let i = 0; i < u8.length; i++) c = CRC_T[(c ^ u8[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function zipArquivos(files) {
  // [{name, data:Uint8Array}] armazenados sem compressão
  const enc = new TextEncoder(),
    parts = [],
    cd = [];
  let off = 0;
  const u16 = v => [v & 255, (v >> 8) & 255],
    u32 = v => [v & 255, (v >> 8) & 255, (v >> 16) & 255, (v >>> 24) & 255];
  for (const f of files) {
    const nb = enc.encode(f.name),
      crc = crc32(f.data),
      sz = f.data.length;
    const lh = new Uint8Array([
      ...u32(0x04034b50),
      ...u16(20),
      ...u16(0x0800),
      ...u16(0),
      ...u16(0),
      ...u16(0x5821),
      ...u32(crc),
      ...u32(sz),
      ...u32(sz),
      ...u16(nb.length),
      ...u16(0)
    ]);
    parts.push(lh, nb, f.data);
    cd.push(
      new Uint8Array([
        ...u32(0x02014b50),
        ...u16(20),
        ...u16(20),
        ...u16(0x0800),
        ...u16(0),
        ...u16(0),
        ...u16(0x5821),
        ...u32(crc),
        ...u32(sz),
        ...u32(sz),
        ...u16(nb.length),
        ...u16(0),
        ...u16(0),
        ...u16(0),
        ...u16(0),
        ...u32(0),
        ...u32(off)
      ]),
      nb
    );
    off += lh.length + nb.length + sz;
  }
  const cdLen = cd.reduce((a, b) => a + b.length, 0);
  const end = new Uint8Array([
    ...u32(0x06054b50),
    ...u16(0),
    ...u16(0),
    ...u16(files.length),
    ...u16(files.length),
    ...u32(cdLen),
    ...u32(off),
    ...u16(0)
  ]);
  const all = [...parts, ...cd, end],
    tot = all.reduce((a, b) => a + b.length, 0),
    out = new Uint8Array(tot);
  let p = 0;
  for (const a of all) {
    out.set(a, p);
    p += a.length;
  }
  return out;
}
const xesc = s =>
  String(s ?? '')
    .replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
function colLetra(i) {
  let s = '';
  i++;
  while (i > 0) {
    const m = (i - 1) % 26;
    s = String.fromCharCode(65 + m) + s;
    i = Math.floor((i - 1) / 26);
  }
  return s;
}
// célula: string | number | {v, s} ; estilos: 0 normal, 1 cabeçalho, 2 moeda, 3 moeda negrito, 4 negrito, 5 título, 6 data, 7 percentual
function planilhaXML(linhas, larguras) {
  let x =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">';
  if (larguras)
    x +=
      '<cols>' +
      larguras.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('') +
      '</cols>';
  x += '<sheetData>';
  linhas.forEach((l, r) => {
    x += `<row r="${r + 1}">`;
    (l || []).forEach((c, k) => {
      if (c === null || c === undefined || c === '') return;
      const ref = colLetra(k) + (r + 1);
      const o = typeof c === 'object' ? c : { v: c };
      const s = o.s ? ` s="${o.s}"` : '';
      if (typeof o.v === 'number' && isFinite(o.v)) x += `<c r="${ref}"${s}><v>${o.v}</v></c>`;
      else x += `<c r="${ref}"${s} t="inlineStr"><is><t xml:space="preserve">${xesc(o.v)}</t></is></c>`;
    });
    x += '</row>';
  });
  return x + '</sheetData></worksheet>';
}
function dataExcel(d) {
  if (!d) return '';
  const [y, m, dd] = d.split('-').map(Number);
  return { v: Math.round((Date.UTC(y, m - 1, dd) - Date.UTC(1899, 11, 30)) / 86400000), s: 6 };
}
function gerarXLSX() {
  const r = dadosRelatorio(),
    e = r.empresa,
    abas = [];
  const cab = t => t.map(v => ({ v, s: 1 })),
    R = v => ({ v: Math.round((Number(v) || 0) * 100) / 100, s: 2 }),
    RB = v => ({ v: Math.round((Number(v) || 0) * 100) / 100, s: 3 }),
    B = v => ({ v, s: 4 });
  const topo = [
    [{ v: e.nome || 'MEPRO APP', s: 5 }],
    [docEmp(e) ? docTxt(e) : ''],
    [`${r.titulo[0].toUpperCase() + r.titulo.slice(1)} – ${r.periodo}`],
    [`Período: ${fdate(r.ini)} a ${fdate(r.fim)}`],
    [`Gerado em ${r.gerado} por ${r.por}`],
    []
  ];
  const A = r.A;
  const resumo = topo.slice();
  if (r.fin) {
    const C = r.C;
    resumo.push(
      cab(['Resumo financeiro', 'Valor']),
      ['Entradas (recebido)', R(C.entradas)],
      ['Saídas (despesas)', R(C.saidas)],
      [B('Saldo do período'), RB(C.saldo)],
      ['Faturado em serviços', R(C.faturado)],
      ['Pago (serviços do período)', R(C.vPagos)],
      ['Pendente (serviços do período)', R(C.vPend)],
      []
    );
  }
  const X = r.barb;
  if (X)
    resumo.push(
      cab(['Atendimentos', 'Quantidade']),
      ['Realizados', X.n],
      ['Agendados', A.agendadas],
      ['Agendamentos concluídos', A.concluidos],
      ['Horário passou sem atendimento', A.atrasados],
      ['Horários marcados (futuros)', A.futuros],
      ['Cancelados', A.cancelados],
      [B('Taxa de comparecimento'), A.taxa === null ? '—' : { v: A.taxa / 100, s: 7 }],
      ...(r.fin ? [['Ticket médio', R(X.ticket)]] : []),
      [],
      cab(['Clientes', 'Quantidade']),
      ['Clientes atendidos', X.clientes],
      ['Novos (1º atendimento)', X.novos],
      ['Já eram clientes', X.recorrentes],
      ['Vieram 2 vezes ou mais', X.voltaram],
      ['Para chamar (30+ dias sem vir)', X.sumidos.length]
    );
  else
    resumo.push(
      cab(['Manutenções', 'Quantidade']),
      ['Agendadas', A.agendadas],
      ['Realizadas (serviços registrados)', A.realizadas],
      ['Agendamentos concluídos', A.concluidos],
      ['Atrasados', A.atrasados],
      ['A realizar (futuros)', A.futuros],
      ['Cancelados', A.cancelados],
      [B('Taxa de realização'), A.taxa === null ? '—' : { v: A.taxa / 100, s: 7 }],
      ['Previstas no período', A.previstas],
      ['Previstas já realizadas', A.prevFeitas],
      ['Previstas em aberto', A.prevAbertas]
    );
  abas.push({ nome: 'Resumo', linhas: resumo, larg: [38, 18] });
  if (r.fin) {
    const C = r.C;
    abas.push({
      nome: 'Fluxo de caixa',
      larg: [30, 16, 16, 16],
      linhas: [
        cab(['Período', 'Entradas', 'Saídas', 'Saldo']),
        ...r.buckets.map((b, i) => [b.full, R(r.bc[i].entradas), R(r.bc[i].saidas), R(r.bc[i].saldo)]),
        [B('Total'), RB(C.entradas), RB(C.saidas), RB(C.saldo)],
        [],
        [{ v: 'Caixa por período (atuais, até hoje)', s: 4 }],
        cab(['Período', 'Entradas', 'Saídas', 'Saldo', 'Faturado', 'Pendente']),
        ...r.porPeriodo.map(p => [p.l, R(p.ent), R(p.sai), R(p.saldo), R(p.fat), R(p.pend)])
      ]
    });
    abas.push({
      nome: 'Movimentações',
      larg: [12, 10, 50, 16],
      linhas: [
        cab(['Data', 'Tipo', 'Descrição', 'Valor']),
        ...r.mov.map(m => [dataExcel(m.d), m.tipo, m.desc, R(m.v)]),
        [B('Saldo'), '', '', RB(soma(r.mov, m => m.v))]
      ]
    });
    abas.push({
      nome: 'Serviços',
      larg: [12, 32, 30, 12, 12, 34, 14],
      linhas: [
        cab(['Data', 'Cliente', 'Serviço', 'Situação', 'Pago em', 'Forma de pagamento', 'Valor']),
        ...r.servicos.map(s => [
          dataExcel(s.d),
          s.cliente,
          s.tipo,
          s.pago ? 'Pago' : 'Pendente',
          s.pagoEm ? dataExcel(s.pagoEm) : '',
          s.forma,
          R(s.v)
        ]),
        [B('Total'), '', '', '', '', '', RB(soma(r.servicos, x => x.v))]
      ]
    });
    if (r.porForma.length)
      abas.push({
        nome: 'Formas de pagamento',
        larg: [32, 12, 16],
        linhas: [
          cab(['Forma de pagamento', 'Quantidade', 'Recebido']),
          ...r.porForma.map(f => [f.l, f.n, R(f.v)]),
          [B('Total'), { v: soma(r.porForma, f => f.n), s: 4 }, RB(soma(r.porForma, f => f.v))]
        ]
      });
    abas.push({
      nome: 'Pendências',
      larg: [12, 32, 30, 8, 14],
      linhas: [
        cab(['Data', 'Cliente', 'Serviço', 'Dias', 'Valor']),
        ...r.pendencias.map(p => [dataExcel(p.d), p.cliente, p.tipo, p.dias, R(p.v)]),
        [B('Total em aberto'), '', '', '', RB(soma(r.pendencias, x => x.v))]
      ]
    });
  }
  if (X) {
    const tq = l => [
      cab(r.fin ? ['Nome', 'Quantidade', 'Valor'] : ['Nome', 'Quantidade']),
      ...l.map(x => (r.fin ? [x.k, x.n, R(x.v)] : [x.k, x.n]))
    ];
    abas.push({
      nome: 'Atendimentos',
      larg: [30, 14, 14],
      linhas: [
        cab(['Período', 'Agendados', 'Realizados']),
        ...r.buckets.map(b => [b.full, b.a.agendadas, b.a.realizadas]),
        [B('Total'), { v: A.agendadas, s: 4 }, { v: A.realizadas, s: 4 }]
      ]
    });
    abas.push({ nome: 'Profissionais', larg: [32, 12, 16], linhas: tq(X.prof) });
    abas.push({ nome: 'Serviços mais feitos', larg: [40, 12, 16], linhas: tq(X.serv) });
    if (X.prod.length) abas.push({ nome: 'Produtos vendidos', larg: [40, 12, 16], linhas: tq(X.prod) });
    abas.push({
      nome: 'Clientes para chamar',
      larg: [32, 18, 12, 10],
      linhas: [
        cab(['Cliente', 'Telefone', 'Último', 'Dias']),
        ...X.sumidos.map(x => [x.c.nome, x.c.telefone || '', dataExcel(x.d), x.dias])
      ]
    });
    abas.push({
      nome: 'Agenda',
      larg: [12, 8, 32, 30, 20, 14],
      linhas: [
        cab(['Data', 'Hora', 'Cliente', 'Serviço', 'Profissional', 'Situação']),
        ...r.agenda.map(a => [dataExcel(a.d), a.h, a.cliente, a.tipo, a.prof, a.status])
      ]
    });
  } else {
    abas.push({
      nome: 'Manutenções',
      larg: [30, 14, 14],
      linhas: [
        cab(['Período', 'Agendadas', 'Realizadas']),
        ...r.buckets.map(b => [b.full, b.a.agendadas, b.a.realizadas]),
        [B('Total'), { v: A.agendadas, s: 4 }, { v: A.realizadas, s: 4 }]
      ]
    });
    abas.push({
      nome: 'Agenda',
      larg: [12, 8, 32, 30, 14],
      linhas: [
        cab(['Data', 'Hora', 'Cliente', 'Atendimento', 'Situação']),
        ...r.agenda.map(a => [dataExcel(a.d), a.h, a.cliente, a.tipo, a.status])
      ]
    });
  }
  return montarXLSX(abas);
}
function montarXLSX(abas) {
  const enc = new TextEncoder(),
    F = (name, s) => ({ name, data: enc.encode(s) });
  const styles =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<numFmts count="2"><numFmt numFmtId="164" formatCode="&quot;R$&quot; #,##0.00;[Red]-&quot;R$&quot; #,##0.00"/><numFmt numFmtId="165" formatCode="dd/mm/yyyy"/></numFmts>' +
    '<fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="14"/><color rgb="FF0B6E8A"/><name val="Calibri"/></font></fonts>' +
    '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE3F3F8"/><bgColor indexed="64"/></patternFill></fill></fills>' +
    '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
    '<cellXfs count="8"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>' +
    '<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="164" fontId="1" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/>' +
    '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/>' +
    '<xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="9" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs>' +
    '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
  const files = [
    F(
      '[Content_Types].xml',
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
        abas
          .map(
            (a, i) =>
              `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`
          )
          .join('') +
        '</Types>'
    ),
    F(
      '_rels/.rels',
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'
    ),
    F(
      'xl/workbook.xml',
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' +
        abas.map((a, i) => `<sheet name="${xesc(a.nome)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('') +
        '</sheets></workbook>'
    ),
    F(
      'xl/_rels/workbook.xml.rels',
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        abas
          .map(
            (a, i) =>
              `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`
          )
          .join('') +
        `<Relationship Id="rId${abas.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`
    ),
    F('xl/styles.xml', styles),
    ...abas.map((a, i) => F(`xl/worksheets/sheet${i + 1}.xml`, planilhaXML(a.linhas, a.larg)))
  ];
  return zipArquivos(files);
}
function exportarXLSX() {
  try {
    entregarArquivo(
      nomeArquivo('xlsx'),
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      gerarXLSX()
    );
  } catch (e) {
    console.error(e);
    toast('Erro ao gerar a planilha');
  }
}
