/* ================= TREINOS PERSONALIZADOS (academias) ================= */
const DIAS_TR = [
  ['seg', 'Segunda', 'Seg'],
  ['ter', 'Terça', 'Ter'],
  ['qua', 'Quarta', 'Qua'],
  ['qui', 'Quinta', 'Qui'],
  ['sex', 'Sexta', 'Sex'],
  ['sab', 'Sábado', 'Sáb'],
  ['dom', 'Domingo', 'Dom']
];
const OBJ_TR = [
  'Hipertrofia',
  'Emagrecimento',
  'Definição muscular',
  'Condicionamento físico',
  'Força',
  'Resistência',
  'Saúde e qualidade de vida',
  'Reabilitação / fortalecimento',
  'Preparação esportiva',
  'Outro'
];
const NIV_TR = ['Iniciante', 'Intermediário', 'Avançado'];
const EXERC = {
  Peito: [
    'Supino reto',
    'Supino inclinado',
    'Supino declinado',
    'Supino com halteres',
    'Crucifixo',
    'Crucifixo inclinado',
    'Crossover',
    'Peck deck',
    'Flexão de braço'
  ],
  Costas: [
    'Puxada frontal',
    'Puxada atrás',
    'Barra fixa',
    'Remada curvada',
    'Remada baixa',
    'Remada unilateral (serrote)',
    'Remada cavalinho',
    'Pulldown',
    'Levantamento terra',
    'Pullover'
  ],
  Ombros: [
    'Desenvolvimento com barra',
    'Desenvolvimento com halteres',
    'Elevação lateral',
    'Elevação frontal',
    'Crucifixo inverso',
    'Remada alta',
    'Encolhimento'
  ],
  Bíceps: ['Rosca direta', 'Rosca alternada', 'Rosca martelo', 'Rosca Scott', 'Rosca concentrada', 'Rosca na polia'],
  Tríceps: [
    'Tríceps pulley',
    'Tríceps corda',
    'Tríceps testa',
    'Tríceps francês',
    'Tríceps banco (mergulho)',
    'Tríceps coice'
  ],
  Pernas: [
    'Agachamento livre',
    'Agachamento no Smith',
    'Leg press 45°',
    'Hack',
    'Cadeira extensora',
    'Mesa flexora',
    'Cadeira flexora',
    'Afundo / avanço',
    'Agachamento búlgaro',
    'Stiff',
    'Passada'
  ],
  Glúteos: [
    'Elevação pélvica',
    'Glúteo na polia',
    'Glúteo 4 apoios',
    'Cadeira abdutora',
    'Cadeira adutora',
    'Agachamento sumô'
  ],
  Panturrilha: ['Panturrilha em pé', 'Panturrilha sentado', 'Panturrilha no leg press'],
  Abdômen: [
    'Abdominal supra',
    'Abdominal infra',
    'Abdominal oblíquo',
    'Prancha',
    'Prancha lateral',
    'Abdominal na máquina'
  ],
  Cardio: ['Esteira', 'Bicicleta ergométrica', 'Elíptico', 'Escada', 'Remo ergômetro', 'Pular corda'],
  Funcional: [
    'Burpee',
    'Kettlebell swing',
    'Agachamento com salto',
    'Mountain climber',
    'Polichinelo',
    'Battle rope',
    'Box jump'
  ]
};
const grupoExerc = n => {
  const k = semAcento(n);
  for (const [g, l] of Object.entries(EXERC)) if (l.some(x => semAcento(x) === k)) return g;
  return '';
};
const treinos = () => db.treinos || (db.treinos = []);
const treino = id => treinos().find(t => t.id === id);
const podeTreinos = () => pode('servicos');
const personais = () => (db.clientes || []).filter(c => ehFunc(c)).sort((a, b) => a.nome.localeCompare(b.nome));
const diasAtivos = t =>
  DIAS_TR.filter(([k]) => t.dias && t.dias[k] && t.dias[k].ativo && (t.dias[k].exercicios || []).length);
