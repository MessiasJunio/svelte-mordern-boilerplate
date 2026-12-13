/* ---- matérias ---- */
function vMaterias() {
  const ms = materias(),
    q = db.questoes || [];
  if (!ms.length)
    return empty(
      'users',
      'Nenhuma matéria cadastrada.',
      `<br><button class="btn" onclick="formMateria()">Cadastrar matéria</button>`
    );
  return (
    `<div class="hint" style="margin:0 2px 10px">As matérias organizam o banco de questões e a montagem das provas.</div>` +
    ms
      .map(m => {
        const n = q.filter(x => x.materiaId === m.id).length;
        return `<div class="item" onclick="formMateria('${m.id}')"><div class="av" style="border-radius:12px">${esc(initials(m.nome))}</div><div class="b"><div class="t">${esc(m.nome)}</div><div class="s">${n} ${n === 1 ? 'questão' : 'questões'}</div></div><div class="r"><span class="tag">✎ Editar</span></div></div>`;
      })
      .join('')
  );
}
function formMateria(id) {
  if (!recGuard('materias')) return;
  const m = id ? (db.config.materias || []).find(x => x.id === id) : {};
  openSheet(
    id ? 'Editar matéria' : 'Nova matéria',
    `<label>Nome da matéria *</label><input class="in" id="mNome" value="${esc(m.nome)}" placeholder="Ex: Matemática, Português, História…">
  <div class="btns"><button class="btn full" onclick="saveMateria('${id || ''}')">${ic('check')}Salvar matéria</button>
  ${id ? `<button class="btn ghost full" onclick="delMateria('${id}')">${ic('trash')}Excluir matéria</button>` : ''}</div>`
  );
  setTimeout(() => $('mNome') && $('mNome').focus(), 150);
}
function saveMateria(id) {
  const nome = val('mNome');
  if (!nome) {
    toast('Informe o nome da matéria');
    return;
  }
  const l = (db.config.materias = db.config.materias || []);
  if (l.some(m => m.id !== id && semAcento(m.nome) === semAcento(nome))) {
    toast('Já existe uma matéria com esse nome');
    return;
  }
  if (id) l.find(m => m.id === id).nome = nome;
  else l.push({ id: uid(), nome });
  save();
  closeSheet();
  render();
  toast('Matéria salva');
}
function delMateria(id) {
  const n = (db.questoes || []).filter(q => q.materiaId === id).length;
  if (n) {
    toast(`Esta matéria tem ${n} questão(ões). Exclua ou mude as questões antes.`);
    return;
  }
  askConfirm(
    'Excluir esta matéria?',
    () => {
      db.config.materias = (db.config.materias || []).filter(m => m.id !== id);
      save();
      closeSheet();
      render();
    },
    'Excluir'
  );
}

