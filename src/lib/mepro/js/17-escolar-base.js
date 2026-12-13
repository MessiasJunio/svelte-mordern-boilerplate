/* ================= EMPRESAS (multiempresa) ================= */
/* ================= GERENCIAMENTO ESCOLAR: BANCO DE QUESTÕES E PROVAS ================= */
const ANOS_ESC = [
  ['ef1', '1º ano – Ensino Fundamental'],
  ['ef2', '2º ano – Ensino Fundamental'],
  ['ef3', '3º ano – Ensino Fundamental'],
  ['ef4', '4º ano – Ensino Fundamental'],
  ['ef5', '5º ano – Ensino Fundamental'],
  ['ef6', '6º ano – Ensino Fundamental'],
  ['ef7', '7º ano – Ensino Fundamental'],
  ['ef8', '8º ano – Ensino Fundamental'],
  ['ef9', '9º ano – Ensino Fundamental'],
  ['em1', '1º ano – Ensino Médio'],
  ['em2', '2º ano – Ensino Médio'],
  ['em3', '3º ano – Ensino Médio']
];
const anoNome = k => (ANOS_ESC.find(a => a[0] === k) || [, k || '—'])[1];
const anoCurto = k => {
  const n = anoNome(k);
  return n.replace(' – Ensino Fundamental', ' EF').replace(' – Ensino Médio', ' EM');
};
const DIFS = [
  ['facil', 'Fácil', 'ok'],
  ['medio', 'Médio', 'warn'],
  ['dificil', 'Difícil', 'bad']
];
const difNome = k => (DIFS.find(d => d[0] === k) || [, '—'])[1];
const difTag = k => {
  const d = DIFS.find(x => x[0] === k);
  return d ? `<span class="tag ${d[2]}">${d[1]}</span>` : '';
};
const LETRAS = 'ABCDE';
const ehDiss = q => q && q.tipo === 'dissertativa';
const TIPOS_Q = [
  ['multipla', 'Múltipla escolha'],
  ['dissertativa', 'Dissertativa']
];
const tipoTag = q =>
  ehDiss(q)
    ? `<span class="tag" style="background:#f3e8ff;color:#7b2cbf">✍️ Dissertativa · ${q.linhas || 5} linhas</span>`
    : `<span class="tag">${(q.alternativas || []).length} alternativas</span>`;
const VIEWS_ESC = [
  ['inicio', 'Início', 'home'],
  ['alunos', 'Alunos', 'users'],
  ['presenca', 'Presença', 'cal'],
  ['questoes', 'Questões', 'doc'],
  ['provas', 'Provas', 'tool'],
  ['materias', 'Matérias', 'box']
];
const TITLES_ESC = {
  inicio: '',
  alunos: 'Alunos',
  presenca: 'Lista de presença',
  questoes: 'Banco de questões',
  provas: 'Provas geradas',
  materias: 'Matérias'
};
const materias = () => (db.config.materias || []).slice().sort((a, b) => a.nome.localeCompare(b.nome));
const matNome = id => (db.config.materias || []).find(m => m.id === id)?.nome || '(matéria removida)';
function aleat(n) {
  if (window.crypto && crypto.getRandomValues) {
    const a = new Uint32Array(1);
    crypto.getRandomValues(a);
    return a[0] % n;
  }
  return Math.floor(Math.random() * n);
}
function embaralhar(l) {
  l = l.slice();
  for (let i = l.length - 1; i > 0; i--) {
    const j = aleat(i + 1);
    [l[i], l[j]] = [l[j], l[i]];
  }
  return l;
}

function renderEscolar(M) {
  const VE = viewsOn(VIEWS_ESC);
  if (!VE.some(v => v[0] === st.view)) st.view = 'inicio';
  $('ttl').textContent = st.view === 'inicio' ? emp().nome || 'MEPRO APP' : TITLES_ESC[st.view];
  $('hemp').textContent =
    st.view === 'inicio'
      ? M
        ? root.empresas.length > 1
          ? 'Trocar empresa ▾'
          : 'Empresas ▾'
        : SETORES.escolar.nome
      : emp().nome + (M ? ' ▾' : '');
  $('nav').classList.toggle('n8', VE.length > 5);
  $('nav').style.display = VE.length > 1 ? '' : 'none';
  $('nav').innerHTML = VE.map(
    ([k, l, i]) => `<button class="${st.view === k ? 'on' : ''}" onclick="go('${k}')">${ic(i)}${l}</button>`
  ).join('');
  $('fab').style.display = st.view === 'inicio' ? 'none' : 'grid';
  if (nuvem.carregando) {
    $('main').innerHTML = carregando('Carregando dados da escola…');
    return;
  }
  $('main').innerHTML = {
    inicio: vEscInicio,
    alunos: vAlunos,
    presenca: vPresenca,
    questoes: vQuestoes,
    provas: vProvas,
    materias: vMaterias
  }[st.view]();
}
function fabEscolar() {
  ({
    alunos: () => formAluno(),
    presenca: () => formChamada(),
    questoes: () => formQuestao(),
    provas: () => formProva(),
    materias: () => formMateria()
  })[st.view]?.();
}

