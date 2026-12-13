/* ================= MÃO DE OBRA (cadastro de serviços – módulo de serviços) ================= */
const UN_MAO = [
  ['serv', 'serviço'],
  ['h', 'hora'],
  ['m2', 'm²'],
  ['m', 'metro'],
  ['visita', 'visita'],
  ['un', 'unidade'],
  ['km', 'km']
];
const unMao = k => (UN_MAO.find(u => u[0] === k) || [k, k || 'serviço'])[1];
const mao = id => (db.maoobra || []).find(m => m.id === id);
function vMaoObra() {
  const q = st.q.mao || '',
    l = (db.maoobra || [])
      .filter(m => match(q, m.nome, m.codigo, m.categoria, m.descricao))
      .sort((a, b) => a.nome.localeCompare(b.nome));
  let h = `<input class="search" placeholder="Buscar serviço por nome, código ou categoria" value="${esc(q)}" oninput="st.q.mao=this.value;clearTimeout(window._sq);window._sq=setTimeout(()=>{const p=this.selectionStart;render();const s=document.querySelector('.search');s.focus();s.setSelectionRange(p,p)},250)">`;
  if (ehBarbearia() && pode('produtos'))
    h += `<button class="btn sec w" style="margin:0 0 10px" onclick="importarBarbearia()">📋 Importar serviços de barbearia (preços de exemplo)</button>`;
  if (!(db.maoobra || []).length) {
    const rq = itensRapidos();
    return (
      h +
      empty(
        'tool',
        'Nenhum serviço cadastrado.<div class="hint" style="margin:6px 0 0">Cadastre os serviços que você cobra (instalação, limpeza, visita técnica…) para usar nos orçamentos.</div>',
        `<br><button class="btn" onclick="formMaoObra()">Cadastrar serviço</button>${rq.length && pode('produtos') ? `<br><button class="btn sec" style="margin-top:8px" onclick="importarRapidos()">Importar os ${rq.length} itens rápidos do orçamento</button>` : ''}`
      )
    );
  }
  if (!l.length) return h + empty('tool', 'Nenhum serviço encontrado.');
  const cats = [...new Set(l.map(m => m.categoria || ''))].sort();
  return (
    h +
    cats
      .map(
        c =>
          (cats.length > 1 || c
            ? `<div class="dgroup">${esc(c || 'Sem categoria')} · ${l.filter(m => (m.categoria || '') === c).length}</div>`
            : '') +
          l
            .filter(m => (m.categoria || '') === c)
            .map(itemMao)
            .join('')
      )
      .join('')
  );
}
function itemMao(m) {
  return `<div class="item ${m.ativo === false ? 'cancel' : ''}" onclick="formMaoObra('${m.id}')"><div class="av" style="border-radius:12px;background:#fff3e0;color:#b4541a">🛠️</div><div class="b"><div class="t">${esc(m.nome)}${m.ativo === false ? ' <span class="tag">inativo</span>' : ''}</div><div class="s">${[m.codigo ? 'Cód. ' + esc(m.codigo) : '', m.tempo ? '⏱ ' + esc(m.tempo) : ''].filter(Boolean).join(' · ') || '&nbsp;'}</div>${m.descricao ? `<div class="s">${esc(m.descricao)}</div>` : ''}</div><div style="text-align:right;white-space:nowrap"><b>${money(m.valor)}</b><div class="s" style="font-size:12px;color:var(--mut)">por ${unMao(m.unidade)}</div></div></div>`;
}
function formMaoObra(id) {
  if (!recGuard('maoobra')) return;
  if (!pode('produtos')) {
    toast('Você não tem permissão para isso');
    return;
  }
  const m = id ? mao(id) : { unidade: 'serv', ativo: true };
  const cats = [...new Set((db.maoobra || []).map(x => x.categoria).filter(Boolean))];
  openSheet(
    id ? 'Editar serviço do catálogo' : 'Novo serviço do catálogo',
    `
  <label>Nome do serviço *</label><input class="in" id="moNome" value="${esc(m.nome)}" placeholder="${ehOficina() ? 'Ex: Alinhamento e balanceamento' : 'Ex: Instalação de split 12.000 BTUs'}">
  <div class="row"><div><label>Código</label><input class="in" id="moCod" value="${esc(m.codigo)}" placeholder="Opcional"></div><div><label>Categoria</label><input class="in" id="moCat" list="moCats" value="${esc(m.categoria)}" placeholder="Ex: Instalação"><datalist id="moCats">${cats.map(c => `<option value="${esc(c)}">`).join('')}</datalist></div></div>
  <div class="row"><div><label>Valor (R$) *</label><input class="in" id="moValor" inputmode="decimal" value="${m.valor ? moneyIn(m.valor) : ''}" placeholder="0,00"></div><div><label>Cobrado por</label><select class="in" id="moUn">${UN_MAO.filter(
    ([k]) => k !== 'km' || ehRefrigeracao() || m.unidade === 'km'
  )
    .map(([k, l]) => `<option value="${k}" ${m.unidade === k ? 'selected' : ''}>${l}</option>`)
    .join('')}</select></div></div>
  <label>Tempo estimado</label><input class="in" id="moTempo" value="${esc(m.tempo)}" placeholder="Ex: 2 horas">
  <label>Descrição (aparece no orçamento)</label><textarea class="in" id="moDesc" placeholder="O que está incluso neste serviço">${esc(m.descricao)}</textarea>
  ${id ? `<label class="check"><input type="checkbox" id="moAtivo" ${m.ativo !== false ? 'checked' : ''}> Ativo (aparece no orçamento)</label>` : ''}
  <div class="btns"><button class="btn full" onclick="saveMaoObra('${id || ''}')">${ic('check')}Salvar serviço</button>${id ? `<button class="btn ghost full" onclick="delMaoObra('${id}')">${ic('trash')}Excluir</button>` : ''}</div>`
  );
}
function saveMaoObra(id) {
  if (!formEmpOk()) return;
  const d = {
    nome: val('moNome'),
    codigo: val('moCod'),
    categoria: val('moCat'),
    valor: nv(val('moValor')),
    unidade: val('moUn'),
    tempo: val('moTempo'),
    descricao: val('moDesc'),
    ativo: $('moAtivo') ? $('moAtivo').checked : true
  };
  if (!d.nome) {
    toast('Informe o nome do serviço');
    return;
  }
  if (!(d.valor > 0)) {
    toast('Informe o valor do serviço');
    return;
  }
  if ((db.maoobra || []).some(x => x.id !== id && semAcento(x.nome) === semAcento(d.nome))) {
    toast('Já existe um serviço com este nome');
    return;
  }
  db.maoobra = db.maoobra || [];
  if (id) Object.assign(mao(id), d);
  else db.maoobra.push(Object.assign({ id: uid(), criado: Date.now() }, d));
  save();
  closeSheet();
  st.f.catalogo = 'mao';
  render();
  toast('Serviço salvo');
}
function delMaoObra(id) {
  askConfirm(
    'Excluir este serviço do catálogo? Os orçamentos já feitos mantêm a descrição e o valor.',
    () => {
      db.maoobra = db.maoobra.filter(m => m.id !== id);
      save();
      closeSheet();
      render();
    },
    'Excluir'
  );
}
/* barbearia: lista pronta (baseada nos motivos do ramo) com preço e tempo de exemplo, para ajustar depois */
const BARB_SERVS = [
  [
    'Cabelo',
    [
      ['Corte masculino', 35, '40 min'],
      ['Corte infantil', 30, '30 min'],
      ['Corte degradê (fade)', 40, '45 min'],
      ['Corte na tesoura', 45, '50 min'],
      ['Corte na máquina', 25, '20 min'],
      ['Pezinho / acabamento', 10, '10 min'],
      ['Desenho / risco no cabelo', 10, '10 min'],
      ['Lavagem', 10, '10 min'],
      ['Penteado', 20, '20 min'],
      ['Hidratação capilar', 30, '30 min']
    ]
  ],
  [
    'Barba',
    [
      ['Barba', 25, '30 min'],
      ['Barba completa com toalha quente', 35, '40 min'],
      ['Aparar / modelar barba', 20, '20 min'],
      ['Barboterapia', 45, '45 min'],
      ['Pigmentação de barba', 30, '30 min']
    ]
  ],
  [
    'Combos',
    [
      ['Corte + barba', 55, '1h'],
      ['Corte + barba + sobrancelha (combo)', 65, '1h10'],
      ['Dia do noivo', 150, '2h']
    ]
  ],
  [
    'Química',
    [
      ['Pigmentação de cabelo', 30, '30 min'],
      ['Luzes / reflexo', 80, '1h30'],
      ['Platinado / nevou', 120, '2h'],
      ['Coloração / tintura', 50, '1h'],
      ['Relaxamento', 60, '1h'],
      ['Progressiva / alisamento', 100, '1h30'],
      ['Selagem', 80, '1h30']
    ]
  ],
  [
    'Outros',
    [
      ['Sobrancelha', 15, '10 min'],
      ['Limpeza de pele', 40, '40 min'],
      ['Depilação de nariz / orelha (cera)', 15, '10 min']
    ]
  ]
];
function importarBarbearia() {
  askConfirm(
    'Cadastrar os serviços de barbearia com preços e tempos de exemplo? Os que já existem (mesmo nome) não são alterados. Depois ajuste os valores em cada serviço.',
    () => {
      db.maoobra = db.maoobra || [];
      let n = 0;
      BARB_SERVS.forEach(([cat, l]) =>
        l.forEach(([nome, valor, tempo]) => {
          if (!db.maoobra.some(m => semAcento(m.nome) === semAcento(nome))) {
            db.maoobra.push({
              id: uid(),
              criado: Date.now(),
              nome,
              valor,
              tempo,
              categoria: cat,
              unidade: 'serv',
              ativo: true,
              descricao: '',
              codigo: ''
            });
            n++;
          }
        })
      );
      save();
      st.f.catalogo = 'mao';
      render();
      toast(
        n
          ? `${n} serviço${n === 1 ? '' : 's'} importado${n === 1 ? '' : 's'} · ajuste os preços`
          : 'Todos os serviços já estavam cadastrados'
      );
    },
    'Importar'
  );
}
function importarRapidos() {
  const l = itensRapidos();
  db.maoobra = db.maoobra || [];
  let n = 0;
  l.forEach(r => {
    if (!db.maoobra.some(m => semAcento(m.nome) === semAcento(r.desc))) {
      db.maoobra.push({
        id: uid(),
        criado: Date.now(),
        nome: r.desc,
        valor: Number(r.valor) || 0,
        unidade: 'serv',
        ativo: true
      });
      n++;
    }
  });
  save();
  render();
  toast(`${n} serviço${n === 1 ? '' : 's'} importado${n === 1 ? '' : 's'}`);
}