/* ---- questões ---- */
function vQuestoes() {
  const f = (st.fq = st.fq || {});
  const qtxt = st.q.questoes || '';
  const ms = materias();
  if (!ms.length)
    return empty(
      'doc',
      'Cadastre as matérias antes das questões.',
      `<br><button class="btn" onclick="formMateria()">Cadastrar matéria</button>`
    );
  const l = (db.questoes || [])
    .filter(
      q =>
        (!f.materia || q.materiaId === f.materia) &&
        (!f.ano || q.ano === f.ano) &&
        (!f.dif || q.dificuldade === f.dif) &&
        (!f.tipo || (f.tipo === 'dissertativa') === ehDiss(q)) &&
        match(qtxt, q.enunciado, matNome(q.materiaId), ...(q.alternativas || []))
    )
    .sort((a, b) => matNome(a.materiaId).localeCompare(matNome(b.materiaId)) || (b.criado || 0) - (a.criado || 0));
  let h =
    searchBox('questoes', 'Buscar no enunciado ou nas alternativas') +
    `<div class="row" style="margin-bottom:8px">
   <div><select class="in" onchange="st.fq.materia=this.value;render()"><option value="">Todas as matérias</option>${ms.map(m => `<option value="${m.id}" ${f.materia === m.id ? 'selected' : ''}>${esc(m.nome)}</option>`).join('')}</select></div>
   <div><select class="in" onchange="st.fq.ano=this.value;render()"><option value="">Todos os anos</option>${ANOS_ESC.map(([k, n]) => `<option value="${k}" ${f.ano === k ? 'selected' : ''}>${n}</option>`).join('')}</select></div></div>
   <div class="chips">${[['', 'Todas'], ...DIFS].map(([k, n]) => `<button class="chip ${(f.dif || '') === k ? 'on' : ''}" onclick="st.fq.dif='${k}';render()">${n}</button>`).join('')}</div>
   <div class="chips">${[['', 'Todos os tipos'], ...TIPOS_Q].map(([k, n]) => `<button class="chip ${(f.tipo || '') === k ? 'on' : ''}" onclick="st.fq.tipo='${k}';render()">${n}</button>`).join('')}</div>
   <div class="hint" style="margin:0 2px 8px">${l.length} ${l.length === 1 ? 'questão' : 'questões'}</div>`;
  if (!l.length)
    return (
      h +
      empty(
        'doc',
        'Nenhuma questão encontrada.',
        `<br><button class="btn" onclick="formQuestao()">Cadastrar questão</button>`
      )
    );
  return (
    h +
    l
      .map(
        q =>
          `<div class="item" onclick="verQuestao('${q.id}')"><div class="b"><div class="t qenun">${esc(q.enunciado)}</div><div class="s" style="margin-top:4px"><span class="tag pri">${esc(matNome(q.materiaId))}</span> <span class="tag">${anoCurto(q.ano)}</span> ${difTag(q.dificuldade)} ${tipoTag(q)}${q.img ? ' <span class="tag">🖼️ imagem</span>' : ''}</div></div>${q.img ? `<img src="${q.img}" class="qthumb">` : ''}</div>`
      )
      .join('')
  );
}
let qAlts = [];
function formQuestao(id, pre = {}) {
  if (!recGuard('questoes')) return;
  const ms = materias();
  if (!ms.length) {
    toast('Cadastre uma matéria primeiro');
    formMateria();
    return;
  }
  const q = id
    ? (db.questoes || []).find(x => x.id === id)
    : Object.assign(
        {
          materiaId: (st.fq && st.fq.materia) || ms[0].id,
          ano: (st.fq && st.fq.ano) || '',
          dificuldade: 'medio',
          alternativas: ['', '', '', '', ''],
          correta: -1
        },
        pre
      );
  qAlts = (q.alternativas || []).slice();
  while (qAlts.length < 2) qAlts.push('');
  openSheet(
    id ? 'Editar questão' : 'Nova questão',
    `
  <div class="row"><div><label>Matéria *</label><select class="in" id="qMat">${ms.map(m => `<option value="${m.id}" ${m.id === q.materiaId ? 'selected' : ''}>${esc(m.nome)}</option>`).join('')}</select></div>
  <div><label>Dificuldade *</label><select class="in" id="qDif">${DIFS.map(([k, n]) => `<option value="${k}" ${k === q.dificuldade ? 'selected' : ''}>${n}</option>`).join('')}</select></div></div>
  <label>Ano escolar *</label><select class="in" id="qAno"><option value="">Selecione…</option>${ANOS_ESC.map(([k, n]) => `<option value="${k}" ${k === q.ano ? 'selected' : ''}>${n}</option>`).join('')}</select>
  <label>Tipo de questão *</label>
  <div class="setsel" id="qTipoSel"><button type="button" class="setopt ${ehDiss(q) ? '' : 'on'}" data-k="multipla" onclick="qTipo('multipla')"><span class="si">🔘</span><span><b>Múltipla escolha</b><small>Alternativas com uma correta</small></span></button>
  <button type="button" class="setopt ${ehDiss(q) ? 'on' : ''}" data-k="dissertativa" onclick="qTipo('dissertativa')"><span class="si">✍️</span><span><b>Dissertativa (texto)</b><small>O aluno escreve a resposta em linhas</small></span></button></div>
  <input type="hidden" id="qTipo" value="${ehDiss(q) ? 'dissertativa' : 'multipla'}">
  <label>Enunciado *</label><textarea class="in" id="qEnun" rows="4" placeholder="Digite a pergunta…">${esc(q.enunciado)}</textarea>
  <label>Ilustração / imagem <span style="font-weight:400;color:var(--mut)">(opcional – sai compacta na prova)</span></label>
  <div class="qimgbox"><div id="qImgPrev"></div>
   <input type="file" id="qImgIn" accept="image/*" style="display:none" onchange="qImgSel(this)">
   <div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn sec" style="padding:8px 12px" onclick="$('qImgIn').click()" id="qImgBtn">🖼️ Adicionar imagem</button><button type="button" class="btn ghost" style="padding:8px 12px;display:none" id="qImgDel" onclick="qImg=null;qImgUi()">✕ Remover</button></div></div>
  <div id="qBoxMult">
  <label>Alternativas * <span style="font-weight:400;color:var(--mut)">(marque a correta)</span></label>
  <div id="qAlts"></div>
  <button type="button" class="mutlink" id="qAddAlt" onclick="qAltAdd()">+ Adicionar alternativa</button></div>
  <div id="qBoxDiss">
  <label>Quantidade de linhas para a resposta *</label>
  <div style="display:flex;gap:8px;align-items:center"><button type="button" class="btn sec" style="width:44px;padding:8px 0" onclick="qLinhas(-1)">−</button><input class="in" id="qLinhas" type="number" min="1" max="40" value="${q.linhas || 5}" style="text-align:center;width:80px" oninput="qLinhasPrev()"><button type="button" class="btn sec" style="width:44px;padding:8px 0" onclick="qLinhas(1)">+</button><span class="hint" style="margin:0">linhas na prova (1 a 40)</span></div>
  <div class="qlinhasprev" id="qLinhasPrev"></div>
  <label>Resposta esperada <span style="font-weight:400;color:var(--mut)">(opcional – aparece só no gabarito do professor)</span></label>
  <textarea class="in" id="qResp" rows="3" placeholder="Pontos que a resposta deve conter…">${esc(q.resposta || '')}</textarea></div>
  <div class="btns"><button class="btn full" onclick="saveQuestao('${id || ''}')">${ic('check')}Salvar questão</button>
  ${!id ? `<button class="btn sec full" onclick="saveQuestao('',true)">Salvar e cadastrar outra</button>` : ''}</div>`
  );
  qAltRender(q.correta ?? -1);
  qTipo(ehDiss(q) ? 'dissertativa' : 'multipla');
  qImg = q.img ? { src: q.img, w: q.imgW, h: q.imgH } : null;
  qImgUi();
}
let qImg = null;
function qImgUi() {
  const el = $('qImgPrev');
  if (!el) return;
  el.innerHTML = qImg
    ? `<img src="${qImg.src}" class="qimg"><div class="hint" style="margin:2px 0 6px">${qImg.w}×${qImg.h} px · ${Math.round((qImg.src.length * 0.75) / 1024)} KB</div>`
    : '';
  $('qImgDel').style.display = qImg ? '' : 'none';
  $('qImgBtn').textContent = qImg ? '🔄 Trocar imagem' : '🖼️ Adicionar imagem';
}
function qImgSel(inp) {
  const f = inp.files && inp.files[0];
  inp.value = '';
  if (!f) return;
  if (!/^image\//.test(f.type)) {
    toast('Escolha uma imagem');
    return;
  }
  const url = URL.createObjectURL(f),
    img = new Image();
  img.onload = () => {
    const MX = 700,
      k = Math.min(1, MX / Math.max(img.width, img.height)),
      w = Math.max(1, Math.round(img.width * k)),
      h = Math.max(1, Math.round(img.height * k));
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    g.fillStyle = '#fff';
    g.fillRect(0, 0, w, h);
    g.drawImage(img, 0, 0, w, h);
    URL.revokeObjectURL(url);
    let qual = 0.8,
      src = c.toDataURL('image/jpeg', qual);
    while (src.length > 220000 && qual > 0.4) {
      qual -= 0.1;
      src = c.toDataURL('image/jpeg', qual);
    }
    qImg = { src, w, h };
    qImgUi();
    toast('Imagem adicionada');
  };
  img.onerror = () => {
    URL.revokeObjectURL(url);
    toast('Não foi possível abrir esta imagem');
  };
  img.src = url;
}
const imgDaQ = q => {
  const o = q && q.qid ? (db.questoes || []).find(x => x.id === q.qid) : q;
  return o && o.img ? { src: o.img, w: o.imgW, h: o.imgH } : null;
};
/* tamanho compacto da imagem no PDF: no máx. 115 pt de altura e 40% da largura útil */
function pdfImgTam(im, larg) {
  const mw = Math.min(larg * 0.4, 220),
    mh = 115,
    k = Math.min(mw / im.w, mh / im.h, 1.2);
  return { w: im.w * k, h: im.h * k };
}
function qTipo(t) {
  $('qTipo').value = t;
  document.querySelectorAll('#qTipoSel .setopt').forEach(b => b.classList.toggle('on', b.dataset.k === t));
  $('qBoxMult').style.display = t === 'dissertativa' ? 'none' : '';
  $('qBoxDiss').style.display = t === 'dissertativa' ? '' : 'none';
  qLinhasPrev();
}
function qLinhas(d) {
  const el = $('qLinhas');
  el.value = Math.min(40, Math.max(1, (parseInt(el.value) || 5) + d));
  qLinhasPrev();
}
function qLinhasPrev() {
  const el = $('qLinhasPrev');
  if (!el) return;
  const n = Math.min(40, Math.max(1, parseInt(val('qLinhas')) || 0));
  el.innerHTML = n
    ? Array.from({ length: Math.min(n, 12) }, () => '<i></i>').join('') +
      (n > 12 ? `<small>… mais ${n - 12} linhas</small>` : '')
    : '';
}
function qAltCorreta() {
  const r = document.querySelector('input[name=qCor]:checked');
  return r ? +r.value : -1;
}
function qAltSync() {
  document.querySelectorAll('.qalt input[type=text]').forEach((x, i) => (qAlts[i] = x.value));
}
function qAltRender(cor) {
  $('qAlts').innerHTML = qAlts
    .map(
      (
        t,
        i
      ) => `<div class="qalt ${i === cor ? 'on' : ''}"><label class="ql"><input type="radio" name="qCor" value="${i}" ${i === cor ? 'checked' : ''} onchange="qAltSync();qAltRender(${i})"><b>${LETRAS[i]}</b></label>
  <input type="text" class="in" value="${esc(t)}" placeholder="Alternativa ${LETRAS[i]}" oninput="qAlts[${i}]=this.value">${qAlts.length > 2 ? `<button type="button" class="qdel" aria-label="Remover alternativa" onclick="qAltDel(${i})">✕</button>` : ''}</div>`
    )
    .join('');
  $('qAddAlt').style.display = qAlts.length < 5 ? '' : 'none';
}
function qAltAdd() {
  qAltSync();
  if (qAlts.length >= 5) return;
  qAlts.push('');
  qAltRender(qAltCorreta());
  const l = document.querySelectorAll('.qalt input[type=text]');
  l[l.length - 1].focus();
}
function qAltDel(i) {
  qAltSync();
  let c = qAltCorreta();
  qAlts.splice(i, 1);
  if (c === i) c = -1;
  else if (c > i) c--;
  qAltRender(c);
}
function saveQuestao(id, outra) {
  qAltSync();
  const alts = qAlts.map(x => x.trim()),
    cor = qAltCorreta();
  const d = {
    materiaId: val('qMat'),
    dificuldade: val('qDif'),
    ano: val('qAno'),
    enunciado: val('qEnun'),
    tipo: val('qTipo'),
    img: qImg ? qImg.src : '',
    imgW: qImg ? qImg.w : 0,
    imgH: qImg ? qImg.h : 0
  };
  if (!d.ano) {
    toast('Selecione o ano escolar');
    return;
  }
  if (!d.enunciado) {
    toast('Digite o enunciado da questão');
    return;
  }
  if (d.tipo === 'dissertativa') {
    const n = parseInt(val('qLinhas'));
    if (!(n >= 1 && n <= 40)) {
      toast('Informe de 1 a 40 linhas para a resposta');
      return;
    }
    d.linhas = n;
    d.resposta = val('qResp');
    d.alternativas = [];
    d.correta = -1;
  } else {
    d.linhas = null;
    d.resposta = '';
    if (alts.some(a => !a)) {
      toast('Preencha todas as alternativas (ou remova as vazias)');
      return;
    }
    if (new Set(alts.map(a => semAcento(a))).size !== alts.length) {
      toast('Há alternativas repetidas');
      return;
    }
    if (cor < 0) {
      toast('Marque qual é a alternativa correta');
      return;
    }
    d.alternativas = alts;
    d.correta = cor;
  }
  db.questoes = db.questoes || [];
  if (id)
    Object.assign(
      db.questoes.find(x => x.id === id),
      d
    );
  else db.questoes.push(Object.assign({ id: uid(), criado: Date.now(), por: st.user.nome }, d));
  save();
  render();
  if (outra) {
    formQuestao(null, {
      materiaId: d.materiaId,
      ano: d.ano,
      dificuldade: d.dificuldade,
      tipo: d.tipo,
      linhas: d.linhas || 5
    });
    toast('Questão salva · cadastre a próxima');
  } else {
    closeSheet();
    toast('Questão salva');
  }
}
function verQuestao(id) {
  const q = (db.questoes || []).find(x => x.id === id);
  if (!q) return closeSheet();
  openSheet(
    'Questão',
    `<div class="card"><div style="margin-bottom:8px"><span class="tag pri">${esc(matNome(q.materiaId))}</span> <span class="tag">${anoNome(q.ano)}</span> ${difTag(q.dificuldade)}</div>
  <div style="white-space:pre-line;font-size:15px;line-height:1.45">${esc(q.enunciado)}</div>
  ${q.img ? `<img src="${q.img}" class="qimg">` : ''}
  ${
    ehDiss(q)
      ? `<div style="margin-top:10px">${tipoTag(q)}</div><div class="qlinhasprev">${Array.from({ length: Math.min(q.linhas || 5, 12) }, () => '<i></i>').join('')}</div>${q.resposta ? `<div class="qview ok" style="white-space:pre-line"><b>Resposta esperada:</b> ${esc(q.resposta)}</div>` : ''}`
      : `<div style="margin-top:10px">${q.alternativas.map((a, i) => `<div class="qview ${i === q.correta ? 'ok' : ''}"><b>${LETRAS[i]})</b> ${esc(a)}${i === q.correta ? ' <span class="tag ok">✓ correta</span>' : ''}</div>`).join('')}</div>`
  }</div>
  <div class="btns"><button class="btn sec" onclick="formQuestao('${id}')">${ic('edit')}Editar</button><button class="btn sec" onclick="dupQuestao('${id}')">${ic('copy')}Duplicar</button>
  ${pode('excluir') ? `<button class="btn ghost full" onclick="delQuestao('${id}')">${ic('trash')}Excluir</button>` : ''}</div>`
  );
}
function dupQuestao(id) {
  const q = db.questoes.find(x => x.id === id);
  const n = Object.assign(JSON.parse(JSON.stringify(q)), { id: uid(), criado: Date.now(), por: st.user.nome });
  db.questoes.push(n);
  save();
  render();
  formQuestao(n.id);
  toast('Questão duplicada – edite a cópia');
}
function delQuestao(id) {
  askConfirm(
    'Excluir esta questão do banco? As provas já geradas não mudam.',
    () => {
      db.questoes = db.questoes.filter(x => x.id !== id);
      save();
      closeSheet();
      render();
    },
    'Excluir'
  );
}