function vEscInicio() {
  const q = db.questoes || [],
    p = db.provas || [],
    ms = materias();
  const al = (db.alunos || []).filter(a => a.situacao !== 'inativo' && a.situacao !== 'transferido');
  const qb = [
    ['alunos', `<button onclick="formAluno()">${ic('users')}Novo aluno</button>`],
    ['questoes', `<button onclick="formQuestao()">${ic('plus')}Nova questão</button>`],
    ['provas', `<button onclick="formProva()">${ic('doc')}Gerar prova</button>`],
    ['materias', `<button onclick="formMateria()">${ic('box')}Nova matéria</button>`]
  ].filter(x => recOn(x[0]));
  let h = qb.length
    ? `<div class="quick" style="grid-template-columns:repeat(${qb.length},1fr)">${qb.map(x => x[1]).join('')}</div>`
    : '';
  h += `<div class="stats">${recOn('alunos') ? `<div class="stat" onclick="go('alunos')"><div class="n">${al.length}</div><div class="l">Alunos ativos · ${turmasLista().length} turma${turmasLista().length === 1 ? '' : 's'}</div></div>` : ''}
   ${
     recOn('presenca')
       ? `<div class="stat" onclick="formChamada()"><div class="n">✅</div><div class="l">Fazer chamada${(() => {
           const n = (db.chamadas || []).filter(c => c.data === today()).length;
           return n ? ` · ${n} hoje` : '';
         })()}</div></div>`
       : ''
   }
   ${recOn('alunos') ? `<div class="stat" onclick="lancarNotasTurma()"><div class="n">📝</div><div class="l">Lançar notas da turma</div></div>` : ''}
   ${recOn('questoes') ? `<div class="stat" onclick="go('questoes')"><div class="n">${q.length}</div><div class="l">Questões cadastradas</div></div>` : ''}
   ${recOn('provas') ? `<div class="stat" onclick="go('provas')"><div class="n">${p.length}</div><div class="l">Provas geradas</div></div>` : ''}</div>`;
  if (!recOn('questoes') && !recOn('provas') && !recOn('materias')) return h;
  if (!ms.length)
    h += `<div class="card"><b>Comece cadastrando as matérias</b><div class="hint" style="font-size:14px;margin-top:4px">Depois cadastre as questões com alternativas, grau de dificuldade e ano escolar. Com as questões prontas, o app gera provas sorteando as questões.</div><div class="btns"><button class="btn" onclick="formMateria()">Cadastrar matéria</button>${isMaster() ? '<button class="btn sec" onclick="exemploEscolar()">Dados de exemplo</button>' : ''}</div></div>`;
  else {
    h += `<h2>Questões por matéria</h2><div class="card" style="padding:6px 14px">${ms
      .map(m => {
        const l = q.filter(x => x.materiaId === m.id);
        return `<div class="kv" style="cursor:pointer" onclick="st.fq={materia:'${m.id}'};go('questoes')"><span style="color:var(--tx)"><b>${esc(m.nome)}</b></span><span>${l.length} ${l.length === 1 ? 'questão' : 'questões'}${
          l.length
            ? ` <small style="color:var(--mut)">(${DIFS.map(d => {
                const n = l.filter(x => x.dificuldade === d[0]).length;
                return (
                  n +
                  ' ' +
                  (n === 1
                    ? { facil: 'fácil', medio: 'média', dificil: 'difícil' }
                    : { facil: 'fáceis', medio: 'médias', dificil: 'difíceis' })[d[0]]
                );
              }).join(' · ')})</small>`
            : ''
        }</span></div>`;
      })
      .join('')}</div>`;
    const ult = p
      .slice()
      .sort((a, b) => (b.criado || 0) - (a.criado || 0))
      .slice(0, 3);
    if (ult.length && recOn('provas')) h += `<h2>Últimas provas</h2>` + ult.map(itemProva).join('');
  }
  return h;
}
