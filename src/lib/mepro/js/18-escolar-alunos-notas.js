/* ================= ALUNOS E NOTAS (gerenciamento escolar) ================= */
const TURNOS = ['Manhã', 'Tarde', 'Noite', 'Integral'];
const SIT_ALUNO = [
  ['ativo', 'Ativo', 'ok'],
  ['transferido', 'Transferido', 'warn'],
  ['inativo', 'Inativo', '']
];
const BIMS = ['1º bim', '2º bim', '3º bim', '4º bim'];
const aluno = id => (db.alunos || []).find(a => a.id === id);
const anoLetivo = () => st.anoLet || String(new Date().getFullYear());
const mediaAprov = () => Number(db.config.mediaAprov) || 6;
const fmtNota = v =>
  v === '' || v === null || v === undefined || isNaN(v)
    ? ''
    : Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 2 });
const turmaChave = a => (a.ano || '') + '|' + (a.turma || '');
const turmaNome = a => anoCurto(a.ano) + (a.turma ? ' – Turma ' + a.turma : '') + (a.turno ? ' · ' + a.turno : '');
function turmasLista() {
  const m = {};
  (db.alunos || [])
    .filter(a => a.situacao !== 'inativo' && a.situacao !== 'transferido')
    .forEach(a => {
      const k = turmaChave(a);
      (m[k] = m[k] || { ano: a.ano, turma: a.turma || '', n: 0 }).n++;
    });
  const ord = k => ANOS_ESC.findIndex(x => x[0] === k);
  return Object.values(m).sort((x, y) => ord(x.ano) - ord(y.ano) || x.turma.localeCompare(y.turma));
}
function notasDe(a, mid, ano) {
  return (((a.notas || {})[ano || anoLetivo()] || {})[mid] || []).slice(0, 4);
}
function mediaNotas(ns) {
  const v = ns.filter(x => x !== null && x !== undefined && x !== '' && !isNaN(x)).map(Number);
  return v.length ? Math.round((v.reduce((s, x) => s + x, 0) / v.length) * 100) / 100 : null;
}
function sitMateria(ns) {
  const m = mediaNotas(ns),
    n = ns.filter(x => x !== null && x !== undefined && x !== '' && !isNaN(x)).length;
  if (m === null) return ['Sem notas', '', m];
  if (n < 4) return [m >= mediaAprov() ? 'Em curso' : 'Abaixo da média', m >= mediaAprov() ? '' : 'warn', m];
  return m >= mediaAprov() ? ['Aprovado', 'ok', m] : ['Recuperação', 'bad', m];
}
function resumoAluno(a, ano) {
  const ms = materias(),
    meds = ms.map(m => mediaNotas(notasDe(a, m.id, ano))).filter(x => x !== null);
  const geral = meds.length ? Math.round((meds.reduce((s, x) => s + x, 0) / meds.length) * 100) / 100 : null,
    abaixo = ms.filter(m => {
      const x = mediaNotas(notasDe(a, m.id, ano));
      return x !== null && x < mediaAprov();
    }).length;
  return { geral, abaixo, lancadas: meds.length };
}
function anoLetSel(cb) {
  const y = new Date().getFullYear(),
    anos = new Set([String(y), String(y - 1), String(y + 1), anoLetivo()]);
  (db.alunos || []).forEach(a => Object.keys(a.notas || {}).forEach(k => anos.add(k)));
  return `<select class="in" style="width:auto;padding:6px 10px" onchange="st.anoLet=this.value;${cb}">${[...anos]
    .sort()
    .reverse()
    .map(k => `<option ${k === anoLetivo() ? 'selected' : ''}>${k}</option>`)
    .join('')}</select>`;
}
function vAlunos() {
  const f = (st.fa = st.fa || {}),
    q = st.q.alunos || '',
    ts = turmasLista();
  let l = (db.alunos || []).filter(a => match(q, a.nome, a.matricula, a.responsavel, a.turma));
  if (f.turma) l = l.filter(a => turmaChave(a) === f.turma);
  if (f.sit !== 'todos') l = l.filter(a => (f.sit ? a.situacao === f.sit : (a.situacao || 'ativo') === 'ativo'));
  let h = `<input class="search" placeholder="Buscar aluno por nome, matrícula ou responsável" value="${esc(q)}" oninput="st.q.alunos=this.value;clearTimeout(window._sq);window._sq=setTimeout(()=>{const p=this.selectionStart;render();const s=document.querySelector('.search');s.focus();s.setSelectionRange(p,p)},250)">
  <div style="display:flex;gap:8px;margin-bottom:10px"><select class="in" style="flex:1" onchange="st.fa.turma=this.value;render()"><option value="">Todas as turmas</option>${ts.map(t => `<option value="${t.ano}|${esc(t.turma)}" ${f.turma === t.ano + '|' + t.turma ? 'selected' : ''}>${esc(anoCurto(t.ano) + (t.turma ? ' – ' + t.turma : ''))} (${t.n})</option>`).join('')}</select>
  <select class="in" style="width:auto" onchange="st.fa.sit=this.value;render()"><option value="">Ativos</option><option value="transferido" ${f.sit === 'transferido' ? 'selected' : ''}>Transferidos</option><option value="inativo" ${f.sit === 'inativo' ? 'selected' : ''}>Inativos</option><option value="todos" ${f.sit === 'todos' ? 'selected' : ''}>Todos</option></select></div>
  <div style="display:flex;gap:8px;align-items:center;margin-bottom:10px"><button class="btn sec" style="flex:1" onclick="lancarNotasTurma()">📝 Lançar notas da turma</button><span class="hint" style="margin:0">Ano letivo</span>${anoLetSel('render()')}</div>`;
  if (!(db.alunos || []).length)
    return (
      h +
      empty(
        'users',
        'Nenhum aluno cadastrado.',
        `<br><button class="btn" onclick="formAluno()">Cadastrar aluno</button>`
      )
    );
  if (!l.length) return h + empty('users', 'Nenhum aluno encontrado com esses filtros.');
  const grupos = {};
  l.forEach(a => {
    (grupos[turmaChave(a)] = grupos[turmaChave(a)] || []).push(a);
  });
  const ord = k => ANOS_ESC.findIndex(x => x[0] === k.split('|')[0]);
  return (
    h +
    Object.keys(grupos)
      .sort((x, y) => ord(x) - ord(y) || x.localeCompare(y))
      .map(k => {
        const g = grupos[k].sort((x, y) => x.nome.localeCompare(y.nome));
        return (
          `<div class="dgroup">${esc(anoNome(g[0].ano))}${g[0].turma ? ' · Turma ' + esc(g[0].turma) : ''} · ${g.length} aluno${g.length === 1 ? '' : 's'}</div>` +
          g.map(itemAluno).join('')
        );
      })
      .join('')
  );
}
function itemAluno(a) {
  const r = resumoAluno(a),
    sa = SIT_ALUNO.find(x => x[0] === (a.situacao || 'ativo'));
  return `<div class="item" onclick="verAluno('${a.id}')"><div class="av">${esc(initials(a.nome))}</div><div class="b"><div class="t">${esc(a.nome)}${sa[0] !== 'ativo' ? ` <span class="tag ${sa[2]}">${sa[1]}</span>` : ''}</div><div class="s">${[a.matricula ? 'Matr. ' + esc(a.matricula) : '', a.turno ? esc(a.turno) : '', a.responsavel ? 'Resp.: ' + esc(a.responsavel) : ''].filter(Boolean).join(' · ') || '&nbsp;'}</div></div>
   <div class="r" style="text-align:right">${r.geral !== null ? `<b style="font-size:16px;color:var(--${r.geral >= mediaAprov() ? 'ok' : 'bad'})">${fmtNota(r.geral)}</b><div class="s" style="font-size:11.5px">média geral</div>` : '<span class="hint" style="margin:0">sem notas</span>'}${r.abaixo ? `<div><span class="tag warn">${r.abaixo} abaixo</span></div>` : ''}</div></div>`;
}
function formAluno(id) {
  if (!recGuard('alunos')) return;
  const a = id
    ? aluno(id)
    : {
        situacao: 'ativo',
        ano: ((st.fa && st.fa.turma) || '').split('|')[0] || '',
        turma: ((st.fa && st.fa.turma) || '').split('|')[1] || ''
      };
  const turmas = [...new Set((db.alunos || []).map(x => x.turma).filter(Boolean))].sort();
  openSheet(
    id ? 'Editar aluno' : 'Novo aluno',
    `
  <label>Nome completo do aluno *</label><input class="in" id="alNome" value="${esc(a.nome)}" placeholder="Nome do aluno">
  <div class="row"><div><label>Matrícula</label><input class="in" id="alMat" value="${esc(a.matricula)}" placeholder="Ex: 2026001"></div><div><label>Data de nascimento</label><input class="in" type="date" id="alNasc" value="${a.nascimento || ''}"></div></div>
  <div class="row"><div><label>Sexo</label><select class="in" id="alSexo"><option value="">—</option>${['Feminino', 'Masculino'].map(x => `<option ${a.sexo === x ? 'selected' : ''}>${x}</option>`).join('')}</select></div><div><label>CPF do aluno</label><input class="in" id="alCpf" inputmode="numeric" data-mask="cpf" value="${esc(a.cpf ? fmtCpf(a.cpf) : '')}" placeholder="000.000.000-00"></div></div>
  <div class="card zona" style="background:#f3f7f9;border-color:#dbe5ea"><b>🎓 Onde estuda</b>
   <label>Ano escolar *</label><select class="in" id="alAno"><option value="">Selecione…</option>${ANOS_ESC.map(([k, n]) => `<option value="${k}" ${a.ano === k ? 'selected' : ''}>${n}</option>`).join('')}</select>
   <div class="row"><div><label>Turma *</label><input class="in" id="alTurma" list="alTurmas" value="${esc(a.turma)}" placeholder="Ex: A, B, 601"><datalist id="alTurmas">${turmas.map(t => `<option value="${esc(t)}">`).join('')}</datalist></div>
   <div><label>Turno</label><select class="in" id="alTurno"><option value="">—</option>${TURNOS.map(t => `<option ${a.turno === t ? 'selected' : ''}>${t}</option>`).join('')}</select></div></div></div>
  <label>Responsável</label><input class="in" id="alResp" value="${esc(a.responsavel)}" placeholder="Nome do pai, mãe ou responsável">
  <div class="row"><div><label>Telefone / WhatsApp</label><input class="in" id="alTel" type="tel" inputmode="tel" data-mask="tel" value="${esc(fmtTel(a.telefone))}" placeholder="(92) 99999-9999"></div><div><label>E-mail</label><input class="in" id="alEmail" type="email" value="${esc(a.email)}"></div></div>
  <label>Endereço</label><input class="in" id="alEnd" value="${esc(a.endereco)}" placeholder="Rua, número, bairro">
  <label>Situação</label><select class="in" id="alSit">${SIT_ALUNO.map(([k, l]) => `<option value="${k}" ${(a.situacao || 'ativo') === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
  <label>Observações</label><textarea class="in" id="alObs" placeholder="Alergias, necessidades especiais, observações…">${esc(a.obs)}</textarea>
  <div class="btns"><button class="btn full" onclick="saveAluno('${id || ''}')">${ic('check')}Salvar aluno</button>${id ? `<button class="btn ghost full" onclick="delAluno('${id}')">${ic('trash')}Excluir aluno</button>` : ''}</div>`
  );
  setTimeout(() => {
    document
      .querySelectorAll('#sheet [data-mask]')
      .forEach(el => el.addEventListener('input', () => aplicarMascara(el)));
  }, 50);
}
function saveAluno(id) {
  const d = {
    nome: val('alNome'),
    matricula: val('alMat'),
    nascimento: val('alNasc'),
    sexo: val('alSexo'),
    cpf: val('alCpf').replace(/\D/g, ''),
    ano: val('alAno'),
    turma: val('alTurma').toUpperCase(),
    turno: val('alTurno'),
    responsavel: val('alResp'),
    telefone: val('alTel').replace(/\D/g, ''),
    email: val('alEmail'),
    endereco: val('alEnd'),
    situacao: val('alSit'),
    obs: val('alObs')
  };
  if (!d.nome) {
    toast('Informe o nome do aluno');
    return;
  }
  if (!d.ano) {
    toast('Selecione o ano escolar');
    return;
  }
  if (!d.turma) {
    toast('Informe a turma');
    return;
  }
  if (d.cpf && d.cpf.length !== 11) {
    toast('CPF incompleto');
    return;
  }
  if (d.matricula && (db.alunos || []).some(x => x.id !== id && x.matricula === d.matricula)) {
    toast('Já existe um aluno com esta matrícula');
    return;
  }
  db.alunos = db.alunos || [];
  if (id) Object.assign(aluno(id), d);
  else {
    const n = { id: uid(), criado: Date.now(), notas: {} };
    Object.assign(n, d);
    db.alunos.push(n);
    id = n.id;
  }
  save();
  render();
  verAluno(id);
  toast('Aluno salvo');
}
function delAluno(id) {
  const a = aluno(id);
  askConfirm(
    `Excluir ${a.nome}? As notas lançadas também serão apagadas. Para manter o histórico, mude a situação para "Transferido" ou "Inativo".`,
    () => {
      db.alunos = db.alunos.filter(x => x.id !== id);
      save();
      closeSheet();
      render();
    },
    'Excluir'
  );
}
function boletimHtml(a, ano) {
  const ms = materias();
  if (!ms.length) return '<div class="hint">Cadastre as matérias para lançar as notas.</div>';
  return `<div class="bolet"><table><thead><tr><th>Matéria</th>${BIMS.map(b => `<th>${b.replace(' bim', '')}</th>`).join('')}<th>Média</th></tr></thead><tbody>${ms
    .map(m => {
      const ns = notasDe(a, m.id, ano),
        [sl, sc, md] = sitMateria(ns);
      return `<tr><td><b>${esc(m.nome)}</b>${sc ? `<br><span class="tag ${sc}" style="font-size:10.5px">${sl}</span>` : ''}</td>${[
        0, 1, 2, 3
      ]
        .map(i => {
          const v = ns[i];
          return `<td class="${v !== null && v !== undefined && v !== '' && v < mediaAprov() ? 'baixa' : ''}">${fmtNota(v) || '–'}</td>`;
        })
        .join(
          ''
        )}<td class="md ${md !== null && md < mediaAprov() ? 'baixa' : ''}">${md !== null ? fmtNota(md) : '–'}</td></tr>`;
    })
    .join('')}</tbody></table></div>`;
}
function verAluno(id) {
  const a = aluno(id);
  if (!a) return closeSheet();
  const r = resumoAluno(a),
    sa = SIT_ALUNO.find(x => x[0] === (a.situacao || 'ativo'));
  const idade = a.nascimento
    ? Math.floor((Date.now() - new Date(a.nascimento + 'T12:00').getTime()) / 31557600000)
    : null;
  openSheet(
    a.nome,
    `
  <div class="card" style="margin-top:0"><div style="display:flex;gap:12px;align-items:center"><div class="av" style="width:52px;height:52px;font-size:18px">${esc(initials(a.nome))}</div><div style="flex:1"><b style="font-size:16px">${esc(a.nome)}</b><div class="hint" style="margin:2px 0 0">${esc(turmaNome(a))}</div></div><span class="tag ${sa[2]}">${sa[1]}</span></div>
   <div style="margin-top:10px">
   ${a.matricula ? `<div class="kv"><span>Matrícula</span><span>${esc(a.matricula)}</span></div>` : ''}
   ${a.nascimento ? `<div class="kv"><span>Nascimento</span><span>${fdate(a.nascimento)} (${idade} anos)</span></div>` : ''}
   ${a.cpf ? `<div class="kv"><span>CPF</span><span>${fmtCpf(a.cpf)}</span></div>` : ''}
   <div class="kv"><span>Ano escolar</span><span>${esc(anoNome(a.ano))}</span></div>
   <div class="kv"><span>Turma</span><span>${esc(a.turma || '—')}${a.turno ? ' · ' + esc(a.turno) : ''}</span></div>
   ${a.responsavel ? `<div class="kv"><span>Responsável</span><span>${esc(a.responsavel)}</span></div>` : ''}
   ${a.telefone ? `<div class="kv"><span>Telefone</span><span><a href="${waLink(a.telefone, '')}" target="_blank" class="mutlink">${fmtTel(a.telefone)} 💬</a></span></div>` : ''}
   ${a.email ? `<div class="kv"><span>E-mail</span><span>${esc(a.email)}</span></div>` : ''}
   ${a.endereco ? `<div class="kv"><span>Endereço</span><span>${esc(a.endereco)}</span></div>` : ''}
   ${a.obs ? `<div class="kv"><span>Observações</span><span style="white-space:pre-line">${esc(a.obs)}</span></div>` : ''}</div></div>
  <div style="display:flex;justify-content:space-between;align-items:center;margin:14px 2px 6px"><b>Boletim · notas por bimestre</b><span style="display:flex;gap:6px;align-items:center"><span class="hint" style="margin:0">Ano</span>${anoLetSel(`verAluno('${id}')`)}</span></div>
  ${boletimHtml(a)}
  <div class="kpis" style="margin-top:8px">${kpi('Média geral', r.geral !== null ? fmtNota(r.geral) : '–', r.geral === null ? '' : r.geral >= mediaAprov() ? 'pos' : 'neg')}${kpi('Matérias abaixo da média', r.abaixo, r.abaixo ? 'neg' : '')}</div>
  <div class="hint" style="margin:2px 2px 8px">Média para aprovação: ${fmtNota(mediaAprov())} · <button class="mutlink" onclick="abrirMediaAprov('${id}')">alterar</button></div>
  ${(() => {
    const y = anoLetivo(),
      fq = freqAluno(a, y + '-01-01', y + '-12-31');
    return fq.n
      ? `<div class="card"><b>Frequência ${y}</b><div class="kpis" style="margin-top:8px">${kpi('Frequência', String(fq.pct).replace('.', ',') + '%', fq.pct < freqMin() ? 'neg' : 'pos')}${kpi('Faltas', fq.F, fq.F ? 'neg' : '')}</div><div class="hint" style="margin:0">${fq.n} aula${fq.n === 1 ? '' : 's'} · ${fq.P} presença${fq.P === 1 ? '' : 's'}${fq.J ? ' · ' + fq.J + ' justificada' + (fq.J === 1 ? '' : 's') : ''}${fq.pct < freqMin() ? ` · <b style="color:var(--bad)">abaixo de ${freqMin()}%</b>` : ''}</div>
   ${(() => {
     const ls = [['sem', 'Sem matéria (chamada do dia)'], ...materias().map(m => [m.id, m.nome])]
       .map(([k, n]) => [n, freqAluno(a, y + '-01-01', y + '-12-31', k)])
       .filter(x => x[1].n);
     return ls.length > 1 || (ls[0] && ls[0][0] !== 'Sem matéria (chamada do dia)')
       ? `<div style="margin-top:8px">${ls.map(([n, x]) => `<div class="kv"><span>${esc(n)}</span><span>${x.F} falta${x.F === 1 ? '' : 's'} · <b style="color:var(--${x.pct < freqMin() ? 'bad' : 'ok'})">${String(x.pct).replace('.', ',')}%</b></span></div>`).join('')}</div>`
       : '';
   })()}</div>`
      : '';
  })()}
  <div class="btns"><button class="btn full" onclick="formNotas('${id}')">📝 Lançar / editar notas</button>
  <button class="btn sec full" onclick="regPresAluno('${id}')">📋 Registro de presença por matéria</button>
  <button class="btn sec full" onclick="exportarBoletim('${id}')">📄 Boletim em PDF</button>
  <button class="btn sec" onclick="formAluno('${id}')">${ic('edit')}Editar dados</button></div>`
  );
}
function notaIn(v) {
  v = String(v).trim();
  if (v === '') return '';
  const n = Number(v.replace(',', '.'));
  return isNaN(n) ? NaN : n;
}
function formNotas(id) {
  const a = aluno(id),
    ms = materias();
  if (!a) return;
  if (!ms.length) {
    toast('Cadastre as matérias primeiro');
    formMateria();
    return;
  }
  openSheet(
    '📝 Notas · ' + a.nome.split(' ')[0],
    `
  <div class="hint" style="margin:-2px 2px 8px">${esc(turmaNome(a))} · ano letivo <b>${anoLetivo()}</b> · notas de 0 a 10 (ex: 7,5). Deixe em branco o que ainda não foi lançado.</div>
  <div class="bolet edit"><table><thead><tr><th>Matéria</th>${BIMS.map(b => `<th>${b.replace(' bim', '')}</th>`).join('')}<th>Média</th></tr></thead><tbody>
  ${ms
    .map(m => {
      const ns = notasDe(a, m.id);
      return `<tr data-m="${m.id}"><td><b>${esc(m.nome)}</b></td>${[0, 1, 2, 3].map(i => `<td><input class="nin" inputmode="decimal" value="${fmtNota(ns[i])}" oninput="notasMedia(this)"></td>`).join('')}<td class="md">${fmtNota(mediaNotas(ns)) || '–'}</td></tr>`;
    })
    .join('')}</tbody></table></div>
  <div class="btns"><button class="btn full" onclick="salvarNotas('${id}')">${ic('check')}Salvar notas</button><button class="btn sec full" onclick="verAluno('${id}')">Voltar</button></div>`
  );
}
function notasMedia(el) {
  const tr = el.closest('tr'),
    vs = [...tr.querySelectorAll('.nin')].map(i => notaIn(i.value));
  el.classList.toggle('erro', (v => v !== '' && (isNaN(v) || v < 0 || v > 10))(notaIn(el.value)));
  const m = mediaNotas(vs.filter(v => v !== '' && !isNaN(v) && v >= 0 && v <= 10));
  const td = tr.querySelector('.md');
  td.textContent = m !== null ? fmtNota(m) : '–';
  td.classList.toggle('baixa', m !== null && m < mediaAprov());
}
function salvarNotas(id) {
  const a = aluno(id),
    ano = anoLetivo(),
    novo = {};
  let erro = '';
  document.querySelectorAll('#sheet tr[data-m]').forEach(tr => {
    const vs = [...tr.querySelectorAll('.nin')].map(i => notaIn(i.value));
    vs.forEach(v => {
      if (v !== '' && (isNaN(v) || v < 0 || v > 10)) erro = matNome(tr.dataset.m);
    });
    if (vs.some(v => v !== '')) novo[tr.dataset.m] = vs.map(v => (v === '' ? null : Math.round(v * 100) / 100));
  });
  if (erro) {
    toast(`Nota inválida em ${erro} – use valores de 0 a 10`);
    return;
  }
  a.notas = a.notas || {};
  a.notas[ano] = novo;
  save();
  render();
  verAluno(id);
  toast('Notas salvas');
}
function abrirMediaAprov(id) {
  openSheet(
    'Média para aprovação',
    `<label>Média mínima (0 a 10)</label><input class="in" id="mdAp" inputmode="decimal" value="${fmtNota(mediaAprov())}">
  <div class="hint">Usada para destacar notas baixas e indicar Aprovado / Recuperação no boletim.</div>
  <div class="btns"><button class="btn full" onclick="const v=notaIn(val('mdAp'));if(v===''||isNaN(v)||v<0||v>10){toast('Informe um valor de 0 a 10');return}db.config.mediaAprov=v;save();${id ? `verAluno('${id}')` : 'closeSheet();render()'};toast('Média atualizada')">${ic('check')}Salvar</button></div>`
  );
}
/* lançamento por turma: uma matéria + um bimestre para todos os alunos */
function lancarNotasTurma() {
  if (!recGuard('alunos')) return;
  const ts = turmasLista(),
    ms = materias();
  if (!ts.length) {
    toast('Cadastre os alunos primeiro');
    return;
  }
  if (!ms.length) {
    toast('Cadastre as matérias primeiro');
    return;
  }
  const lt = (st.lnt = st.lnt || {
    turma: (st.fa && st.fa.turma) || ts[0].ano + '|' + ts[0].turma,
    mat: ms[0].id,
    bim: 0
  });
  if (!ts.some(t => t.ano + '|' + t.turma === lt.turma)) lt.turma = ts[0].ano + '|' + ts[0].turma;
  if (!ms.some(m => m.id === lt.mat)) lt.mat = ms[0].id;
  openSheet(
    '📝 Lançar notas da turma',
    `
  <label>Turma</label><select class="in" id="lnTurma" onchange="st.lnt.turma=this.value;lnRender()">${ts.map(t => `<option value="${t.ano}|${esc(t.turma)}" ${lt.turma === t.ano + '|' + t.turma ? 'selected' : ''}>${esc(anoNome(t.ano) + (t.turma ? ' – Turma ' + t.turma : ''))} (${t.n})</option>`).join('')}</select>
  <div class="row"><div><label>Matéria</label><select class="in" id="lnMat" onchange="st.lnt.mat=this.value;lnRender()">${ms.map(m => `<option value="${m.id}" ${lt.mat === m.id ? 'selected' : ''}>${esc(m.nome)}</option>`).join('')}</select></div>
  <div><label>Bimestre</label><select class="in" id="lnBim" onchange="st.lnt.bim=+this.value;lnRender()">${BIMS.map((b, i) => `<option value="${i}" ${lt.bim === i ? 'selected' : ''}>${b.replace('bim', 'bimestre')}</option>`).join('')}</select></div></div>
  <div class="hint" style="margin:6px 2px">Ano letivo <b>${anoLetivo()}</b> · notas de 0 a 10</div>
  <div id="lnLista"></div>
  <div class="btns"><button class="btn full" onclick="salvarNotasTurma()">${ic('check')}Salvar notas da turma</button></div>`
  );
  lnRender();
}
function lnAlunos() {
  const lt = st.lnt;
  return (db.alunos || [])
    .filter(a => turmaChave(a) === lt.turma && a.situacao !== 'inativo' && a.situacao !== 'transferido')
    .sort((x, y) => x.nome.localeCompare(y.nome));
}
function lnRender() {
  const lt = st.lnt,
    el = $('lnLista');
  if (!el) return;
  el.innerHTML =
    lnAlunos()
      .map((a, i) => {
        const v = notasDe(a, lt.mat)[lt.bim];
        return `<div class="lnrow"><span class="lnn">${i + 1}</span><span class="lnnome">${esc(a.nome)}</span><input class="nin" data-a="${a.id}" inputmode="decimal" value="${fmtNota(v)}" placeholder="–" oninput="this.classList.toggle('erro',(v=>v!==''&&(isNaN(v)||v<0||v>10))(notaIn(this.value)));this.classList.toggle('baixa',(v=>v!==''&&v<mediaAprov())(notaIn(this.value)))" onkeydown="if(event.key==='Enter'){event.preventDefault();const l=[...document.querySelectorAll('#lnLista .nin')];const n=l[l.indexOf(this)+1];n?n.focus():this.blur()}"></div>`;
      })
      .join('') || '<div class="hint">Nenhum aluno ativo nesta turma.</div>';
  el.querySelectorAll('.nin').forEach(i => i.dispatchEvent(new Event('input')));
}
function salvarNotasTurma() {
  const lt = st.lnt,
    ano = anoLetivo();
  let n = 0,
    erro = '';
  document.querySelectorAll('#lnLista .nin').forEach(i => {
    const v = notaIn(i.value);
    if (v !== '' && (isNaN(v) || v < 0 || v > 10)) erro = aluno(i.dataset.a).nome;
  });
  if (erro) {
    toast(`Nota inválida para ${erro} – use valores de 0 a 10`);
    return;
  }
  document.querySelectorAll('#lnLista .nin').forEach(i => {
    const a = aluno(i.dataset.a),
      v = notaIn(i.value);
    a.notas = a.notas || {};
    a.notas[ano] = a.notas[ano] || {};
    const arr = (a.notas[ano][lt.mat] || [null, null, null, null]).slice();
    while (arr.length < 4) arr.push(null);
    const novo = v === '' ? null : Math.round(v * 100) / 100;
    if (arr[lt.bim] !== novo) {
      arr[lt.bim] = novo;
      n++;
    }
    if (arr.every(x => x === null || x === undefined)) delete a.notas[ano][lt.mat];
    else a.notas[ano][lt.mat] = arr;
  });
  save();
  render();
  closeSheet();
  toast(
    `Notas salvas · ${matNome(lt.mat)} · ${BIMS[lt.bim].replace('bim', 'bimestre')} (${n} alterada${n === 1 ? '' : 's'})`
  );
}
/* boletim em PDF com logo */
function gerarBoletimPdf(a) {
  const doc = criarPDF(),
    e = emp(),
    M = doc.M,
    W = doc.W,
    larg = W - 2 * M,
    ano = anoLetivo(),
    AZ = '#0b6e8a';
  doc.ret(0, doc.H - 84, W, 84, AZ);
  const dx = pdfLogoCab(doc, 84);
  doc.texto(M + dx, doc.H - 36, e.nome || 'Escola', 17, { bold: true, cor: '#ffffff', max: larg - 200 - dx });
  doc.texto(M + dx, doc.H - 53, [docTxt(e), e.telefone].filter(Boolean).join('  ·  '), 8.5, {
    cor: '#e3f3f8',
    max: larg - 200 - dx
  });
  doc.texto(W - M, doc.H - 38, 'BOLETIM ESCOLAR', 14, { bold: true, cor: '#ffffff', align: 'right' });
  doc.texto(W - M, doc.H - 55, 'Ano letivo ' + ano, 10, { cor: '#e3f3f8', align: 'right' });
  doc.y = doc.H - 104;
  const lin = [
    ['Aluno(a)', a.nome],
    ['Matrícula', a.matricula || '—'],
    ['Ano escolar', anoNome(a.ano)],
    ['Turma', (a.turma || '—') + (a.turno ? ' · ' + a.turno : '')],
    ['Responsável', a.responsavel || '—']
  ];
  const h = 16 + lin.length * 13;
  doc.ret(M, doc.y - h, larg, h, '#f3f7f9');
  let yy = doc.y - 14;
  lin.forEach(([k, v]) => {
    doc.texto(M + 10, yy, k, 8.8, { cor: '#61727c' });
    doc.texto(M + 95, yy, v, 9.5, { max: larg - 105 });
    yy -= 13;
  });
  doc.y -= h + 14;
  const ms = materias();
  pdfTabela(
    doc,
    [
      { t: 'Matéria', w: larg - 345 },
      { t: '1º bim', w: 47, align: 'right' },
      { t: '2º bim', w: 47, align: 'right' },
      { t: '3º bim', w: 47, align: 'right' },
      { t: '4º bim', w: 47, align: 'right' },
      { t: 'Média', w: 50, align: 'right' },
      { t: 'Situação', w: 107, align: 'right' }
    ],
    ms.map(m => {
      const ns = notasDe(a, m.id, ano),
        [sl, , md] = sitMateria(ns);
      return { c: [m.nome, ...[0, 1, 2, 3].map(i => fmtNota(ns[i]) || '–'), md !== null ? fmtNota(md) : '–', sl] };
    }),
    { vazio: 'Nenhuma matéria cadastrada.' }
  );
  const r = resumoAluno(a, ano);
  doc.y -= 6;
  doc.texto(W - M - 5, doc.y - 10, `Média geral: ${r.geral !== null ? fmtNota(r.geral) : '–'}`, 11, {
    bold: true,
    align: 'right',
    cor: AZ
  });
  doc.y -= 18;
  doc.texto(M, doc.y - 8, `Média para aprovação: ${fmtNota(mediaAprov())}`, 8.5, { cor: '#61727c' });
  doc.y -= 70;
  const cw = (larg - 40) / 2;
  [
    [M, 'Direção / Coordenação'],
    [M + cw + 40, 'Responsável pelo aluno']
  ].forEach(([x, t]) => {
    doc.linha(x, doc.y, x + cw, doc.y, '#16232b', 0.8);
    doc.texto(x + cw / 2, doc.y - 13, t, 9.5, { bold: true, align: 'center' });
  });
  doc.y -= 30;
  return doc.finalizar('Boletim - ' + a.nome);
}
function exportarBoletim(id) {
  const a = aluno(id);
  try {
    entregarArquivo(
      `boletim-${semAcento(a.nome).replace(/[^a-z0-9]+/gi, '-')}-${anoLetivo()}.pdf`,
      'application/pdf',
      gerarBoletimPdf(a)
    );
  } catch (e) {
    console.error(e);
    toast('Erro ao gerar o PDF');
  }
}