/* ---- gerar prova ---- */
function formProva() {
  if (!recGuard('provas')) return;
  const ms = materias();
  if (!(db.questoes || []).length) {
    toast('Cadastre questões antes de gerar uma prova');
    return;
  }
  provSel = [];
  openSheet(
    'Gerar prova',
    `
  <label>Como montar a prova</label>
  <div class="setsel" id="pTipoSel"><button type="button" class="setopt on" data-k="aleatoria" onclick="provaTipo('aleatoria')"><span class="si">🎲</span><span><b>Aleatória</b><small>O app sorteia as questões do banco</small></span></button>
  <button type="button" class="setopt" data-k="personalizada" onclick="provaTipo('personalizada')"><span class="si">✍️</span><span><b>Personalizada</b><small>Você escolhe quais questões entram</small></span></button></div>
  <input type="hidden" id="pTipo" value="aleatoria">
  <label>Título da prova *</label><input class="in" id="pTit" placeholder="Ex: Avaliação do 1º bimestre" value="Avaliação">
  <label>Ano escolar *</label><select class="in" id="pAno" onchange="provaResumo()"><option value="">Selecione…</option>${ANOS_ESC.map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select>
  <label id="pMatsLbl">Matérias * <span style="font-weight:400;color:var(--mut)">(marque uma ou mais)</span></label>
  <div class="eqsel" id="pMats">${ms.map(m => `<label class="eqopt"><input type="checkbox" class="pMat" value="${m.id}" onchange="provaResumo()"><span><b>${esc(m.nome)}</b><small class="pDisp" data-m="${m.id}"></small></span></label>`).join('')}</div>
  <label>Dificuldade</label><div class="chips" style="flex-wrap:wrap">${DIFS.map(([k, n]) => `<label class="chip on pdif"><input type="checkbox" value="${k}" checked onchange="this.parentNode.classList.toggle('on',this.checked);provaResumo()" style="display:none">${n}</label>`).join('')}</div>
  <label>Tipos de questão</label><div class="chips" style="flex-wrap:wrap">${TIPOS_Q.map(([k, n]) => `<label class="chip on ptip"><input type="checkbox" value="${k}" checked onchange="this.parentNode.classList.toggle('on',this.checked);provaResumo()" style="display:none">${k === 'dissertativa' ? '✍️ ' : '🔘 '}${n}</label>`).join('')}</div>
  <label>Organização das questões</label>
  <div class="setsel" id="pModoSel"><button type="button" class="setopt on" data-k="separar" onclick="provaModo('separar')"><span class="si">📚</span><span><b>Separar por matéria</b><small id="pSepararTxt">Um bloco por matéria, cada um com a quantidade escolhida</small></span></button>
  <button type="button" class="setopt" data-k="misturar" onclick="provaModo('misturar')"><span class="si">🔀</span><span><b>Misturar matérias</b><small id="pMisturarTxt">Questões das matérias marcadas sorteadas juntas</small></span></button></div>
  <input type="hidden" id="pModo" value="separar">
  <div id="pEscolha" style="display:none"><label>Escolha as questões</label>
   <input class="in" id="pBusca" type="search" placeholder="🔎 Buscar no enunciado" oninput="provaResumo()">
   <div style="display:flex;justify-content:space-between;align-items:center;margin:6px 2px"><span class="hint" style="margin:0" id="pSelInfo"></span><span><button type="button" class="mutlink" onclick="provaMarcarTodas(true)">Marcar todas</button> · <button type="button" class="mutlink" onclick="provaMarcarTodas(false)">Limpar</button></span></div>
   <div id="pLista" class="qpick"></div></div>
  <div class="row"><div id="pQtdBox"><label id="pQtdLbl">Questões por matéria *</label><input class="in" id="pQtd" type="number" min="1" max="100" value="5" oninput="provaResumo()"></div>
  <div><label>Valor da prova</label><input class="in" id="pValor" inputmode="decimal" placeholder="Ex: 10"></div></div>
  <label class="check"><input type="checkbox" id="pEmbAlt" checked> Embaralhar a ordem das alternativas</label>
  <div class="card" style="background:#f3f7f9;margin-top:10px"><b>📚 Versões da prova (estilo ENEM)</b>
   <div class="hint" style="margin:2px 0 8px">Gera várias provas com as <b>mesmas questões em ordem diferente</b> (cadernos de cores), cada uma com o seu gabarito.</div>
   <div class="chips" style="flex-wrap:wrap" id="pVerSel">${[1, 2, 3, 4, 5, 6].map(n => `<button type="button" class="chip ${n === 1 ? 'on' : ''}" data-n="${n}" onclick="provaVersoes(${n})">${n === 1 ? 'Só 1 prova' : n + ' versões'}</button>`).join('')}</div>
   <input type="hidden" id="pVers" value="1"><div id="pVerInfo"></div></div>
  <div class="card" id="pResumo" style="margin-top:10px;font-size:13.5px"></div>
  <div class="btns"><button class="btn full" id="pGerarBtn" onclick="gerarProva()">🎲 Gerar prova</button></div>`
  );
  provaResumo();
}
let provSel = [];
const CADERNOS = [
  ['Azul', '#1f6fd1'],
  ['Amarelo', '#e0a400'],
  ['Branco', '#8a979e'],
  ['Rosa', '#d63384'],
  ['Verde', '#1e9e5a'],
  ['Cinza', '#5f6b72']
];
function provaVersoes(n) {
  $('pVers').value = n;
  document.querySelectorAll('#pVerSel .chip').forEach(b => b.classList.toggle('on', +b.dataset.n === n));
  $('pVerInfo').innerHTML =
    n > 1
      ? `<div style="display:flex;gap:6px;flex-wrap:wrap;margin:8px 0 4px">${CADERNOS.slice(0, n)
          .map(([c, cor]) => `<span class="cadtag" style="--c:${cor}">Caderno ${c}</span>`)
          .join('')}</div>
   <label class="check" style="margin:4px 0 0"><input type="checkbox" id="pEmbQ" checked> Embaralhar a ordem das questões em cada versão</label>
   <div class="hint" style="margin:2px 0 0">Com "Separar por matéria", as questões são embaralhadas dentro de cada matéria.</div>`
      : '';
}
function provaTipo(t) {
  $('pTipo').value = t;
  document.querySelectorAll('#pTipoSel .setopt').forEach(b => b.classList.toggle('on', b.dataset.k === t));
  const pers = t === 'personalizada';
  $('pEscolha').style.display = pers ? '' : 'none';
  $('pQtdBox').style.visibility = pers ? 'hidden' : 'visible';
  $('pMatsLbl').innerHTML = pers
    ? 'Matérias <span style="font-weight:400;color:var(--mut)">(filtro – deixe sem marcar para ver todas)</span>'
    : 'Matérias * <span style="font-weight:400;color:var(--mut)">(marque uma ou mais)</span>';
  $('pSepararTxt').textContent = pers
    ? 'As questões escolhidas agrupadas em um bloco por matéria'
    : 'Um bloco por matéria, cada um com a quantidade escolhida';
  $('pMisturarTxt').textContent = pers
    ? 'Questões na ordem em que você marcar'
    : 'Questões das matérias marcadas sorteadas juntas';
  $('pGerarBtn').textContent = pers ? '✍️ Gerar prova personalizada' : '🎲 Gerar prova';
  provaResumo();
}
function provaCandidatas() {
  const p = provaParams(),
    b = semAcento(val('pBusca') || '');
  return (db.questoes || [])
    .filter(
      q =>
        (!p.ano || q.ano === p.ano) &&
        p.difs.includes(q.dificuldade) &&
        tipoOk(p, q) &&
        (!p.materias.length || p.materias.includes(q.materiaId)) &&
        (!b || semAcento(q.enunciado).includes(b))
    )
    .sort(
      (x, y) =>
        matNome(x.materiaId).localeCompare(matNome(y.materiaId)) ||
        DIFS.findIndex(d => d[0] === x.dificuldade) - DIFS.findIndex(d => d[0] === y.dificuldade)
    );
}
function provaPick(id, on) {
  provSel = provSel.filter(x => x !== id);
  if (on) provSel.push(id);
  provaResumo();
}
function provaMarcarTodas(on) {
  const ids = provaCandidatas().map(q => q.id);
  if (on)
    ids.forEach(id => {
      if (!provSel.includes(id)) provSel.push(id);
    });
  else provSel = provSel.filter(x => !ids.includes(x));
  provaResumo();
}
function provaLista() {
  const el = $('pLista');
  if (!el) return;
  const p = provaParams();
  if (!p.ano) {
    el.innerHTML = '<div class="hint" style="margin:6px">Escolha o ano escolar para ver as questões.</div>';
    $('pSelInfo').textContent = '';
    return;
  }
  provSel = provSel.filter(id => {
    const q = (db.questoes || []).find(x => x.id === id);
    return q && q.ano === p.ano;
  });
  const l = provaCandidatas();
  el.innerHTML =
    l
      .map(q => {
        const n = provSel.indexOf(q.id);
        return `<label class="qpk ${n >= 0 ? 'on' : ''}"><input type="checkbox" ${n >= 0 ? 'checked' : ''} onchange="provaPick('${q.id}',this.checked)"><span class="qpn">${n >= 0 ? n + 1 : ''}</span><span class="qpt"><span>${esc(q.enunciado)}${q.img ? ' 🖼️' : ''}</span><small>${esc(matNome(q.materiaId))} · ${difTag(q.dificuldade)} · ${ehDiss(q) ? `✍️ dissertativa (${q.linhas || 5} linhas)` : q.alternativas.length + ' alternativas'}</small></span></label>`;
      })
      .join('') || '<div class="hint" style="margin:6px">Nenhuma questão com esses filtros.</div>';
  const fora = provSel.filter(id => !l.some(q => q.id === id)).length;
  $('pSelInfo').innerHTML =
    `<b>${provSel.length}</b> selecionada${provSel.length === 1 ? '' : 's'}${fora ? ` (${fora} fora do filtro atual)` : ''} · ${l.length} na lista`;
}
function provaModo(m) {
  $('pModo').value = m;
  document.querySelectorAll('#sheet .setopt').forEach(b => b.classList.toggle('on', b.dataset.k === m));
  $('pQtdLbl').textContent = m === 'separar' ? 'Questões por matéria *' : 'Total de questões *';
  provaResumo();
}
function provaParams() {
  return {
    versoes: Math.max(1, +(val('pVers') || 1)),
    embQ: $('pEmbQ') ? $('pEmbQ').checked : true,
    tipo: $('pTipo') ? val('pTipo') : 'aleatoria',
    titulo: val('pTit'),
    ano: val('pAno'),
    materias: [...document.querySelectorAll('.pMat:checked')].map(x => x.value),
    difs: [...document.querySelectorAll('.pdif input:checked')].map(x => x.value),
    tipos: [...document.querySelectorAll('.ptip input:checked')].map(x => x.value),
    modo: val('pModo'),
    qtd: Math.max(0, parseInt(val('pQtd')) || 0),
    valor: val('pValor'),
    embAlt: $('pEmbAlt').checked
  };
}
const tipoOk = (p, q) => !p.tipos || p.tipos.includes(ehDiss(q) ? 'dissertativa' : 'multipla');
function questoesElegiveis(p, mid) {
  return (db.questoes || []).filter(
    q =>
      q.ano === p.ano &&
      p.difs.includes(q.dificuldade) &&
      tipoOk(p, q) &&
      (mid ? q.materiaId === mid : p.materias.includes(q.materiaId))
  );
}
function provaResumo() {
  const p = provaParams();
  if (p.tipo === 'personalizada') {
    provaLista();
    document.querySelectorAll('.pDisp').forEach(el => {
      const n = p.ano ? (db.questoes || []).filter(q => q.ano === p.ano && q.materiaId === el.dataset.m).length : null;
      el.textContent = n === null ? 'Escolha o ano' : `${n} ${n === 1 ? 'questão' : 'questões'} no ano`;
    });
    const r = $('pResumo');
    const qs = provSel.map(id => (db.questoes || []).find(q => q.id === id)).filter(Boolean);
    if (!qs.length) {
      r.innerHTML = '<span class="hint" style="margin:0">Marque as questões que vão entrar na prova.</span>';
      return;
    }
    const pm = {};
    qs.forEach(q => (pm[q.materiaId] = (pm[q.materiaId] || 0) + 1));
    r.innerHTML =
      `<b>Prova personalizada com ${qs.length} ${qs.length === 1 ? 'questão' : 'questões'}</b> (${p.modo === 'separar' ? 'separadas por matéria' : 'na ordem marcada'})` +
      Object.keys(pm)
        .map(m => `<div class="kv" style="padding:4px 0"><span>${esc(matNome(m))}</span><span>${pm[m]}</span></div>`)
        .join('');
    return;
  }
  document.querySelectorAll('.pDisp').forEach(el => {
    const n = p.ano ? questoesElegiveis(p, el.dataset.m).length : null;
    el.textContent =
      n === null
        ? 'Escolha o ano'
        : `${n} ${n === 1 ? 'questão' : 'questões'} ${n === 1 ? 'disponível' : 'disponíveis'} para o ano/dificuldade`;
  });
  const r = $('pResumo');
  if (!r) return;
  if (!p.ano || !p.materias.length || !p.difs.length || !p.qtd) {
    r.innerHTML =
      '<span class="hint" style="margin:0">Escolha o ano, as matérias, a dificuldade e a quantidade.</span>';
    return;
  }
  if (p.modo === 'separar') {
    const l = p.materias.map(m => ({ m, n: questoesElegiveis(p, m).length }));
    r.innerHTML =
      `<b>Prova com ${p.qtd * p.materias.length} questões</b> (${p.qtd} por matéria)` +
      l
        .map(
          x =>
            `<div class="kv" style="padding:4px 0"><span>${esc(matNome(x.m))}</span><span>${x.n >= p.qtd ? `<span class="tag ok">${p.qtd} de ${x.n}</span>` : `<span class="tag bad">só ${x.n} ${x.n === 1 ? 'disponível' : 'disponíveis'}</span>`}</span></div>`
        )
        .join('');
  } else {
    const n = questoesElegiveis(p).length;
    r.innerHTML = `<b>Prova com ${p.qtd} questões misturadas</b><div class="kv" style="padding:4px 0"><span>Disponíveis</span><span>${n >= p.qtd ? `<span class="tag ok">${n}</span>` : `<span class="tag bad">só ${n}</span>`}</span></div>`;
  }
}
function sortearProva(p) {
  const pega = q => {
    const al = q.alternativas || [],
      ordem = p.embAlt ? embaralhar(al.map((_, i) => i)) : al.map((_, i) => i);
    if (ehDiss(q))
      return {
        qid: q.id,
        materiaId: q.materiaId,
        materia: matNome(q.materiaId),
        dificuldade: q.dificuldade,
        enunciado: q.enunciado,
        tipo: 'dissertativa',
        linhas: q.linhas || 5,
        resposta: q.resposta || '',
        alternativas: [],
        correta: -1
      };
    return {
      qid: q.id,
      materiaId: q.materiaId,
      materia: matNome(q.materiaId),
      dificuldade: q.dificuldade,
      enunciado: q.enunciado,
      alternativas: ordem.map(i => q.alternativas[i]),
      correta: ordem.indexOf(q.correta)
    };
  };
  if (p.modo === 'separar')
    return p.materias.map(m => ({
      materia: matNome(m),
      materiaId: m,
      questoes: embaralhar(questoesElegiveis(p, m)).slice(0, p.qtd).map(pega)
    }));
  return [{ materia: '', questoes: embaralhar(questoesElegiveis(p)).slice(0, p.qtd).map(pega) }];
}
/* nova versão a partir de uma base: mesmas questões, outra ordem (questões e alternativas) */
function versaoDeBlocos(base, embQ, embAlt) {
  return base.map(b => ({
    materia: b.materia,
    materiaId: b.materiaId,
    questoes: (embQ ? embaralhar(b.questoes) : b.questoes.slice()).map(q => {
      const c = JSON.parse(JSON.stringify(q));
      if (ehDiss(c) || !embAlt || !(c.alternativas || []).length) return c;
      const ordem = embaralhar(c.alternativas.map((_, i) => i));
      return Object.assign(c, { alternativas: ordem.map(i => q.alternativas[i]), correta: ordem.indexOf(q.correta) });
    })
  }));
}
function criarVersoes(base, p, dados) {
  const n = p.versoes || 1,
    gid = n > 1 ? uid() : '',
    lista = [];
  for (let v = 0; v < n; v++) {
    const blocos = v === 0 ? base : versaoDeBlocos(base, p.embQ, p.embAlt);
    const pr = Object.assign(
      {
        id: uid(),
        numero: (db.config.seqProva = (+db.config.seqProva || 0) + 1),
        criado: Date.now() + v,
        por: st.user.nome,
        data: today(),
        blocos
      },
      dados
    );
    if (n > 1) Object.assign(pr, { grupo: gid, caderno: v + 1, cadernoNome: CADERNOS[v][0], cadernos: n });
    lista.push(pr);
  }
  db.provas = db.provas || [];
  db.provas.push(...lista);
  return lista;
}
function blocosPersonalizados(qids, modo, embAlt) {
  const pega = q => {
    const al = q.alternativas || [],
      ordem = embAlt ? embaralhar(al.map((_, i) => i)) : al.map((_, i) => i);
    if (ehDiss(q))
      return {
        qid: q.id,
        materiaId: q.materiaId,
        materia: matNome(q.materiaId),
        dificuldade: q.dificuldade,
        enunciado: q.enunciado,
        tipo: 'dissertativa',
        linhas: q.linhas || 5,
        resposta: q.resposta || '',
        alternativas: [],
        correta: -1
      };
    return {
      qid: q.id,
      materiaId: q.materiaId,
      materia: matNome(q.materiaId),
      dificuldade: q.dificuldade,
      enunciado: q.enunciado,
      alternativas: ordem.map(i => q.alternativas[i]),
      correta: ordem.indexOf(q.correta)
    };
  };
  const qs = qids.map(id => (db.questoes || []).find(q => q.id === id)).filter(Boolean);
  if (modo === 'separar') {
    const ms = [...new Set(qs.map(q => q.materiaId))];
    return ms.map(m => ({ materia: matNome(m), materiaId: m, questoes: qs.filter(q => q.materiaId === m).map(pega) }));
  }
  return [{ materia: '', questoes: qs.map(pega) }];
}
function gerarProva() {
  const p = provaParams();
  if (p.tipo === 'personalizada') {
    if (!p.titulo) {
      toast('Informe o título da prova');
      return;
    }
    if (!p.ano) {
      toast('Selecione o ano escolar');
      return;
    }
    if (!provSel.length) {
      toast('Marque pelo menos uma questão');
      return;
    }
    const qids = provSel.slice(),
      mats = [...new Set(qids.map(id => (db.questoes.find(q => q.id === id) || {}).materiaId))];
    const ls = criarVersoes(blocosPersonalizados(qids, p.modo, p.embAlt), p, {
      tipo: 'personalizada',
      titulo: p.titulo,
      ano: p.ano,
      modo: p.modo,
      valor: p.valor,
      params: { materias: mats, qids, embAlt: p.embAlt }
    });
    save();
    go('provas');
    verProva(ls[0].id);
    toast(
      ls.length > 1
        ? `${ls.length} versões geradas (nº ${ls[0].numero} a ${ls.at(-1).numero}) com ${totalQ(ls[0])} questões cada`
        : `Prova personalizada nº ${ls[0].numero} gerada com ${totalQ(ls[0])} questões`
    );
    return;
  }
  if (!p.titulo) {
    toast('Informe o título da prova');
    return;
  }
  if (!p.ano) {
    toast('Selecione o ano escolar');
    return;
  }
  if (!p.materias.length) {
    toast('Marque pelo menos uma matéria');
    return;
  }
  if (!p.difs.length) {
    toast('Marque pelo menos uma dificuldade');
    return;
  }
  if (!p.tipos.length) {
    toast('Marque pelo menos um tipo de questão');
    return;
  }
  if (!p.qtd) {
    toast('Informe a quantidade de questões');
    return;
  }
  if (p.modo === 'separar') {
    const f = p.materias.find(m => questoesElegiveis(p, m).length < p.qtd);
    if (f) {
      toast(`${matNome(f)} não tem ${p.qtd} questões para esse ano/dificuldade`);
      return;
    }
  } else if (questoesElegiveis(p).length < p.qtd) {
    toast(`Só há ${questoesElegiveis(p).length} questões para esse filtro`);
    return;
  }
  const ls = criarVersoes(sortearProva(p), p, {
    titulo: p.titulo,
    ano: p.ano,
    modo: p.modo,
    valor: p.valor,
    params: { materias: p.materias, difs: p.difs, tipos: p.tipos, qtd: p.qtd, embAlt: p.embAlt }
  });
  save();
  go('provas');
  verProva(ls[0].id);
  toast(
    ls.length > 1
      ? `${ls.length} versões geradas (nº ${ls[0].numero} a ${ls.at(-1).numero}) com as mesmas ${totalQ(ls[0])} questões`
      : `Prova nº ${ls[0].numero} gerada com ${totalQ(ls[0])} questões`
  );
}
const totalQ = pr => pr.blocos.reduce((a, b) => a + b.questoes.length, 0);
function novaVersao(id) {
  const o = db.provas.find(x => x.id === id);
  if (o.tipo === 'personalizada') {
    const ids = embaralhar(o.params.qids || []).filter(i => (db.questoes || []).some(q => q.id === i));
    if (!ids.length) {
      toast('As questões desta prova foram excluídas do banco');
      return;
    }
    const pr = Object.assign(JSON.parse(JSON.stringify(o)), {
      id: uid(),
      numero: (db.config.seqProva = (+db.config.seqProva || 0) + 1),
      criado: Date.now(),
      por: st.user.nome,
      data: today(),
      blocos: blocosPersonalizados(ids, o.modo, true),
      versaoDe: o.numero
    });
    db.provas.push(pr);
    save();
    render();
    verProva(pr.id);
    toast(`Nova versão (mesmas questões, outra ordem): prova nº ${pr.numero}`);
    return;
  }
  const p = Object.assign({ titulo: o.titulo, ano: o.ano, modo: o.modo, valor: o.valor }, o.params);
  if (
    p.modo === 'separar'
      ? p.materias.some(m => questoesElegiveis(p, m).length < p.qtd)
      : questoesElegiveis(p).length < p.qtd
  ) {
    toast('O banco não tem mais questões suficientes para esses filtros');
    return;
  }
  const pr = Object.assign(JSON.parse(JSON.stringify(o)), {
    id: uid(),
    numero: (db.config.seqProva = (+db.config.seqProva || 0) + 1),
    criado: Date.now(),
    por: st.user.nome,
    data: today(),
    blocos: sortearProva(p),
    versaoDe: o.numero
  });
  db.provas.push(pr);
  save();
  render();
  verProva(pr.id);
  toast(`Nova versão sorteada: prova nº ${pr.numero}`);
}

