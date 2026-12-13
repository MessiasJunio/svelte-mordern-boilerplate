/* ================= LISTA DE PRESENÇA (chamada por ano escolar, turma e turno) ================= */
const PRES = [
  ['P', 'Presente', 'ok'],
  ['F', 'Falta', 'bad'],
  ['J', 'Falta justificada', 'warn']
];
const freqMin = () => Number(db.config.freqMin) || 75;
const clKey = (ano, turma, turno) => [ano || '', turma || '', turno || ''].join('|');
const clNome = k => {
  const [a, t, tn] = k.split('|');
  return anoCurto(a) + (t ? ' – Turma ' + t : '') + (tn ? ' · ' + tn : '');
};
const alunoAtivo = a => a.situacao !== 'inativo' && a.situacao !== 'transferido';
function classesLista() {
  const m = {};
  (db.alunos || []).filter(alunoAtivo).forEach(a => {
    const k = clKey(a.ano, a.turma, a.turno);
    (m[k] = m[k] || { k, ano: a.ano, turma: a.turma || '', turno: a.turno || '', n: 0 }).n++;
  });
  const ord = k => ANOS_ESC.findIndex(x => x[0] === k);
  return Object.values(m).sort(
    (x, y) => ord(x.ano) - ord(y.ano) || x.turma.localeCompare(y.turma) || x.turno.localeCompare(y.turno)
  );
}
function alunosDaClasse(k) {
  return (db.alunos || [])
    .filter(a => alunoAtivo(a) && clKey(a.ano, a.turma, a.turno) === k)
    .sort((x, y) => x.nome.localeCompare(y.nome));
}
function contaPres(c) {
  const v = Object.values(c.presencas || {});
  return {
    P: v.filter(x => x === 'P').length,
    F: v.filter(x => x === 'F').length,
    J: v.filter(x => x === 'J').length,
    t: v.length
  };
}
function freqAluno(a, de, ate, mat) {
  const cs = (db.chamadas || []).filter(
    c => c.presencas && c.presencas[a.id] && (!de || c.data >= de) && (!ate || c.data <= ate) && matOk(c, mat)
  );
  const n = cs.length,
    P = cs.filter(c => c.presencas[a.id] === 'P').length,
    F = cs.filter(c => c.presencas[a.id] === 'F').length,
    J = cs.filter(c => c.presencas[a.id] === 'J').length;
  return { n, P, F, J, pct: n ? Math.round(((P + J) / n) * 1000) / 10 : null };
}
function vPresenca() {
  const f = (st.fp = st.fp || {}),
    cls = classesLista();
  let l = (db.chamadas || []).slice();
  if (f.cl) l = l.filter(c => clKey(c.ano, c.turma, c.turno) === f.cl);
  l = l.filter(c => matOk(c, f.mat));
  l.sort((a, b) => b.data.localeCompare(a.data) || (b.criado || 0) - (a.criado || 0));
  let h = `<div class="btns" style="margin-top:0"><button class="btn full" onclick="formChamada()">✅ Fazer chamada</button></div>
  <div style="display:flex;gap:8px;margin-bottom:10px"><select class="in" style="flex:1" onchange="st.fp.cl=this.value;render()"><option value="">Todas as turmas</option>${cls.map(c => `<option value="${esc(c.k)}" ${f.cl === c.k ? 'selected' : ''}>${esc(clNome(c.k))} (${c.n})</option>`).join('')}</select>
  <button class="btn sec" onclick="relFrequencia()">📊 Frequência</button></div>
  <select class="in" style="margin:-2px 0 10px" onchange="st.fp.mat=this.value;render()">${matOpts(f.mat)}</select>`;
  if (!cls.length)
    return (
      h +
      empty(
        'users',
        'Cadastre os alunos com ano escolar, turma e turno para fazer a chamada.',
        `<br><button class="btn" onclick="go('alunos')">Ir para Alunos</button>`
      )
    );
  if (!l.length) return h + empty('cal', 'Nenhuma chamada registrada' + (f.cl || f.mat ? ' com esses filtros.' : '.'));
  let dAnt = '';
  return (
    h +
    l
      .slice(0, 120)
      .map(c => {
        const n = contaPres(c),
          g =
            c.data !== dAnt
              ? `<div class="dgroup">${c.data === today() ? 'Hoje · ' : ''}${fdate(c.data)} · ${diaSemana(c.data)}</div>`
              : '';
        dAnt = c.data;
        return (
          g +
          `<div class="item" onclick="formChamada('${c.id}')"><div class="av" style="border-radius:12px;background:#e8f6ee;color:var(--ok);font-size:12px;font-weight:700">${n.t ? Math.round(((n.P + n.J) / n.t) * 100) : 0}%</div><div class="b"><div class="t">${esc(clNome(clKey(c.ano, c.turma, c.turno)))}</div><div style="margin:2px 0">${c.materiaId ? `<span class="tag" style="background:#e9eefc;color:#2c45d6">📘 ${esc(matNome(c.materiaId))}</span>` : '<span class="tag">Sem matéria · chamada do dia</span>'}</div><div class="s">${n.P} presente${n.P === 1 ? '' : 's'} · <span style="color:${n.F ? 'var(--bad)' : 'inherit'}">${n.F} falta${n.F === 1 ? '' : 's'}</span>${n.J ? ` · ${n.J} justificada${n.J === 1 ? '' : 's'}` : ''}${c.por ? ' · ' + esc(c.por) : ''}</div></div></div>`
        );
      })
      .join('')
  );
}
function matOk(c, f) {
  return !f || (f === 'sem' ? !c.materiaId : c.materiaId === f);
}
function matOpts(sel) {
  return `<option value="">Todas as matérias</option><option value="sem" ${sel === 'sem' ? 'selected' : ''}>Sem matéria (chamada do dia)</option>${materias()
    .map(m => `<option value="${m.id}" ${sel === m.id ? 'selected' : ''}>${esc(m.nome)}</option>`)
    .join('')}`;
}
function diaSemana(d) {
  return ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'][new Date(d + 'T12:00').getDay()];
}
let chamEd = null;
function formChamada(id, pre) {
  if (!recGuard('presenca')) return;
  pre = pre || {};
  const cls = classesLista();
  if (!cls.length) {
    toast('Cadastre os alunos com ano escolar, turma e turno primeiro');
    go('alunos');
    return;
  }
  const c = id ? (db.chamadas || []).find(x => x.id === id) : null;
  chamEd = {
    id: id || '',
    k: c ? clKey(c.ano, c.turma, c.turno) : pre.k || (st.fp && st.fp.cl) || cls[0].k,
    data: c ? c.data : pre.data || today(),
    mat: c ? c.materiaId || '' : st.fp && st.fp.mat && st.fp.mat !== 'sem' ? st.fp.mat : '',
    pres: c ? Object.assign({}, c.presencas) : {},
    obs: c ? c.obs || '' : ''
  };
  if (!c && !cls.some(x => x.k === chamEd.k)) chamEd.k = cls[0].k;
  const [ano, turma, turno] = chamEd.k.split('|');
  openSheet(
    id ? 'Chamada · ' + fdate(c.data) : '✅ Fazer chamada',
    `
  <label>Ano escolar</label><select class="in" id="chAno" onchange="chSel('ano')" ${id ? 'disabled' : ''}>${[...new Set(cls.map(x => x.ano))].map(a => `<option value="${a}" ${a === ano ? 'selected' : ''}>${esc(anoNome(a))}</option>`).join('')}</select>
  <div class="row"><div><label>Turma</label><select class="in" id="chTurma" onchange="chSel('turma')" ${id ? 'disabled' : ''}></select></div><div><label>Turno</label><select class="in" id="chTurno" onchange="chSel('turno')" ${id ? 'disabled' : ''}></select></div></div>
  <div class="row"><div><label>Data da aula</label><input class="in" type="date" id="chData" value="${chamEd.data}" max="${today()}" onchange="chamEd.data=this.value;chAviso()"></div>
  <div><label>Matéria / aula</label><select class="in" id="chMat" onchange="chamEd.mat=this.value;chAviso()"><option value="">Sem matéria (chamada do dia)</option>${materias()
    .map(m => `<option value="${m.id}" ${chamEd.mat === m.id ? 'selected' : ''}>${esc(m.nome)}</option>`)
    .join('')}</select></div></div>
  <div id="chAviso"></div>
  <div class="chres" id="chRes"></div>
  <div style="display:flex;gap:6px;margin:6px 0"><button type="button" class="btn sec" style="flex:1;padding:8px" onclick="chTodos('P')">✓ Todos presentes</button><button type="button" class="btn sec" style="flex:1;padding:8px" onclick="chTodos('F')">✗ Todos faltaram</button></div>
  <div class="hint" style="margin:2px 2px 6px">Toque no aluno para alternar: <b style="color:var(--ok)">P</b> presente → <b style="color:var(--bad)">F</b> falta → <b style="color:var(--warn)">J</b> justificada</div>
  <div id="chLista"></div>
  <label>Observações da aula</label><input class="in" id="chObs" value="${esc(chamEd.obs)}" placeholder="Ex: conteúdo dado, ocorrências…">
  <div class="btns"><button class="btn full" onclick="salvarChamada()">${ic('check')}Salvar chamada</button>
  <button class="btn sec full" onclick="exportarListaPresenca()">📄 Lista de presença em PDF</button>
  ${id ? `<button class="btn ghost full" onclick="delChamada('${id}')">${ic('trash')}Excluir chamada</button>` : ''}</div>`
  );
  chSel(null, true);
}
function chSel(nivel, ini) {
  const cls = classesLista();
  let [ano, turma, turno] = chamEd.k.split('|');
  if (!ini) {
    ano = val('chAno');
    if (nivel !== 'ano') turma = val('chTurma');
    if (nivel === 'turno') turno = val('chTurno');
  }
  const ts = [...new Set(cls.filter(x => x.ano === ano).map(x => x.turma))];
  if (!ts.includes(turma)) turma = ts[0] || '';
  const tns = cls.filter(x => x.ano === ano && x.turma === turma).map(x => x.turno);
  if (!tns.includes(turno)) turno = tns[0] || '';
  $('chTurma').innerHTML = ts
    .map(t => `<option value="${esc(t)}" ${t === turma ? 'selected' : ''}>${esc(t || '—')}</option>`)
    .join('');
  $('chTurno').innerHTML = tns
    .map(t => `<option value="${esc(t)}" ${t === turno ? 'selected' : ''}>${esc(t || 'Sem turno')}</option>`)
    .join('');
  const nk = clKey(ano, turma, turno);
  if (nk !== chamEd.k && !chamEd.id) {
    chamEd.k = nk;
    chamEd.pres = {};
  }
  if (!chamEd.id)
    alunosDaClasse(chamEd.k).forEach(a => {
      if (!chamEd.pres[a.id]) chamEd.pres[a.id] = 'P';
    });
  chRender();
  chAviso();
}
function chAlunos() {
  const l = alunosDaClasse(chamEd.k);
  if (chamEd.id)
    Object.keys(chamEd.pres).forEach(id => {
      const a = aluno(id);
      if (a && !l.includes(a)) l.push(a);
    });
  return l;
}
function chRender() {
  const l = chAlunos();
  $('chLista').innerHTML =
    l
      .map((a, i) => {
        const v = chamEd.pres[a.id] || '',
          p = PRES.find(x => x[0] === v);
        return `<div class="chrow ${v}" onclick="chToggle('${a.id}')"><span class="lnn">${i + 1}</span><span class="lnnome">${esc(a.nome)}${a.matricula ? `<small>Matr. ${esc(a.matricula)}</small>` : ''}</span><span class="chst ${p ? p[2] : ''}">${v || '–'}</span></div>`;
      })
      .join('') || '<div class="hint">Nenhum aluno ativo nesta turma/turno.</div>';
  const n = contaPres({ presencas: Object.fromEntries(l.map(a => [a.id, chamEd.pres[a.id]]).filter(x => x[1])) });
  $('chRes').innerHTML =
    `<div><b>${l.length}</b><span>alunos</span></div><div class="ok"><b>${n.P}</b><span>presentes</span></div><div class="bad"><b>${n.F}</b><span>faltas</span></div><div class="warn"><b>${n.J}</b><span>justific.</span></div>`;
}
function chToggle(id) {
  const o = ['P', 'F', 'J'],
    v = chamEd.pres[id];
  chamEd.pres[id] = o[(o.indexOf(v) + 1) % 3];
  chRender();
}
function chTodos(v) {
  chAlunos().forEach(a => (chamEd.pres[a.id] = v));
  chRender();
}
function chDup() {
  const [ano, turma, turno] = chamEd.k.split('|');
  return (db.chamadas || []).find(
    c =>
      c.id !== chamEd.id &&
      c.data === val('chData') &&
      clKey(c.ano, c.turma, c.turno) === chamEd.k &&
      (c.materiaId || '') === (val('chMat') || '')
  );
}
function chAviso() {
  const el = $('chAviso');
  if (!el) return;
  const d = chDup();
  el.innerHTML = d
    ? `<div class="hint" style="color:var(--warn);margin:6px 2px">⚠️ Já existe chamada desta turma${d.materiaId ? ' e matéria' : ''} em ${fdate(d.data)}. <button type="button" class="mutlink" onclick="formChamada('${d.id}')">Abrir a existente</button></div>`
    : '';
}
function salvarChamada() {
  const d = val('chData');
  if (!d) {
    toast('Informe a data da aula');
    return;
  }
  if (d > today()) {
    toast('A data não pode ser futura');
    return;
  }
  const l = chAlunos();
  if (!l.length) {
    toast('Nenhum aluno nesta turma');
    return;
  }
  if (chDup()) {
    toast('Já existe uma chamada desta turma nesta data – abra a existente');
    return;
  }
  const [ano, turma, turno] = chamEd.k.split('|'),
    pres = {};
  l.forEach(a => {
    if (chamEd.pres[a.id]) pres[a.id] = chamEd.pres[a.id];
  });
  const reg = {
    data: d,
    ano,
    turma,
    turno,
    materiaId: val('chMat'),
    presencas: pres,
    obs: val('chObs'),
    por: st.user.nome,
    alterado: Date.now()
  };
  db.chamadas = db.chamadas || [];
  if (chamEd.id)
    Object.assign(
      db.chamadas.find(c => c.id === chamEd.id),
      reg
    );
  else db.chamadas.push(Object.assign({ id: uid(), criado: Date.now() }, reg));
  const n = contaPres(reg);
  save();
  closeSheet();
  if (st.view !== 'presenca') go('presenca');
  else render();
  toast(`Chamada salva · ${n.P} presente${n.P === 1 ? '' : 's'}, ${n.F} falta${n.F === 1 ? '' : 's'}`);
}
function delChamada(id) {
  askConfirm(
    'Excluir esta chamada?',
    () => {
      db.chamadas = db.chamadas.filter(c => c.id !== id);
      save();
      closeSheet();
      render();
    },
    'Excluir'
  );
}
/* ---- registro individual de presença do aluno (por matéria) ---- */
function regsAluno(a, f) {
  f = f || {};
  return (db.chamadas || [])
    .filter(
      c =>
        c.presencas &&
        c.presencas[a.id] &&
        (!f.de || c.data >= f.de) &&
        (!f.ate || c.data <= f.ate) &&
        matOk(c, f.mat) &&
        (!f.st || (f.st === 'faltas' ? c.presencas[a.id] !== 'P' : c.presencas[a.id] === f.st))
    )
    .sort((x, y) => y.data.localeCompare(x.data));
}
function regGrupos(a, f) {
  const l = regsAluno(a, f),
    m = {};
  l.forEach(c => {
    const k = c.materiaId || '';
    (m[k] = m[k] || []).push(c);
  });
  return Object.keys(m)
    .sort((x, y) => (x ? matNome(x) : '').localeCompare(y ? matNome(y) : ''))
    .map(k => {
      const cs = m[k],
        P = cs.filter(c => c.presencas[a.id] === 'P').length,
        F = cs.filter(c => c.presencas[a.id] === 'F').length,
        J = cs.filter(c => c.presencas[a.id] === 'J').length;
      return {
        k,
        nome: k ? matNome(k) : 'Sem matéria (chamada do dia)',
        cs,
        P,
        F,
        J,
        pct: cs.length ? Math.round(((P + J) / cs.length) * 1000) / 10 : null
      };
    });
}
function regPresAluno(id) {
  const a = aluno(id);
  if (!a) return;
  const y = anoLetivo();
  const f = (st.rpa =
    st.rpa && st.rpa.id === id ? st.rpa : { id, mat: '', st: '', de: y + '-01-01', ate: y + '-12-31' });
  openSheet(
    '📋 Registro de presença',
    `<div class="card" style="margin-top:0"><b>${esc(a.nome)}</b><div class="hint" style="margin:2px 0 0">${esc(turmaNome(a))}${a.matricula ? ' · Matr. ' + esc(a.matricula) : ''}</div></div>
  <select class="in" onchange="st.rpa.mat=this.value;rpaRender()">${matOpts(f.mat)}</select>
  <div class="row"><div><label>De</label><input class="in" type="date" value="${f.de}" onchange="st.rpa.de=this.value;rpaRender()"></div><div><label>Até</label><input class="in" type="date" value="${f.ate}" onchange="st.rpa.ate=this.value;rpaRender()"></div></div>
  <div class="chips" style="margin:8px 0">${[
    ['', 'Todos'],
    ['P', 'Presenças'],
    ['faltas', 'Faltas'],
    ['J', 'Justificadas']
  ]
    .map(
      ([k, l]) =>
        `<button class="chip rpaSt ${f.st === k ? 'on' : ''}" data-k="${k}" onclick="st.rpa.st='${k}';document.querySelectorAll('.rpaSt').forEach(b=>b.classList.toggle('on',b.dataset.k==='${k}'));rpaRender()">${l}</button>`
    )
    .join('')}</div>
  <div id="rpaBody"></div>
  <div class="btns"><button class="btn sec full" onclick="exportarRegPres('${id}')">📄 Registro individual em PDF</button><button class="btn sec full" onclick="verAluno('${id}')">Voltar à ficha</button></div>`
  );
  rpaRender();
}
function rpaRender() {
  const el = $('rpaBody');
  if (!el) return;
  const f = st.rpa,
    a = aluno(f.id),
    gs = regGrupos(a, f);
  if (!gs.length) {
    el.innerHTML = '<div class="hint" style="margin:10px 2px">Nenhum registro de presença com esses filtros.</div>';
    return;
  }
  const tot = regsAluno(a, Object.assign({}, f, { st: '' })),
    tP = tot.filter(c => c.presencas[a.id] !== 'F').length;
  el.innerHTML =
    (f.st
      ? ''
      : `<div class="kpis">${kpi('Registros', tot.length)}${kpi('Frequência', tot.length ? String(Math.round((tP / tot.length) * 1000) / 10).replace('.', ',') + '%' : '–', tot.length && (tP / tot.length) * 100 < freqMin() ? 'neg' : 'pos')}</div>`) +
    gs
      .map(
        g => `<div class="rpgrp"><div class="rph"><b>${g.k ? '📘 ' : ''}${esc(g.nome)}</b><span>${g.cs.length} registro${g.cs.length === 1 ? '' : 's'}${f.st ? '' : ` · <b style="color:var(--${g.pct < freqMin() ? 'bad' : 'ok'})">${String(g.pct).replace('.', ',')}%</b>`}</span></div>
   <div class="hint" style="margin:0 0 4px">${g.P} presença${g.P === 1 ? '' : 's'} · ${g.F} falta${g.F === 1 ? '' : 's'}${g.J ? ' · ' + g.J + ' justificada' + (g.J === 1 ? '' : 's') : ''}</div>
   ${g.cs
     .map(c => {
       const v = c.presencas[a.id],
         p = PRES.find(x => x[0] === v);
       return `<div class="rprow"><span>${fdate(c.data)} <small>${diaSemana(c.data)}</small></span><button type="button" class="tag ${p[2]}" onclick="mudarPres('${c.id}','${a.id}')">${p[1]} ✎</button></div>`;
     })
     .join('')}</div>`
      )
      .join('');
}
function mudarPres(cid, aid) {
  const c = db.chamadas.find(x => x.id === cid),
    a = aluno(aid);
  if (!c || !a) return;
  openSheet(
    'Alterar registro',
    `<div class="card" style="margin-top:0"><b>${esc(a.nome)}</b><div class="hint" style="margin:2px 0 0">${fdate(c.data)} (${diaSemana(c.data)}) · ${c.materiaId ? esc(matNome(c.materiaId)) : 'Sem matéria (chamada do dia)'}</div></div>
  <div class="btns">${PRES.map(([k, l, cor]) => `<button class="btn ${c.presencas[aid] === k ? '' : 'sec'} full" onclick="salvarPres('${cid}','${aid}','${k}')">${k === 'P' ? '✓' : k === 'F' ? '✗' : '📝'} ${l}${c.presencas[aid] === k ? ' (atual)' : ''}</button>`).join('')}
  <button class="btn ghost full" onclick="regPresAluno('${aid}')">Cancelar</button></div>`
  );
}
function salvarPres(cid, aid, v) {
  const c = db.chamadas.find(x => x.id === cid);
  if (!c) return;
  c.presencas[aid] = v;
  c.alterado = Date.now();
  save();
  render();
  regPresAluno(aid);
  toast('Registro atualizado: ' + PRES.find(x => x[0] === v)[1]);
}
function exportarRegPres(id) {
  try {
    const a = aluno(id),
      f = st.rpa,
      gs = regGrupos(a, f),
      doc = criarPDF(),
      M = doc.M,
      W = doc.W,
      larg = W - 2 * M;
    cabEscolaPdf(doc, 'REGISTRO DE PRESENÇA', fdate(f.de) + ' a ' + fdate(f.ate));
    const info = [
      ['Aluno(a)', a.nome],
      ['Matrícula', a.matricula || '—'],
      ['Ano escolar', anoNome(a.ano)],
      ['Turma / turno', (a.turma || '—') + (a.turno ? ' · ' + a.turno : '')],
      ['Matéria', f.mat === 'sem' ? 'Sem matéria (chamada do dia)' : f.mat ? matNome(f.mat) : 'Todas as matérias']
    ];
    const h = 16 + info.length * 13;
    doc.ret(M, doc.y - h, larg, h, '#f3f7f9');
    let yy = doc.y - 14;
    info.forEach(([k, v]) => {
      doc.texto(M + 10, yy, k, 8.8, { cor: '#61727c' });
      doc.texto(M + 105, yy, v, 9.5, { max: larg - 115 });
      yy -= 13;
    });
    doc.y -= h + 12;
    pdfTabela(
      doc,
      [
        { t: 'Matéria', w: larg - 4 * 70 },
        { t: 'Registros', w: 70, align: 'right' },
        { t: 'Presenças', w: 70, align: 'right' },
        { t: 'Faltas', w: 70, align: 'right' },
        { t: 'Frequência', w: 70, align: 'right' }
      ],
      gs.map(g => ({
        c: [
          g.nome,
          String(g.cs.length),
          String(g.P + g.J) + (g.J ? ` (${g.J} just.)` : ''),
          String(g.F),
          String(g.pct).replace('.', ',') + '%'
        ]
      })),
      { vazio: 'Nenhum registro no período.' }
    );
    const nm = { P: 'Presente', F: 'Falta', J: 'Falta justificada' };
    gs.forEach(g => {
      doc.y -= 8;
      doc.garantir(60);
      doc.ret(M, doc.y - 18, larg, 18, '#e3f3f8');
      doc.texto(M + 8, doc.y - 12.5, g.nome.toUpperCase(), 9.5, { bold: true, cor: '#08546a' });
      doc.y -= 22;
      pdfTabela(
        doc,
        [
          { t: 'Data', w: 80 },
          { t: 'Dia', w: 80 },
          { t: 'Situação', w: 120 },
          { t: 'Registrado por', w: larg - 280 }
        ],
        g.cs
          .slice()
          .sort((x, y) => x.data.localeCompare(y.data))
          .map(c => ({ c: [fdate(c.data), diaSemana(c.data), nm[c.presencas[a.id]], c.por || ''] }))
      );
    });
    doc.y -= 8;
    doc.texto(
      M,
      doc.y - 10,
      `Frequência mínima: ${freqMin()}% · faltas justificadas contam como presença no percentual.`,
      8.5,
      { cor: '#61727c' }
    );
    entregarArquivo(
      `registro-presenca-${semAcento(a.nome).replace(/[^a-z0-9]+/gi, '-')}.pdf`,
      'application/pdf',
      doc.finalizar('Registro de presença - ' + a.nome)
    );
  } catch (e) {
    console.error(e);
    toast('Erro ao gerar o PDF');
  }
}
/* PDF da lista de presença (preenchida ou em branco para assinatura) */
function cabEscolaPdf(doc, titulo, sub) {
  const e = emp(),
    M = doc.M,
    W = doc.W,
    larg = W - 2 * M;
  doc.ret(0, doc.H - 84, W, 84, '#0b6e8a');
  const dx = pdfLogoCab(doc, 84);
  doc.texto(M + dx, doc.H - 36, e.nome || 'Escola', 17, { bold: true, cor: '#ffffff', max: larg - 210 - dx });
  doc.texto(M + dx, doc.H - 53, [docTxt(e), e.telefone].filter(Boolean).join('  ·  '), 8.5, {
    cor: '#e3f3f8',
    max: larg - 210 - dx
  });
  doc.texto(W - M, doc.H - 38, titulo, 14, { bold: true, cor: '#ffffff', align: 'right' });
  if (sub) doc.texto(W - M, doc.H - 55, sub, 9.5, { cor: '#e3f3f8', align: 'right' });
  doc.y = doc.H - 104;
}
function gerarListaPresencaPdf() {
  const l = chAlunos(),
    [ano, turma, turno] = chamEd.k.split('|'),
    d = val('chData'),
    mid = val('chMat'),
    doc = criarPDF(),
    M = doc.M,
    W = doc.W,
    larg = W - 2 * M;
  cabEscolaPdf(doc, 'LISTA DE PRESENÇA', d ? fdate(d) + ' · ' + diaSemana(d) : '');
  const info = [
    ['Ano escolar', anoNome(ano)],
    ['Turma', turma || '—'],
    ['Turno', turno || '—'],
    ['Matéria / aula', mid ? matNome(mid) : 'Sem matéria (chamada do dia)'],
    ['Professor(a)', chamEd.id ? (db.chamadas.find(c => c.id === chamEd.id) || {}).por || '' : st.user.nome]
  ];
  const h = 16 + info.length * 13;
  doc.ret(M, doc.y - h, larg, h, '#f3f7f9');
  let yy = doc.y - 14;
  info.forEach(([k, v]) => {
    doc.texto(M + 10, yy, k, 8.8, { cor: '#61727c' });
    doc.texto(M + 105, yy, v, 9.5, { max: larg - 115 });
    yy -= 13;
  });
  doc.y -= h + 12;
  const nm = { P: 'Presente', F: 'Falta', J: 'Justificada' };
  pdfTabela(
    doc,
    [
      { t: 'Nº', w: 28, align: 'right' },
      { t: 'Aluno(a)', w: larg - 28 - 70 - 75 - 150 },
      { t: 'Matrícula', w: 70 },
      { t: 'Presença', w: 75 },
      { t: 'Assinatura', w: 150 }
    ],
    l.map((a, i) => ({ c: [String(i + 1), a.nome, a.matricula || '', nm[chamEd.pres[a.id]] || '', ' '] })),
    { vazio: 'Nenhum aluno.' }
  );
  const n = contaPres({ presencas: Object.fromEntries(l.map(a => [a.id, chamEd.pres[a.id]]).filter(x => x[1])) });
  doc.y -= 6;
  doc.texto(
    M,
    doc.y - 10,
    `Total: ${l.length} aluno${l.length === 1 ? '' : 's'}  ·  Presentes: ${n.P}  ·  Faltas: ${n.F}  ·  Justificadas: ${n.J}`,
    9.5,
    { bold: true, cor: '#0b6e8a' }
  );
  doc.y -= 20;
  if (val('chObs')) {
    doc.texto(M, doc.y - 10, 'Observações: ' + val('chObs'), 9, { max: larg });
    doc.y -= 20;
  }
  doc.garantir(70);
  doc.y -= 40;
  const cw = (larg - 40) / 2;
  [
    [M, 'Professor(a)'],
    [M + cw + 40, 'Coordenação']
  ].forEach(([x, t]) => {
    doc.linha(x, doc.y, x + cw, doc.y, '#16232b', 0.8);
    doc.texto(x + cw / 2, doc.y - 13, t, 9.5, { bold: true, align: 'center' });
  });
  return doc.finalizar('Lista de presença - ' + clNome(chamEd.k));
}
function exportarListaPresenca() {
  try {
    const [a, t, tn] = chamEd.k.split('|');
    entregarArquivo(
      `presenca-${semAcento(anoCurto(a) + '-' + t + '-' + tn).replace(/[^a-z0-9]+/gi, '-')}-${val('chData') || today()}.pdf`,
      'application/pdf',
      gerarListaPresencaPdf()
    );
  } catch (e) {
    console.error(e);
    toast('Erro ao gerar o PDF');
  }
}
/* relatório de frequência por turma */
function relFrequencia() {
  if (!recGuard('presenca')) return;
  const cls = classesLista();
  if (!cls.length) {
    toast('Cadastre os alunos primeiro');
    return;
  }
  const r = (st.rf = st.rf || {
    k: (st.fp && st.fp.cl) || cls[0].k,
    de: today().slice(0, 8) + '01',
    ate: today(),
    mat: (st.fp && st.fp.mat) || ''
  });
  if (!cls.some(c => c.k === r.k)) r.k = cls[0].k;
  openSheet(
    '📊 Frequência da turma',
    `<label>Turma</label><select class="in" onchange="st.rf.k=this.value;rfRender()">${cls.map(c => `<option value="${esc(c.k)}" ${r.k === c.k ? 'selected' : ''}>${esc(clNome(c.k))} (${c.n})</option>`).join('')}</select>
  <label>Matéria</label><select class="in" onchange="st.rf.mat=this.value;rfRender()">${matOpts(r.mat)}</select>
  <div class="row"><div><label>De</label><input class="in" type="date" value="${r.de}" onchange="st.rf.de=this.value;rfRender()"></div><div><label>Até</label><input class="in" type="date" value="${r.ate}" onchange="st.rf.ate=this.value;rfRender()"></div></div>
  <div id="rfBody"></div><div class="btns"><button class="btn sec full" onclick="exportarFrequencia()">📄 Relatório de frequência em PDF</button></div>`
  );
  rfRender();
}
function rfDados() {
  const r = st.rf,
    cs = (db.chamadas || []).filter(
      c => clKey(c.ano, c.turma, c.turno) === r.k && c.data >= r.de && c.data <= r.ate && matOk(c, r.mat)
    );
  const ks = [...new Set(cs.map(c => c.materiaId || 'sem'))].sort((x, y) =>
    (x === 'sem' ? '~' : matNome(x)).localeCompare(y === 'sem' ? '~' : matNome(y))
  );
  const mats = ks.map(k => {
    const l = cs.filter(c => (c.materiaId || 'sem') === k).sort((x, y) => x.data.localeCompare(y.data));
    return {
      k,
      nome: k === 'sem' ? 'Sem matéria (chamada do dia)' : matNome(k),
      aulas: l.length,
      chs: l,
      datas: l.map(c => c.data)
    };
  });
  return {
    cs,
    mats,
    al: alunosDaClasse(r.k).map(a =>
      Object.assign(
        { a, porMat: mats.map(m => Object.assign({ m }, freqAluno(a, r.de, r.ate, m.k))) },
        freqAluno(a, r.de, r.ate, r.mat)
      )
    )
  };
}
const ddmm = d => d.slice(8, 10) + '/' + d.slice(5, 7);
const pctTxt = p => (p === null || p === undefined ? '–' : String(p).replace('.', ',') + '%');
function rfRender() {
  const el = $('rfBody');
  if (!el) return;
  const { cs, al, mats } = rfDados(),
    baixo = al.filter(x => x.pct !== null && x.pct < freqMin());
  el.innerHTML =
    `<div class="kpis" style="margin-top:10px">${kpi('Aulas / chamadas', cs.length)}${kpi(`Abaixo de ${freqMin()}%`, baixo.length, baixo.length ? 'neg' : '')}</div>` +
    (mats.length
      ? `<div class="card" style="margin-top:0;padding:8px 12px"><b style="font-size:13px">Matérias no relatório</b>${mats.map(m => `<div class="kv" style="padding:4px 0;display:block"><div style="display:flex;justify-content:space-between"><span style="color:var(--tx)">${m.k === 'sem' ? '' : '📘 '}${esc(m.nome)}</span><span>${m.aulas} aula${m.aulas === 1 ? '' : 's'}</span></div><div class="rfdatas">📅 ${m.datas.map(ddmm).join(' · ')}</div></div>`).join('')}</div>`
      : '') +
    (cs.length
      ? al
          .sort((x, y) => (x.pct ?? 101) - (y.pct ?? 101) || x.a.nome.localeCompare(y.a.nome))
          .map(
            x => `<div class="item" onclick="verAluno('${x.a.id}')"><div class="b"><div class="t">${esc(x.a.nome)}</div><div class="s">${x.P} presença${x.P === 1 ? '' : 's'} · <span style="color:${x.F ? 'var(--bad)' : 'inherit'}">${x.F} falta${x.F === 1 ? '' : 's'}</span>${x.J ? ` · ${x.J} justificada${x.J === 1 ? '' : 's'}` : ''}</div>
   <div class="rfmats">${x.porMat
     .filter(p => p.n)
     .map(
       p =>
         `<span class="${p.pct < freqMin() ? 'b' : ''}">${esc(p.m.k === 'sem' ? 'Chamada do dia' : p.m.nome)}: <b>${pctTxt(p.pct)}</b>${p.F ? ` · ${p.F}F` : ''}</span>`
     )
     .join('')}</div>
   ${(() => {
     const fs = x.porMat.flatMap(p =>
       p.m.chs
         .filter(c => c.presencas[x.a.id] && c.presencas[x.a.id] !== 'P')
         .map(c => ({ c, m: p.m, v: c.presencas[x.a.id] }))
     );
     return fs.length
       ? `<div class="rfdatas">${fs
           .sort((a, b) => a.c.data.localeCompare(b.c.data))
           .map(
             f =>
               `<span class="${f.v === 'F' ? 'f' : 'j'}">${ddmm(f.c.data)} ${esc(f.m.k === 'sem' ? 'dia' : f.m.nome)} (${f.v === 'F' ? 'falta' : 'justif.'})</span>`
           )
           .join('')}</div>`
       : '';
   })()}</div><b style="color:var(--${x.pct === null ? 'mut' : x.pct < freqMin() ? 'bad' : 'ok'})">${x.pct === null ? '–' : String(x.pct).replace('.', ',') + '%'}</b></div>`
          )
          .join('')
      : '<div class="hint">Nenhuma chamada nesse período.</div>');
}
function exportarFrequencia() {
  try {
    const r = st.rf,
      { cs, al } = rfDados(),
      doc = criarPDF(),
      M = doc.M,
      W = doc.W,
      larg = W - 2 * M;
    cabEscolaPdf(doc, 'FREQUÊNCIA', fdate(r.de) + ' a ' + fdate(r.ate));
    doc.texto(
      M,
      doc.y - 10,
      clNome(r.k) +
        '  ·  ' +
        (r.mat === 'sem' ? 'Sem matéria (chamada do dia)' : r.mat ? matNome(r.mat) : 'Todas as matérias'),
      12,
      { bold: true, max: larg - 150 }
    );
    doc.texto(
      W - M,
      doc.y - 10,
      `${cs.length} aula${cs.length === 1 ? '' : 's'} registrada${cs.length === 1 ? '' : 's'}`,
      9.5,
      { align: 'right', cor: '#61727c' }
    );
    doc.y -= 24;
    const mats = rfDados().mats;
    if (mats.length) {
      doc.texto(
        M,
        doc.y - 8,
        'Matérias: ' + mats.map(m => `${m.nome} (${m.aulas} aula${m.aulas === 1 ? '' : 's'})`).join('  ·  '),
        9,
        { cor: '#61727c', max: larg }
      );
      doc.y -= 18;
    }
    const tab = (lista, f) =>
      pdfTabela(
        doc,
        [
          { t: 'Nº', w: 28, align: 'right' },
          { t: 'Aluno(a)', w: larg - 28 - 4 * 70 },
          { t: 'Presenças', w: 70, align: 'right' },
          { t: 'Faltas', w: 70, align: 'right' },
          { t: 'Justificadas', w: 70, align: 'right' },
          { t: 'Frequência', w: 70, align: 'right' }
        ],
        lista.map((x, i) => {
          const v = f(x);
          return { c: [String(i + 1), x.a.nome, String(v.P), String(v.F), String(v.J), pctTxt(v.pct)] };
        }),
        { vazio: 'Nenhum aluno.' }
      );
    const ord = al.sort((x, y) => x.a.nome.localeCompare(y.a.nome));
    const titulo = t => {
      doc.y -= 6;
      doc.garantir(70);
      doc.ret(M, doc.y - 18, larg, 18, '#e3f3f8');
      doc.texto(M + 8, doc.y - 12.5, t, 9.5, { bold: true, cor: '#08546a' });
      doc.y -= 22;
    };
    if (mats.length > 1) {
      titulo('FREQUÊNCIA GERAL – TODAS AS MATÉRIAS');
      tab(ord, x => x);
    }
    mats.forEach((m, mi) => {
      titulo(m.nome.toUpperCase() + `  (${m.aulas} aula${m.aulas === 1 ? '' : 's'})`);
      tab(ord, x => x.porMat[mi]);
      const POR = 12;
      for (let i = 0; i < m.chs.length; i += POR) {
        const parte = m.chs.slice(i, i + POR),
          cw = Math.min(36, (larg - 28 - 150) / parte.length);
        doc.y -= 4;
        doc.garantir(40);
        doc.texto(
          M,
          doc.y - 8,
          `Registro por data${m.chs.length > POR ? ` (${i + 1}–${Math.min(i + POR, m.chs.length)} de ${m.chs.length})` : ''}:  P = presente · F = falta · J = justificada`,
          8.5,
          { cor: '#61727c' }
        );
        doc.y -= 14;
        pdfTabela(
          doc,
          [
            { t: 'Nº', w: 28, align: 'right' },
            { t: 'Aluno(a)', w: larg - 28 - cw * parte.length },
            ...parte.map(c => ({ t: ddmm(c.data), w: cw, align: 'center' }))
          ],
          ord.map((x, j) => ({
            c: [String(j + 1), x.a.nome, ...parte.map(c => c.presencas[x.a.id] || '–')],
            cores: [
              '',
              '',
              ...parte.map(c => ({ F: '#c0392b', J: '#b7791f', P: '#1e8449' })[c.presencas[x.a.id]] || '#61727c')
            ]
          }))
        );
      }
    });
    if (!mats.length) tab(ord, x => x);
    doc.y -= 6;
    doc.texto(
      M,
      doc.y - 10,
      `Frequência mínima: ${freqMin()}% · faltas justificadas contam como presença no percentual.`,
      8.5,
      { cor: '#61727c' }
    );
    entregarArquivo(
      `frequencia-${semAcento(clNome(r.k)).replace(/[^a-z0-9]+/gi, '-')}.pdf`,
      'application/pdf',
      doc.finalizar('Frequência - ' + clNome(r.k))
    );
  } catch (e) {
    console.error(e);
    toast('Erro ao gerar o PDF');
  }
}