/* ---- itens separados: produtos x mão de obra ---- */
const TIPO_IT = { produto: ['📦', 'Produtos', 'Subtotal produtos'], mao: ['🛠️', 'Serviços', 'Subtotal serviços'] };
const tipoIt = i => (i && i.tipo === 'produto' ? 'produto' : 'mao');
function itensGrupos(itens) {
  return ['produto', 'mao']
    .map(k => {
      const l = (itens || []).filter(i => tipoIt(i) === k);
      return {
        k,
        ico: TIPO_IT[k][0],
        l: TIPO_IT[k][1],
        sl: TIPO_IT[k][2],
        itens: l,
        sub: l.reduce((a, i) => a + (Number(i.qtd) || 0) * (Number(i.valor) || 0), 0)
      };
    })
    .filter(g => g.itens.length);
}
const unIt = i => (tipoIt(i) === 'produto' ? i.unidade || 'un' : i.unidade ? unMao(i.unidade) : '');
function itensHtml(itens, desconto, total, destaque) {
  const gs = itensGrupos(itens);
  if (!gs.length) return '';
  return (
    gs
      .map(
        g => `<div class="igrp ${g.k}${destaque ? ' dest' : ''}"><div class="igh"><span>${g.ico} ${g.l}</span><small>${g.itens.length} ite${g.itens.length === 1 ? 'm' : 'ns'}</small></div>
   ${g.itens.map(i => `<div class="kv"><span style="color:var(--tx)">${fmtQtd(i.qtd)}${unIt(i) ? ' ' + esc(unIt(i)) : '×'} ${esc(i.desc)}<br><small style="color:var(--mut)">${money(i.valor)}${unIt(i) ? ' / ' + esc(unIt(i)) : ' un.'}</small></span><span>${money(i.qtd * i.valor)}</span></div>`).join('')}
   <div class="isub"><span>${g.sl}</span><b>${money(g.sub)}</b></div></div>`
      )
      .join('') +
    (gs.length > 1 || desconto
      ? `<div class="itot">${gs.map(g => `<div><span>${g.sl}</span><span>${money(g.sub)}</span></div>`).join('')}${desconto ? `<div><span>Desconto</span><span>- ${money(desconto)}</span></div>` : ''}</div>`
      : '') +
    `<div class="total"><span>Total</span><span>${money(total)}</span></div>`
  );
}
function itensTexto(itens, desconto) {
  const gs = itensGrupos(itens);
  return (
    gs
      .map(
        g =>
          `*${g.l.toUpperCase()}*\n` +
          g.itens
            .map(i => `• ${fmtQtd(i.qtd)}${unIt(i) ? ' ' + unIt(i) : 'x'} ${i.desc} – ${money(i.qtd * i.valor)}`)
            .join('\n') +
          `\n_${g.sl}: ${money(g.sub)}_`
      )
      .join('\n\n') + (desconto ? `\nDesconto: -${money(desconto)}` : '')
  );
}
function itensPdf(doc, itens, desconto, total, cor) {
  const M = doc.M,
    W = doc.W,
    larg = W - 2 * M,
    gs = itensGrupos(itens);
  const tot = (k, v, b) => {
    doc.texto(W - M - 110, doc.y - 10, k, b ? 11 : 9.5, { align: 'right', bold: b, cor: b ? '#16232b' : '#61727c' });
    doc.texto(W - M - 5, doc.y - 10, v, b ? 12 : 9.5, { align: 'right', bold: b, cor: b ? cor : '#16232b' });
    doc.y -= b ? 20 : 15;
  };
  if (!gs.length) {
    doc.texto(M, doc.y - 10, 'Nenhum item.', 9, { cor: '#61727c' });
    doc.y -= 20;
  }
  gs.forEach(g => {
    doc.garantir(60);
    doc.ret(M, doc.y - 18, larg, 18, g.k === 'produto' ? '#eef4ff' : '#fff4e8');
    doc.texto(
      M + 8,
      doc.y - 12.5,
      (g.k === 'produto' ? 'PRODUTOS' : 'SERVIÇOS') + `  (${g.itens.length} ite${g.itens.length === 1 ? 'm' : 'ns'})`,
      9.5,
      { bold: true, cor: g.k === 'produto' ? '#2c45d6' : '#b4541a' }
    );
    doc.y -= 22;
    pdfTabela(
      doc,
      [
        { t: g.k === 'produto' ? 'Produto' : 'Serviço', w: larg - 235 },
        { t: 'Qtd', w: 60, align: 'right' },
        { t: 'Valor unit.', w: 80, align: 'right' },
        { t: 'Total', w: 95, align: 'right' }
      ],
      g.itens.map(i => ({
        c: [i.desc, fmtQtd(i.qtd) + (unIt(i) ? ' ' + unIt(i) : ''), money(i.valor), money(i.qtd * i.valor)]
      }))
    );
    doc.y += 4;
    tot(g.sl, money(g.sub));
    doc.y -= 6;
  });
  doc.garantir(80);
  doc.linha(W - M - 260, doc.y - 2, W - M, doc.y - 2, '#c9d3d9', 0.8);
  doc.y -= 6;
  if (gs.length > 1) gs.forEach(g => tot(g.sl, money(g.sub)));
  if (desconto) tot('Desconto', '- ' + money(desconto));
  tot('TOTAL', money(total), true);
}