/* ---- provas geradas ---- */
function itemProva(pr) {
  const ms = pr.blocos.map(b => b.materia).filter(Boolean);
  return `<div class="item" onclick="verProva('${pr.id}')"><div class="av" style="border-radius:12px;font-size:12px">Nº ${pr.numero}</div><div class="b"><div class="t">${esc(pr.titulo)}</div><div class="s">${anoNome(pr.ano)}</div>${pr.caderno ? `<div style="margin:2px 0"><span class="cadtag sm" style="--c:${cadCor(pr)}">Caderno ${esc(pr.cadernoNome)} · ${pr.caderno}/${pr.cadernos}</span></div>` : ''}<div class="s">${pr.tipo === 'personalizada' ? '✍️ Personalizada · ' : '🎲 Aleatória · '}${totalQ(pr)} questões · ${pr.modo === 'separar' ? 'por matéria: ' + esc(ms.join(', ')) : 'matérias misturadas'}</div></div><div class="r"><span class="hint" style="margin:0">${fdate(pr.data)}</span></div></div>`;
}
function vProvas() {
  const l = (db.provas || []).slice().sort((a, b) => (b.criado || 0) - (a.criado || 0));
  if (!l.length)
    return empty(
      'tool',
      'Nenhuma prova gerada ainda.',
      `<br><button class="btn" onclick="formProva()">🎲 Gerar prova</button>`
    );
  return l.map(itemProva).join('');
}
function verProva(id) {
  const pr = (db.provas || []).find(x => x.id === id);
  if (!pr) return closeSheet();
  let n = 0;
  const grp = pr.grupo ? (db.provas || []).filter(x => x.grupo === pr.grupo).sort((a, b) => a.caderno - b.caderno) : [];
  openSheet(
    `Prova nº ${pr.numero}`,
    `${
      grp.length
        ? `<div class="card cadcard" style="--c:${cadCor(pr)}"><div style="display:flex;justify-content:space-between;align-items:center"><b>📚 Caderno ${esc(pr.cadernoNome)}</b><span class="hint" style="margin:0">versão ${pr.caderno} de ${grp.length}</span></div>
   <div class="hint" style="margin:4px 0 8px">Mesmas questões das outras versões, em ordem diferente, com gabarito próprio.</div>
   <div style="display:flex;gap:6px;flex-wrap:wrap">${grp.map(x => `<button class="cadtag ${x.id === pr.id ? 'on' : ''}" style="--c:${cadCor(x)}" onclick="verProva('${x.id}')">${esc(x.cadernoNome)} · nº ${x.numero}</button>`).join('')}</div>
   <div class="btns" style="margin-top:10px"><button class="btn" onclick="exportarGrupo('${pr.grupo}','prova')">📄 Todas as versões (PDF)</button><button class="btn ok" onclick="exportarGrupo('${pr.grupo}','gabarito')">✓ Todos os gabaritos</button></div></div>`
        : ''
    }
  <div class="card"><div class="kv"><span>Título</span><span><b>${esc(pr.titulo)}</b></span></div><div class="kv"><span>Ano</span><span>${anoNome(pr.ano)}</span></div>
  <div class="kv"><span>Questões</span><span>${totalQ(pr)} · ${pr.modo === 'separar' ? 'separadas por matéria' : 'matérias misturadas'}</span></div>${pr.valor ? `<div class="kv"><span>Valor</span><span>${esc(pr.valor)} pontos</span></div>` : ''}
  <div class="kv"><span>Gerada em</span><span>${fdate(pr.data)}${pr.por ? ' por ' + esc(pr.por) : ''}${pr.versaoDe ? ' · nova versão da nº ' + pr.versaoDe : ''}</span></div></div>
  <div class="btns" style="margin-top:0"><button class="btn" onclick="exportarProvaPdf('${id}')">📄 PDF da prova</button><button class="btn ok" onclick="exportarGabaritoPdf('${id}')">✓ PDF do gabarito</button>
  <button class="btn sec full" onclick="novaVersao('${id}')">${pr.tipo === 'personalizada' ? '🔀 Nova versão (mesmas questões, embaralhadas)' : '🎲 Sortear nova versão'}</button></div>
  ${pr.blocos
    .map(
      b =>
        `${b.materia && pr.modo === 'separar' ? `<h2>${esc(b.materia)}</h2>` : ''}${b.questoes
          .map(q => {
            n++;
            return `<div class="card qprev"><div class="qn">${n}. ${pr.modo === 'misturar' ? `<span class="tag pri">${esc(q.materia)}</span> ` : ''}${difTag(q.dificuldade)}</div><div style="white-space:pre-line">${esc(q.enunciado)}</div>${(im => (im ? `<img src="${im.src}" class="qimg pq">` : ''))(imgDaQ(q))}${ehDiss(q) ? `<div class="qlinhasprev">${Array.from({ length: Math.min(q.linhas || 5, 8) }, () => '<i></i>').join('')}<small>${q.linhas || 5} linhas para a resposta</small></div><div class="hint" style="margin:6px 0 0;color:#7b2cbf">✍️ Correção manual pelo professor (resposta em texto)</div>${q.resposta ? `<div class="qview ok" style="white-space:pre-line"><b>Resposta esperada:</b> ${esc(q.resposta)}</div>` : ''}` : q.alternativas.map((a, i) => `<div class="qview ${i === q.correta ? 'ok' : ''}"><b>${LETRAS[i]})</b> ${esc(a)}</div>`).join('')}</div>`;
          })
          .join('')}`
    )
    .join('')}
  ${pode('excluir') ? `<button class="btn ghost w" onclick="delProva('${id}')">${ic('trash')}Excluir prova</button>` : ''}`
  );
}
const cadCor = pr => (CADERNOS.find(c => c[0] === pr.cadernoNome) || CADERNOS[0])[1];
function exportarGrupo(gid, tipo) {
  const ls = (db.provas || []).filter(x => x.grupo === gid).sort((a, b) => a.caderno - b.caderno);
  if (!ls.length) return;
  try {
    const doc = criarPDF();
    if (tipo === 'gabarito') gabaritoComparativo(doc, ls);
    ls.forEach((pr, i) => {
      if (i || tipo === 'gabarito') doc.novaPagina();
      (tipo === 'prova' ? gerarProvaPdf : gerarGabaritoPdf)(pr, doc);
    });
    const lim = t =>
      semAcento(t)
        .replace(/[^a-z0-9]+/gi, '-')
        .replace(/^-|-$/g, '');
    entregarArquivo(
      `${tipo === 'prova' ? 'Provas' : 'Gabaritos'}-${ls.length}-versoes-${lim(ls[0].titulo)}.pdf`,
      'application/pdf',
      doc.finalizar(`${tipo === 'prova' ? 'Provas' : 'Gabaritos'} – ${ls[0].titulo}`)
    );
  } catch (e) {
    console.error(e);
    toast('Erro ao gerar o PDF');
  }
}
function gabaritoComparativo(doc, ls) {
  const M = doc.M,
    W = doc.W,
    larg = W - 2 * M;
  pdfCabProva(doc, Object.assign({}, ls[0], { numero: ls[0].numero + ' a ' + ls.at(-1).numero }), 'GABARITO GERAL');
  doc.y -= 6;
  doc.texto(
    M,
    doc.y - 8,
    `Respostas de cada caderno – ${ls.length} versões com as mesmas questões em ordem diferente.`,
    9,
    { cor: '#b5452d' }
  );
  doc.y -= 22;
  const n = totalQ(ls[0]),
    cw = Math.min(80, (larg - 40) / ls.length),
    flat = pr => pr.blocos.flatMap(b => b.questoes);
  pdfTabela(
    doc,
    [
      { t: 'Nº', w: 40, align: 'center' },
      ...ls.map(pr => ({ t: pr.cadernoNome + ' (nº ' + pr.numero + ')', w: cw, align: 'center' }))
    ],
    Array.from({ length: n }, (_, i) => ({
      c: [
        String(i + 1),
        ...ls.map(pr => {
          const q = flat(pr)[i];
          return ehDiss(q) ? 'Texto' : LETRAS[q.correta];
        })
      ],
      cores: ['', ...ls.map(pr => cadCor(pr))]
    }))
  );
  doc.y -= 8;
  doc.texto(M, doc.y - 8, '"Texto" = questão dissertativa (correção manual pelo professor).', 8.5, { cor: '#61727c' });
  doc.y -= 14;
}
function delProva(id) {
  askConfirm(
    'Excluir esta prova gerada?',
    () => {
      db.provas = db.provas.filter(x => x.id !== id);
      save();
      closeSheet();
      render();
    },
    'Excluir'
  );
}