function trSit(t) {
  if (t.status === 'encerrado') return 'encerrado';
  if (t.validade && t.validade < today()) return 'vencido';
  if (t.validade && t.validade <= addDays(today(), 7)) return 'avencer';
  return 'ativo';
}
const TR_ST = {
  ativo: ['Ativo', 'ok'],
  avencer: ['Vence em breve', 'warn'],
  vencido: ['Vencido', 'bad'],
  encerrado: ['Encerrado', '']
};
function trGuard() {
  if (!ehAcademia()) {
    toast('Treinos estão disponíveis para empresas do ramo Academia');
    return false;
  }
  if (!recGuard('treinos')) return false;
  if (!podeTreinos()) {
    toast('Você não tem permissão para isso');
    return false;
  }
  return true;
}

function vTreinos() {
  const q = st.q.treinos || '',
    f = st.f.treinos || 'ativos',
    fp = st.f.trPers || '';
  const all = treinos(),
    cont = k =>
      all.filter(t => k === 'todos' || (k === 'ativos' ? ['ativo', 'avencer'].includes(trSit(t)) : trSit(t) === k))
        .length;
  let h = `${podeTreinos() ? `<div class="mnacoes" style="grid-template-columns:1fr"><button class="btn" onclick="formTreino()">${ic('plus')}Montar treino</button></div>` : ''}
  <input class="search" placeholder="Buscar aluno ou ficha" value="${esc(q)}" oninput="st.q.treinos=this.value;clearTimeout(window._trq);window._trq=setTimeout(()=>{const p=this.selectionStart;render();const s=document.querySelector('.search');s.focus();s.setSelectionRange(p,p)},250)">`;
  h += chips('treinos', [
    ['ativos', `Ativos (${cont('ativos')})`],
    ['vencido', `Vencidos (${cont('vencido')})`],
    ['encerrado', `Encerrados (${cont('encerrado')})`],
    ['todos', `Todos (${all.length})`]
  ]);
  const ps = personais();
  if (ps.length)
    h += `<select class="in" style="margin:0 0 10px" onchange="st.f.trPers=this.value;render()"><option value="">Todos os personal trainers</option>${ps.map(p => `<option value="${p.id}" ${fp === p.id ? 'selected' : ''}>${esc(p.nome)}</option>`).join('')}</select>`;
  const l = all
    .filter(
      t =>
        (f === 'todos' || (f === 'ativos' ? ['ativo', 'avencer'].includes(trSit(t)) : trSit(t) === f)) &&
        (!fp || t.personalId === fp) &&
        match(q, cli(t.clienteId)?.nome, t.nome, t.objetivo, t.personalNome)
    )
    .sort(
      (a, b) =>
        (cli(a.clienteId)?.nome || '').localeCompare(cli(b.clienteId)?.nome || '') ||
        (b.inicio || '').localeCompare(a.inicio || '')
    );
  if (!l.length)
    return (
      h +
      empty(
        'chart',
        all.length
          ? 'Nenhum treino encontrado.'
          : 'Nenhum treino montado ainda.<div class="hint" style="margin:6px 0 0">Monte fichas de treino personalizadas para cada aluno, com os exercícios de cada dia da semana.</div>',
        !all.length && podeTreinos()
          ? `<br><button class="btn" onclick="formTreino()">Montar o primeiro treino</button>`
          : ''
      )
    );
  return h + l.map(itemTreino).join('');
}
function itemTreino(t) {
  const c = cli(t.clienteId),
    s = trSit(t),
    [sl, sc] = TR_ST[s],
    da = diasAtivos(t);
  return `<div class="item ${s === 'encerrado' ? 'cancel' : ''}" onclick="verTreino('${t.id}')"><div class="av" style="border-radius:12px;background:#fff3e0;color:#b4541a">🏋️</div><div class="b"><div class="t">${esc(c ? c.nome : '(aluno removido)')}</div>
   <div class="s">${esc(t.nome || 'Treino')}${t.objetivo ? ' · ' + esc(t.objetivo) : ''}</div><div class="s">${da.map(d => d[2]).join(' · ') || 'sem dias'}${t.personalNome ? ' · 👤 ' + esc(t.personalNome) : ''}</div></div>
   <div class="r"><span class="tag ${sc}">${sl}</span>${t.validade ? `<span class="hint" style="margin:2px 0 0;font-size:11px">até ${fdate(t.validade)}</span>` : ''}</div></div>`;
}

/* ---- editor ---- */
let trEd = null;
function novoDia() {
  return { ativo: false, foco: '', exercicios: [] };
}
function formTreino(id, cid, base) {
  if (!trGuard()) return;
  const t = id ? treino(id) : null;
  const src = t || base;
  trEd = src
    ? JSON.parse(JSON.stringify(src))
    : {
        nome: '',
        objetivo: 'Hipertrofia',
        nivel: 'Iniciante',
        inicio: today(),
        semanas: 8,
        validade: addDays(today(), 56),
        dias: {},
        obs: ''
      };
  if (!id) {
    delete trEd.id;
    delete trEd.numero;
    if (base) {
      trEd.inicio = today();
      trEd.validade = addDays(today(), 7 * (+trEd.semanas || 8));
      trEd.status = 'ativo';
    }
  }
  DIAS_TR.forEach(([k]) => {
    trEd.dias[k] = trEd.dias[k] || novoDia();
  });
  trEd.diaSel = trEd.diaSel || (diasAtivos(trEd)[0] || DIAS_TR[0])[0];
  const c = cli(cid || trEd.clienteId),
    ps = personais();
  openSheet(
    id ? 'Editar treino' : 'Montar treino',
    `
  <label style="margin-top:0">Aluno *</label>${c && (id || cid) ? `<input type="hidden" id="trCli" value="${c.id}"><div class="card" style="margin:0;padding:10px 14px"><b>${esc(c.nome)}</b></div>` : cliPicker('trCli', '', c ? c.id : null)}
  <label>Nome da ficha *</label><input class="in" id="trNome" value="${esc(trEd.nome)}" placeholder="Ex: Treino A/B/C – Hipertrofia">
  <div class="row"><div><label>Objetivo</label><select class="in" id="trObj">${OBJ_TR.map(o => `<option ${o === trEd.objetivo ? 'selected' : ''}>${o}</option>`).join('')}</select></div>
   <div><label>Nível</label><select class="in" id="trNiv">${NIV_TR.map(o => `<option ${o === trEd.nivel ? 'selected' : ''}>${o}</option>`).join('')}</select></div></div>
  <label>Personal trainer responsável *</label><select class="in" id="trPers"><option value="">${ps.length ? 'Selecione o funcionário…' : 'Nenhum funcionário cadastrado'}</option>${ps.map(p => `<option value="${p.id}" ${p.id === trEd.personalId ? 'selected' : ''}>${esc(p.nome)}${p.cargo ? ' · ' + esc(p.cargo) : ''}</option>`).join('')}</select>
  ${ps.length ? '' : '<div class="hint" style="margin:4px 2px 0">Cadastre o personal em <b>Clientes › Novo › Funcionário</b>.</div>'}
  <div class="row"><div><label>Início</label><input class="in" type="date" id="trIni" value="${trEd.inicio || today()}" onchange="trValidade()"></div>
   <div><label>Duração</label><select class="in" id="trSem" onchange="trValidade()">${[4, 6, 8, 10, 12, 16].map(n => `<option value="${n}" ${+trEd.semanas === n ? 'selected' : ''}>${n} semanas</option>`).join('')}</select></div></div>
  <div class="hint" id="trValTxt" style="margin:4px 2px 0"></div>
  <details class="card" style="padding:10px 14px;margin-top:10px" ${trEd.peso || trEd.altura || trEd.restricoes ? 'open' : ''}><summary style="font-weight:600;cursor:pointer">Dados do aluno e restrições</summary>
   <div class="row"><div><label>Peso (kg)</label><input class="in" id="trPeso" inputmode="decimal" value="${esc(trEd.peso || '')}" placeholder="Ex: 78,5"></div><div><label>Altura (m)</label><input class="in" id="trAlt" inputmode="decimal" value="${esc(trEd.altura || '')}" placeholder="Ex: 1,75"></div></div>
   <label>Restrições / lesões / observações médicas</label><textarea class="in" id="trRestr" placeholder="Ex: dor no joelho direito, hipertensão controlada">${esc(trEd.restricoes || '')}</textarea></details>
  <h2 style="margin:14px 2px 6px;font-size:15px">Exercícios por dia da semana</h2>
  <div id="trDias"></div>
  <label>Orientações gerais</label><textarea class="in" id="trObs" placeholder="Ex: aquecer 10 min na esteira antes do treino; beber água">${esc(trEd.obs || '')}</textarea>
  <datalist id="trExList">${Object.values(EXERC)
    .flat()
    .map(e => `<option value="${esc(e)}">`)
    .join('')}</datalist>
  <div class="btns"><button class="btn full" onclick="saveTreino('${id || ''}')">${ic('check')}Salvar treino</button></div>`
  );
  trValidade();
  trDiasRender();
}
function trValidade() {
  const ini = val('trIni') || today(),
    sem = +val('trSem') || 8;
  trEd.validade = addDays(ini, sem * 7);
  const el = $('trValTxt');
  if (el)
    el.innerHTML = `Válido até <b>${fdate(trEd.validade)}</b>. Depois disso o treino aparece como vencido para ser renovado.`;
}
function trLer() {
  const d = trEd.dias[trEd.diaSel];
  if (!d || !$('trFoco')) return;
  d.foco = val('trFoco');
  document.querySelectorAll('#trExs .trex').forEach((row, i) => {
    const e = d.exercicios[i];
    if (!e) return;
    row.querySelectorAll('[data-f]').forEach(inp => {
      e[inp.dataset.f] = inp.value.trim();
    });
    e.grupo = grupoExerc(e.nome) || e.grupo || '';
  });
}
function trDiasRender() {
  const el = $('trDias');
  if (!el) return;
  const k = trEd.diaSel,
    d = trEd.dias[k];
  el.innerHTML = `<div class="trtabs">${DIAS_TR.map(([kk, , ab]) => {
    const dd = trEd.dias[kk],
      n = dd.ativo ? (dd.exercicios || []).length : 0;
    return `<button type="button" class="${kk === k ? 'on' : ''} ${dd.ativo ? 'at' : ''}" onclick="trLer();trEd.diaSel='${kk}';trDiasRender()">${ab}${n ? `<small>${n}</small>` : ''}</button>`;
  }).join('')}</div>
  <div class="card" style="margin-top:6px;padding:10px 12px">
   <label class="check" style="margin-top:0"><input type="checkbox" ${d.ativo ? 'checked' : ''} onchange="trLer();trEd.dias['${k}'].ativo=this.checked;trDiasRender()"> Treina na <b>${DIAS_TR.find(x => x[0] === k)[1].toLowerCase()}</b></label>
   ${
     d.ativo
       ? `<label>Foco do dia</label><input class="in" id="trFoco" value="${esc(d.foco)}" placeholder="Ex: Treino A – Peito, ombro e tríceps">
   <div id="trExs">${
     (d.exercicios || [])
       .map(
         (
           e,
           i
         ) => `<div class="trex"><div class="trexh"><b>${i + 1}.</b><input class="in" data-f="nome" list="trExList" value="${esc(e.nome)}" placeholder="Exercício (digite para buscar)"><button type="button" class="trbt" title="Subir" onclick="trMover(${i},-1)">↑</button><button type="button" class="trbt" title="Descer" onclick="trMover(${i},1)">↓</button><button type="button" class="trbt del" title="Remover" onclick="trRem(${i})">×</button></div>
     <div class="trexg"><div><small>Séries</small><input class="in" data-f="series" inputmode="numeric" value="${esc(e.series)}" placeholder="3"></div><div><small>Repetições</small><input class="in" data-f="reps" value="${esc(e.reps)}" placeholder="10-12"></div><div><small>Carga</small><input class="in" data-f="carga" value="${esc(e.carga)}" placeholder="20 kg"></div><div><small>Descanso</small><input class="in" data-f="descanso" value="${esc(e.descanso)}" placeholder="60s"></div></div>
     <input class="in" data-f="obs" value="${esc(e.obs)}" placeholder="Observação (ex: cadência lenta, bi-set com o próximo)" style="margin-top:6px"></div>`
       )
       .join('') || '<div class="hint" style="margin:8px 2px">Nenhum exercício neste dia.</div>'
   }</div>
   <div class="btns" style="margin-top:6px"><button type="button" class="btn sec full" onclick="trAdd()">${ic('plus')}Adicionar exercício</button></div>
   <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px"><select class="in" style="flex:1;min-width:140px" id="trGrupo"><option value="">＋ Vários de um grupo…</option>${Object.keys(
     EXERC
   )
     .map(g => `<option>${g}</option>`)
     .join('')}</select><button type="button" class="btn sec" onclick="trAddGrupo()">Inserir</button></div>
   ${
     DIAS_TR.some(([kk]) => kk !== k && trEd.dias[kk].ativo && trEd.dias[kk].exercicios.length)
       ? `<div style="display:flex;gap:8px;margin-top:6px"><select class="in" style="flex:1" id="trCopiar"><option value="">Copiar exercícios de outro dia…</option>${DIAS_TR.filter(
           ([kk]) => kk !== k && trEd.dias[kk].ativo && trEd.dias[kk].exercicios.length
         )
           .map(([kk, n]) => `<option value="${kk}">${n}</option>`)
           .join('')}</select><button type="button" class="btn sec" onclick="trCopiarDia()">Copiar</button></div>`
       : ''
   }`
       : '<div class="hint" style="margin:6px 2px 0">Dia de descanso. Marque acima para montar o treino deste dia.</div>'
   }
  </div>`;
}
function trAdd() {
  trLer();
  trEd.dias[trEd.diaSel].exercicios.push({ nome: '', series: '3', reps: '10-12', carga: '', descanso: '60s', obs: '' });
  trDiasRender();
  setTimeout(() => {
    const l = document.querySelectorAll('#trExs [data-f=nome]');
    l.length && l[l.length - 1].focus();
  }, 50);
}
function trAddGrupo() {
  const g = val('trGrupo');
  if (!g) return;
  trLer();
  const d = trEd.dias[trEd.diaSel];
  EXERC[g]
    .slice(0, 4)
    .forEach(n =>
      d.exercicios.push({ nome: n, grupo: g, series: '3', reps: '10-12', carga: '', descanso: '60s', obs: '' })
    );
  if (!d.foco) d.foco = g;
  trDiasRender();
  toast(`4 exercícios de ${g} adicionados – ajuste à vontade`);
}
function trRem(i) {
  trLer();
  trEd.dias[trEd.diaSel].exercicios.splice(i, 1);
  trDiasRender();
}
function trMover(i, dir) {
  trLer();
  const l = trEd.dias[trEd.diaSel].exercicios,
    j = i + dir;
  if (j < 0 || j >= l.length) return;
  [l[i], l[j]] = [l[j], l[i]];
  trDiasRender();
}
function trCopiarDia() {
  const k = val('trCopiar');
  if (!k) return;
  trLer();
  const d = trEd.dias[trEd.diaSel],
    o = trEd.dias[k];
  d.exercicios = d.exercicios.concat(JSON.parse(JSON.stringify(o.exercicios)));
  if (!d.foco) d.foco = o.foco;
  trDiasRender();
}
function saveTreino(id) {
  if (!formEmpOk()) return;
  trLer();
  const c = cli(val('trCli'));
  if (!c) {
    toast('Selecione o aluno');
    return;
  }
  if (ehFunc(c)) {
    toast('Selecione um aluno (não um funcionário)');
    return;
  }
  const nome = val('trNome');
  if (!nome) {
    toast('Dê um nome para a ficha de treino');
    $('trNome').focus();
    return;
  }
  const p = cli(val('trPers'));
  if (!p) {
    toast('Selecione o personal trainer responsável');
    $('trPers').focus();
    return;
  }
  DIAS_TR.forEach(([k]) => {
    const d = trEd.dias[k];
    d.exercicios = (d.exercicios || []).filter(e => e.nome);
  });
  const da = diasAtivos(trEd);
  if (!da.length) {
    toast('Adicione exercícios em pelo menos um dia da semana');
    return;
  }
  const d = {
    clienteId: c.id,
    nome,
    objetivo: val('trObj'),
    nivel: val('trNiv'),
    personalId: p.id,
    personalNome: p.nome,
    inicio: val('trIni') || today(),
    semanas: +val('trSem') || 8,
    validade: trEd.validade,
    peso: val('trPeso'),
    altura: val('trAlt'),
    restricoes: val('trRestr'),
    obs: val('trObs'),
    dias: {},
    frequencia: da.length
  };
  DIAS_TR.forEach(([k]) => {
    const x = trEd.dias[k];
    d.dias[k] = {
      ativo: !!x.ativo && x.exercicios.length > 0,
      foco: x.foco || '',
      exercicios: x.ativo ? x.exercicios : []
    };
  });
  if (id) {
    Object.assign(treino(id), d, { alterado: Date.now() });
  } else {
    db.config.seqTreino = Math.max(+db.config.seqTreino || 1, ...treinos().map(t => (+t.numero || 0) + 1));
    const t = Object.assign(
      { id: uid(), numero: db.config.seqTreino++, status: 'ativo', criado: Date.now(), por: st.user.nome },
      d
    );
    treinos().push(t);
    id = t.id;
  }
  trEd = null;
  save();
  render();
  verTreino(id);
  toast('Treino salvo');
}