/* ---- PDF da prova e do gabarito ---- */
function pdfCabProva(doc, pr, sub) {
  const e = emp(),
    M = doc.M,
    W = doc.W;
  doc.ret(0, doc.H - 70, W, 70, '#0b6e8a');
  const dx = pdfLogoCab(doc, 70);
  doc.texto(M + dx, doc.H - 32, e.nome || 'Escola', 15, { bold: true, cor: '#ffffff', max: W - 2 * M - 120 - dx });
  doc.texto(M + dx, doc.H - 48, [docTxt(e), e.telefone].filter(Boolean).join('  ·  '), 8.5, {
    cor: '#e3f3f8',
    max: W - 2 * M - 120 - dx
  });
  doc.texto(M + dx, doc.H - 61, enderecoCompleto(e), 8, { cor: '#e3f3f8', max: W - 2 * M - 120 - dx });
  doc.texto(W - M, doc.H - 32, sub, 13, { bold: true, cor: '#ffffff', align: 'right' });
  doc.texto(W - M, doc.H - 48, 'Prova nº ' + pr.numero, 9.5, { cor: '#ffffff', align: 'right' });
  if (pr.caderno && sub !== 'GABARITO GERAL') {
    const t = 'CADERNO ' + pr.cadernoNome.toUpperCase(),
      tw = pdfLargura(t, 9, true) + 16;
    doc.ret(W - M - tw, doc.H - 66, tw, 14, cadCor(pr));
    doc.texto(W - M - 8, doc.H - 62, t, 9, {
      bold: true,
      cor: pr.cadernoNome === 'Branco' ? '#ffffff' : '#ffffff',
      align: 'right'
    });
  }
  doc.y = doc.H - 90;
  doc.texto(M, doc.y, pr.titulo, 13, { bold: true, max: W - 2 * M });
  doc.y -= 15;
  doc.texto(
    M,
    doc.y,
    anoNome(pr.ano) +
      (pr.modo === 'separar' ? ' · ' + pr.blocos.map(b => b.materia).join(', ') : '') +
      (pr.valor ? ' · Valor: ' + pr.valor + ' pontos' : ''),
    9,
    { cor: '#61727c', max: W - 2 * M }
  );
  doc.y -= 8;
}
function gerarProvaPdf(pr, ext) {
  const doc = ext || criarPDF(),
    M = doc.M,
    W = doc.W,
    larg = W - 2 * M;
  pdfCabProva(doc, pr, 'PROVA');
  // identificação do aluno
  doc.y -= 8;
  doc.ret(M, doc.y - 46, larg, 46, '#f3f7f9');
  doc.texto(M + 10, doc.y - 16, 'Aluno(a): ____________________________________________________________', 9.5);
  doc.texto(M + 10, doc.y - 36, 'Turma: ______________     Data: ____ / ____ / ________     Nota: ________', 9.5);
  doc.y -= 60;
  let n = 0;
  pr.blocos.forEach(b => {
    if (pr.modo === 'separar' && b.materia) {
      doc.garantir(60);
      doc.ret(M, doc.y - 18, larg, 20, '#e3f3f8');
      doc.texto(M + 8, doc.y - 12, b.materia.toUpperCase(), 10, { bold: true, cor: '#08546a' });
      doc.y -= 30;
    }
    b.questoes.forEach(q => {
      n++;
      const en = pdfQuebrar(`${n}. ${pr.modo === 'misturar' ? '(' + q.materia + ') ' : ''}${q.enunciado}`, 10, larg);
      const alts = (q.alternativas || []).map((a, i) => pdfQuebrar(`(${LETRAS[i]}) ${a}`, 9.6, larg - 18));
      const im = imgDaQ(q),
        it = im ? pdfImgTam(im, larg) : null;
      const h =
        en.length * 13 +
        (it ? it.h + 8 : 0) +
        (ehDiss(q) ? Math.min(q.linhas || 5, 6) * 22 : alts.reduce((a, x) => a + x.length * 12.5 + 3, 0)) +
        14;
      doc.garantir(Math.min(h, doc.H - 2 * M - 40));
      en.forEach((l, i) => {
        doc.garantir(14);
        doc.texto(M, doc.y - 10, l, 10, { bold: i === 0 && false });
        doc.y -= 13;
      });
      if (it) {
        doc.garantir(it.h + 8);
        doc.y -= 3;
        doc.imagem(M + 14, doc.y - it.h, it.w, it.h, im.src, im.w, im.h);
        doc.y -= it.h + 5;
      }
      doc.y -= 3;
      if (ehDiss(q)) {
        doc.y -= 4;
        for (let k = 0; k < (q.linhas || 5); k++) {
          doc.garantir(24);
          doc.linha(M + 6, doc.y - 18, W - M, doc.y - 18, '#9aa7ae', 0.6);
          doc.y -= 22;
        }
        doc.y -= 2;
      } else
        alts.forEach(ls => {
          ls.forEach((l, k) => {
            doc.garantir(13);
            doc.texto(M + (k ? 32 : 14), doc.y - 10, k ? l : l, 9.6);
            doc.y -= 12.5;
          });
          doc.y -= 3;
        });
      doc.y -= 10;
    });
  });
  return ext ? null : doc.finalizar(`Prova ${pr.numero} - ${pr.titulo}`);
}
function gerarGabaritoPdf(pr, ext) {
  const doc = ext || criarPDF(),
    M = doc.M,
    W = doc.W,
    larg = W - 2 * M;
  pdfCabProva(doc, pr, 'GABARITO');
  doc.y -= 6;
  doc.texto(M, doc.y - 8, 'Uso exclusivo do professor – respostas para correção.', 9, { cor: '#b5452d' });
  doc.y -= 22;
  let n = 0;
  const linhas = [];
  pr.blocos.forEach(b =>
    b.questoes.forEach(q => {
      n++;
      linhas.push({ n, q, b });
    })
  );
  const dn = linhas.filter(x => ehDiss(x.q)).map(x => x.n);
  if (dn.length) {
    const txt = `ATENÇÃO: ${dn.length === 1 ? 'a questão nº ' + dn[0] + ' é dissertativa e precisa' : 'as questões nº ' + dn.slice(0, -1).join(', ') + ' e ' + dn.at(-1) + ' são dissertativas e precisam'} de correção manual pelo professor, por se tratar de resposta em texto. A resposta esperada abaixo serve apenas como referência.`;
    const ls = pdfQuebrar(txt, 9.2, larg - 24),
      h = ls.length * 12 + 14;
    doc.ret(M, doc.y - h, larg, h, '#f6effc');
    doc.ret(M, doc.y - h, 4, h, '#7b2cbf');
    let yy = doc.y - 13;
    ls.forEach(l => {
      doc.texto(M + 14, yy, l, 9.2, { cor: '#4a1a73', bold: l === ls[0] && false });
      yy -= 12;
    });
    doc.y -= h + 12;
  }
  // tabela compacta: número | letra | matéria | dificuldade | resposta
  pdfTabela(
    doc,
    [
      { t: 'Nº', w: 34, align: 'right' },
      { t: 'Resposta', w: 70 },
      { t: 'Matéria', w: 105 },
      { t: 'Dificuldade', w: 67 },
      { t: 'Alternativa correta / resposta esperada', w: larg - 276 }
    ],
    linhas.map(x =>
      ehDiss(x.q)
        ? {
            c: [
              String(x.n),
              'Dissertativa',
              x.q.materia,
              difNome(x.q.dificuldade),
              x.q.resposta
                ? 'Correção manual (texto) – ver referência abaixo'
                : 'Correção manual pelo professor (resposta em texto)'
            ],
            cores: [null, '#7b2cbf', '', '', '#7b2cbf']
          }
        : {
            c: [
              String(x.n),
              '(' + LETRAS[x.q.correta] + ')',
              x.q.materia,
              difNome(x.q.dificuldade),
              x.q.alternativas[x.q.correta]
            ],
            cores: [null, '#08546a']
          }
    )
  );
  const ds = linhas.filter(x => ehDiss(x.q) && x.q.resposta);
  if (ds.length) {
    doc.garantir(50);
    doc.y -= 6;
    doc.texto(M, doc.y - 8, 'Respostas esperadas – questões dissertativas', 10.5, { bold: true });
    doc.y -= 14;
    doc.texto(
      M,
      doc.y - 8,
      'Referência para a correção manual: avalie se a resposta do aluno contempla estes pontos.',
      8.6,
      { cor: '#61727c' }
    );
    doc.y -= 18;
    ds.forEach(x => {
      const ls = String(x.q.resposta)
        .split('\n')
        .flatMap(t => pdfQuebrar(t, 9.4, larg - 30));
      doc.garantir(18 + ls.length * 12);
      doc.texto(M, doc.y - 9, x.n + '.', 9.5, { bold: true, cor: '#7b2cbf' });
      ls.forEach(l => {
        doc.texto(M + 24, doc.y - 9, l, 9.4);
        doc.y -= 12;
      });
      doc.y -= 6;
    });
  }
  // grade rápida para conferência
  doc.garantir(60);
  doc.texto(M, doc.y - 8, 'Conferência rápida', 10.5, { bold: true });
  doc.y -= 22;
  const cols = 10,
    cw = larg / cols;
  linhas.forEach((x, i) => {
    if (i % cols === 0 && i) {
      doc.y -= 22;
    }
    if (i % cols === 0) doc.garantir(24);
    const cx = M + (i % cols) * cw;
    doc.ret(cx + 2, doc.y - 16, cw - 4, 20, '#f3f7f9');
    doc.texto(
      cx + cw / 2,
      doc.y - 9,
      x.n + ' – ' + (ehDiss(x.q) ? 'Texto' : LETRAS[x.q.correta]),
      ehDiss(x.q) ? 8.5 : 9.5,
      { bold: true, align: 'center', cor: ehDiss(x.q) ? '#7b2cbf' : '#08546a' }
    );
  });
  doc.y -= 30;
  return ext ? null : doc.finalizar(`Gabarito ${pr.numero} - ${pr.titulo}`);
}
function nomeProva(pr, tipo) {
  const lim = t =>
    semAcento(t)
      .replace(/[^a-z0-9]+/gi, '-')
      .replace(/^-|-$/g, '');
  return `${tipo}-${pr.numero}-${lim(pr.titulo)}.pdf`;
}
function exportarProvaPdf(id) {
  const pr = db.provas.find(x => x.id === id);
  try {
    entregarArquivo(nomeProva(pr, 'Prova'), 'application/pdf', gerarProvaPdf(pr));
  } catch (e) {
    console.error(e);
    toast('Erro ao gerar o PDF');
  }
}
function exportarGabaritoPdf(id) {
  const pr = db.provas.find(x => x.id === id);
  try {
    entregarArquivo(nomeProva(pr, 'Gabarito'), 'application/pdf', gerarGabaritoPdf(pr));
  } catch (e) {
    console.error(e);
    toast('Erro ao gerar o PDF');
  }
}

function exemploEscolar() {
  const mk = n => {
    const m = { id: uid(), nome: n };
    (db.config.materias = db.config.materias || []).push(m);
    return m.id;
  };
  const mat = mk('Matemática'),
    por = mk('Português'),
    cie = mk('Ciências');
  const ano = String(new Date().getFullYear()),
    AL = (nome, turma, ns) =>
      (db.alunos = db.alunos || []).push({
        id: uid(),
        criado: Date.now(),
        nome,
        ano: 'ef6',
        turma,
        turno: 'Manhã',
        situacao: 'ativo',
        matricula: ano + String((db.alunos || []).length + 1).padStart(3, '0'),
        notas: { [ano]: { [mat]: ns[0], [por]: ns[1], [cie]: ns[2] } }
      });
  AL('Ana Beatriz Souza', 'A', [
    [8.5, 9, 7.5, null],
    [7, 8, 8.5, null],
    [9, 9.5, 8, null]
  ]);
  AL('Bruno Henrique Lima', 'A', [
    [5, 6.5, 4.5, null],
    [6, 7, 6.5, null],
    [7, 6, 7.5, null]
  ]);
  AL('Carla Mendes Rocha', 'A', [
    [9.5, 10, 9, null],
    [8.5, 9, 9, null],
    [8, 8.5, 9, null]
  ]);
  AL('Diego Alves Pereira', 'B', [
    [6, 5.5, 7, null],
    [4, 5, 5.5, null],
    [6.5, 7, 6, null]
  ]);
  AL('Eduarda Costa Silva', 'B', [
    [7.5, 8, 8, null],
    [9, 8.5, 9.5, null],
    [7, 7.5, 8, null]
  ]);
  [1, 2, 3, 4, 5].forEach(d =>
    ['A', 'B'].forEach(t => {
      const al = db.alunos.filter(a => a.turma === t),
        pr = {};
      al.forEach((a, i) => (pr[a.id] = (d + i) % 5 === 0 ? 'F' : (d + i) % 7 === 0 ? 'J' : 'P'));
      db.chamadas = db.chamadas || [];
      db.chamadas.push({
        id: uid(),
        criado: Date.now(),
        data: addDays(today(), -d),
        ano: 'ef6',
        turma: t,
        turno: 'Manhã',
        materiaId: '',
        presencas: pr,
        por: st.user.nome
      });
    })
  );
  const Q = (m, ano, dif, en, alts, c) =>
    (db.questoes = db.questoes || []).push({
      id: uid(),
      criado: Date.now(),
      por: st.user.nome,
      materiaId: m,
      ano,
      dificuldade: dif,
      enunciado: en,
      alternativas: alts,
      correta: c
    });
  Q(mat, 'ef6', 'facil', 'Quanto é 7 × 8?', ['54', '56', '58', '64'], 1);
  const QD = (m, ano, dif, en, linhas, resp) =>
    (db.questoes = db.questoes || []).push({
      id: uid(),
      criado: Date.now(),
      por: st.user.nome,
      materiaId: m,
      ano,
      dificuldade: dif,
      enunciado: en,
      tipo: 'dissertativa',
      linhas,
      resposta: resp,
      alternativas: [],
      correta: -1
    });
  QD(
    por,
    'ef6',
    'medio',
    'Escreva um pequeno texto contando como foram suas últimas férias.',
    8,
    'Texto com começo, meio e fim; uso correto de pontuação e parágrafos.'
  );
  QD(
    cie,
    'ef6',
    'medio',
    'Explique com suas palavras a importância da água para os seres vivos.',
    5,
    'Citar hidratação, funcionamento do corpo, fotossíntese das plantas e higiene.'
  );
  Q(mat, 'ef6', 'facil', 'Qual é o resultado de 144 ÷ 12?', ['10', '11', '12', '14'], 2);
  Q(
    mat,
    'ef6',
    'medio',
    'Um terreno retangular mede 12 m por 8 m. Qual é a sua área?',
    ['20 m²', '40 m²', '96 m²', '104 m²'],
    2
  );
  Q(mat, 'ef6', 'medio', 'Qual fração é equivalente a 3/4?', ['6/8', '4/6', '9/16', '3/8'], 0);
  Q(mat, 'ef6', 'dificil', 'Se 3x + 5 = 20, qual é o valor de x?', ['3', '5', '7', '15'], 1);
  Q(mat, 'ef6', 'dificil', 'Qual é o mínimo múltiplo comum (MMC) entre 6 e 8?', ['12', '16', '24', '48'], 2);
  Q(por, 'ef6', 'facil', 'Qual palavra é um substantivo?', ['Correr', 'Bonito', 'Casa', 'Rapidamente'], 2);
  Q(por, 'ef6', 'facil', 'Qual é o plural de "cidadão"?', ['Cidadões', 'Cidadãos', 'Cidadães', 'Cidadãoes'], 1);
  Q(
    por,
    'ef6',
    'medio',
    'Na frase "O menino comeu a maçã", qual é o sujeito?',
    ['A maçã', 'Comeu', 'O menino', 'Menino comeu'],
    2
  );
  Q(por, 'ef6', 'medio', 'Qual palavra está escrita corretamente?', ['Excessão', 'Exceção', 'Esceção', 'Exseção'], 1);
  Q(
    por,
    'ef6',
    'dificil',
    'Qual figura de linguagem há em "Seus olhos são duas estrelas"?',
    ['Metáfora', 'Hipérbole', 'Ironia', 'Pleonasmo'],
    0
  );
  Q(
    cie,
    'ef6',
    'facil',
    'Qual planeta é conhecido como "planeta vermelho"?',
    ['Vênus', 'Júpiter', 'Marte', 'Saturno'],
    2
  );
  Q(
    cie,
    'ef6',
    'facil',
    'Qual gás as plantas absorvem na fotossíntese?',
    ['Oxigênio', 'Gás carbônico', 'Nitrogênio', 'Hélio'],
    1
  );
  Q(cie, 'ef6', 'medio', 'Qual é o maior órgão do corpo humano?', ['Fígado', 'Coração', 'Pele', 'Pulmão'], 2);
  Q(
    cie,
    'ef6',
    'medio',
    'A água ferve, ao nível do mar, a quantos graus Celsius?',
    ['50 °C', '90 °C', '100 °C', '120 °C'],
    2
  );
  Q(
    cie,
    'ef6',
    'dificil',
    'Qual é a menor unidade estrutural dos seres vivos?',
    ['Átomo', 'Célula', 'Tecido', 'Órgão'],
    1
  );
  save();
  render();
  toast('Dados de exemplo da escola carregados');
}