/* ---- visualização, PDF e WhatsApp ---- */
function verTreino(id) {
  const t = treino(id);
  if (!t) return closeSheet();
  const c = cli(t.clienteId),
    s = trSit(t),
    [sl, sc] = TR_ST[s],
    da = diasAtivos(t);
  const imc = (() => {
    const p = nv(t.peso),
      a = nv(t.altura);
    return p && a ? (p / (a * a)).toFixed(1).replace('.', ',') : '';
  })();
  openSheet(
    `Treino nº ${t.numero}`,
    `<div class="card">
   <div class="kv"><span>Aluno</span><span><button class="mutlink" onclick="verCliente('${t.clienteId}')">${esc(c ? c.nome : '—')}</button></span></div>
   <div class="kv"><span>Ficha</span><span><b>${esc(t.nome)}</b></span></div>
   <div class="kv"><span>Objetivo</span><span>${esc(t.objetivo || '—')} · ${esc(t.nivel || '')}</span></div>
   <div class="kv"><span>Personal trainer</span><span>👤 ${esc(t.personalNome || '—')}</span></div>
   <div class="kv"><span>Frequência</span><span>${da.length}x por semana (${da.map(d => d[2]).join(', ')})</span></div>
   <div class="kv"><span>Período</span><span>${fdate(t.inicio)} a ${fdate(t.validade)}</span></div>
   <div class="kv"><span>Situação</span><span class="tag ${sc}">${sl}</span></div>
   ${t.peso || t.altura ? `<div class="kv"><span>Peso / altura</span><span>${t.peso ? esc(t.peso) + ' kg' : '—'} · ${t.altura ? esc(t.altura) + ' m' : '—'}${imc ? ' · IMC ' + imc : ''}</span></div>` : ''}
   ${t.restricoes ? `<div class="kv"><span>Restrições</span><span style="color:var(--bad)">${esc(t.restricoes)}</span></div>` : ''}</div>
  ${da
    .map(([k, n]) => {
      const d = t.dias[k];
      return `<div class="trdia"><div class="trdiah"><b>${n}</b>${d.foco ? ` · ${esc(d.foco)}` : ''}<span>${d.exercicios.length} exerc.</span></div>
    ${d.exercicios.map((e, i) => `<div class="trlin"><span class="trn">${i + 1}</span><div class="b"><b>${esc(e.nome)}</b>${e.grupo ? ` <span class="tag" style="font-size:10px">${esc(e.grupo)}</span>` : ''}<div class="hint" style="margin:0">${[e.series && e.series + ' séries', e.reps && e.reps + ' reps', e.carga, e.descanso && 'desc. ' + e.descanso].filter(Boolean).join(' · ')}${e.obs ? ' — ' + esc(e.obs) : ''}</div></div></div>`).join('')}</div>`;
    })
    .join('')}
  ${t.obs ? `<div class="card"><b>Orientações gerais</b><div style="font-size:14px;margin-top:4px;white-space:pre-wrap">${esc(t.obs)}</div></div>` : ''}
  <div class="btns"><button class="btn sec full" onclick="pdfTreino('${id}')">📄 Ficha em PDF</button>
   ${c && c.telefone ? `<a class="btn sec full" target="_blank" rel="noopener" href="${waLink(c.telefone, trTexto(t))}">${ic('wa')}Enviar pelo WhatsApp</a>` : ''}
   ${
     podeTreinos()
       ? `<button class="btn sec" onclick="formTreino('${id}')">${ic('edit')}Editar</button><button class="btn sec" onclick="closeSheet();formTreino(null,null,treino('${id}'))">${ic('copy')}Duplicar / renovar</button>
   ${t.status === 'encerrado' ? `<button class="btn sec full" onclick="trStatus('${id}','ativo')">Reativar treino</button>` : `<button class="btn ghost" onclick="trStatus('${id}','encerrado')">Encerrar</button>`}
   ${pode('excluir') ? `<button class="btn ghost" onclick="delTreino('${id}')">${ic('trash')}Excluir</button>` : ''}`
       : ''
   }</div>`
  );
}
function trStatus(id, s) {
  const t = treino(id);
  t.status = s;
  t.alterado = Date.now();
  save();
  render();
  verTreino(id);
  toast(s === 'encerrado' ? 'Treino encerrado' : 'Treino reativado');
}
function delTreino(id) {
  askConfirm(
    'Excluir esta ficha de treino?',
    () => {
      db.treinos = treinos().filter(t => t.id !== id);
      save();
      closeSheet();
      render();
    },
    'Excluir'
  );
}
function trTexto(t) {
  const c = cli(t.clienteId);
  let s = `*${emp().nome || 'Academia'} – Ficha de treino*\nAluno: ${c ? c.nome : ''}\nFicha: ${t.nome} (${t.objetivo || ''})\nPersonal: ${t.personalNome || ''}\nVálido até ${fdate(t.validade)}\n`;
  diasAtivos(t).forEach(([k, n]) => {
    const d = t.dias[k];
    s +=
      `\n*${n}${d.foco ? ' – ' + d.foco : ''}*\n` +
      d.exercicios
        .map(
          (e, i) =>
            `${i + 1}. ${e.nome} – ${[e.series && e.series + 'x' + (e.reps || ''), e.carga, e.descanso && 'desc. ' + e.descanso].filter(Boolean).join(' · ')}${e.obs ? ' (' + e.obs + ')' : ''}`
        )
        .join('\n') +
      '\n';
  });
  if (t.obs) s += `\n📌 ${t.obs}\n`;
  return s + '\nBons treinos! 💪';
}
function pdfTreino(id) {
  const t = treino(id);
  if (!t) return;
  const c = cli(t.clienteId) || { nome: '—' };
  try {
    const doc = criarPDF(),
      M = doc.M,
      larg = doc.W - 2 * M;
    pdfCabMens(doc, 'FICHA DE TREINO', 'Nº ' + t.numero);
    const da = diasAtivos(t),
      lin = [
        ['Aluno(a)', c.nome],
        ['Ficha', t.nome],
        ['Objetivo / nível', [t.objetivo, t.nivel].filter(Boolean).join(' · ')],
        ['Personal trainer', t.personalNome || '—'],
        ['Período', `${fdate(t.inicio)} a ${fdate(t.validade)} (${t.semanas || '—'} semanas)`],
        ['Frequência', `${da.length}x por semana: ${da.map(d => d[1]).join(', ')}`]
      ];
    if (t.peso || t.altura)
      lin.push(['Peso / altura', `${t.peso ? t.peso + ' kg' : '—'} · ${t.altura ? t.altura + ' m' : '—'}`]);
    if (t.restricoes) lin.push(['Restrições', t.restricoes]);
    const h = 18 + lin.length * 13;
    doc.ret(M, doc.y - h, larg, h, '#f3f5ff');
    doc.texto(M + 10, doc.y - 13, 'DADOS DO TREINO', 9, { bold: true, cor: '#2c45d6' });
    let yy = doc.y - 27;
    lin.forEach(([k, x]) => {
      doc.texto(M + 10, yy, k, 8.8, { cor: '#61727c' });
      doc.texto(M + 110, yy, x || '—', 9.2, { max: larg - 120, cor: k === 'Restrições' ? '#c0392b' : '#16232b' });
      yy -= 13;
    });
    doc.y -= h + 8;
    da.forEach(([k, n]) => {
      const d = t.dias[k];
      pdfSecao(doc, n + (d.foco ? ' – ' + d.foco : ''));
      pdfTabela(
        doc,
        [
          { t: '#', w: 20, align: 'right' },
          { t: 'Exercício', w: larg - 20 - 46 - 62 - 70 - 58 - 120 },
          { t: 'Séries', w: 46, align: 'center' },
          { t: 'Repetições', w: 62, align: 'center' },
          { t: 'Carga', w: 70, align: 'center' },
          { t: 'Descanso', w: 58, align: 'center' },
          { t: 'Observação', w: 120 }
        ],
        d.exercicios.map((e, i) => ({
          c: [String(i + 1), e.nome, e.series || '', e.reps || '', e.carga || '', e.descanso || '', e.obs || '']
        }))
      );
    });
    if (t.obs) {
      pdfSecao(doc, 'Orientações gerais');
      pdfQuebrar(t.obs, 9.5, larg).forEach(l => {
        doc.garantir(14);
        doc.texto(M, doc.y - 8, l, 9.5);
        doc.y -= 13;
      });
    }
    doc.garantir(90);
    doc.y -= 55;
    const cw = (larg - 40) / 2;
    [
      [M, 'Personal trainer', t.personalNome || ''],
      [M + cw + 40, 'Aluno(a)', c.nome]
    ].forEach(([x, tt, n]) => {
      doc.linha(x, doc.y, x + cw, doc.y, '#16232b', 0.8);
      doc.texto(x + cw / 2, doc.y - 13, tt, 9.5, { bold: true, align: 'center' });
      if (n) doc.texto(x + cw / 2, doc.y - 26, n, 8.8, { align: 'center', cor: '#61727c' });
    });
    const lim = x =>
      semAcento(x)
        .replace(/[^a-z0-9]+/gi, '-')
        .replace(/^-|-$/g, '');
    entregarArquivo(`Treino-${t.numero}-${lim(c.nome)}.pdf`, 'application/pdf', doc.finalizar('Treino ' + t.numero));
  } catch (e) {
    console.error(e);
    toast('Erro ao gerar o PDF');
  }
}
