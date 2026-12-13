/* ================= UTILITÁRIOS ================= */
const $ = id => document.getElementById(id);
const esc = s =>
  String(s ?? '').replace(
    /[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );
const money = v => (Number(v) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
function today() {
  const d = new Date();
  return iso(d);
}
function iso(d) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function parse(s) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}
function fdate(s) {
  if (!s) return '';
  const [y, m, d] = s.split('-');
  return `${d}/${m}/${y}`;
}
function fdateShort(s) {
  if (!s) return '';
  const [y, m, d] = s.split('-');
  return `${d}/${m}`;
}
function addMonths(s, n) {
  const d = parse(s);
  const day = d.getDate();
  const r = new Date(d.getFullYear(), d.getMonth() + Number(n), 1);
  const last = new Date(r.getFullYear(), r.getMonth() + 1, 0).getDate();
  r.setDate(Math.min(day, last));
  return iso(r);
}
function addDays(s, n) {
  const d = parse(s);
  d.setDate(d.getDate() + n);
  return iso(d);
}
function diffDays(a, b) {
  return Math.round((parse(b) - parse(a)) / 86400000);
}
const WD = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
function dayLabel(s) {
  const t = today();
  if (s === t) return 'Hoje';
  if (s === addDays(t, 1)) return 'Amanhã';
  if (s === addDays(t, -1)) return 'Ontem';
  return WD[parse(s).getDay()] + ', ' + fdate(s);
}
function initials(n) {
  return (n || '?')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(p => p[0])
    .join('')
    .toUpperCase();
}
function phoneDigits(p) {
  let d = (p || '').replace(/\D/g, '');
  if (d.length === 10 || d.length === 11) d = '55' + d;
  return d;
}
function waLink(phone, text) {
  return 'https://wa.me/' + phoneDigits(phone) + '?text=' + encodeURIComponent(text);
}
function cli(id) {
  return db.clientes.find(c => c.id === id);
}
function equip(c, eid) {
  return c && eid ? (c.equipamentos || []).find(e => e.id === eid) : null;
}
/* oficina: item do cliente pode ser veículo, motor ou cabeçote (avulsos, p/ retífica) */
const EQ_CAT = { veiculo: 'Veículo', motor: 'Motor', cabecote: 'Cabeçote' };
function eqCat(e) {
  if (!e) return 'veiculo';
  if (e.cat) return e.cat;
  return e.tipo === 'Motor avulso' ? 'motor' : e.tipo === 'Cabeçote avulso' ? 'cabecote' : 'veiculo';
}
function equipName(e) {
  if (!e) return '';
  const k = eqCat(e);
  if (k !== 'veiculo')
    return [[EQ_CAT[k], e.motor].filter(Boolean).join(' '), e.marca, e.nMotor ? 'nº ' + e.nMotor : '']
      .filter(Boolean)
      .join(' · ');
  if (ehOficina() || e.placa)
    return [[e.marca, e.modelo, e.ano].filter(Boolean).join(' ') || e.tipo, e.placa ? 'placa ' + e.placa : '']
      .filter(Boolean)
      .join(' · ');
  return [e.tipo, e.marca, e.btus ? e.btus + ' BTUs' : '', e.local ? '(' + e.local + ')' : '']
    .filter(Boolean)
    .join(' ');
}
function toast(m) {
  const t = $('toast');
  t.textContent = m;
  t.classList.add('on');
  clearTimeout(t._h);
  t._h = setTimeout(() => t.classList.remove('on'), 2200);
}
function askConfirm(msg, fn, label = 'Confirmar') {
  $('dlgmsg').textContent = msg;
  $('dlgok').textContent = label;
  $('dlgok').onclick = () => {
    dlgClose();
    fn();
  };
  $('dlg').style.display = 'grid';
}
function dlgClose() {
  $('dlg').style.display = 'none';
}
async function copyText(t) {
  try {
    await navigator.clipboard.writeText(t);
    toast('Copiado!');
  } catch (e) {
    const ta = document.createElement('textarea');
    ta.value = t;
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      toast('Copiado!');
    } catch (_) {
      toast('Não foi possível copiar');
    }
    ta.remove();
  }
}

const TIPOS_SERV = [
  'Limpeza / Higienização',
  'Manutenção preventiva',
  'Manutenção corretiva',
  'Instalação',
  'Desinstalação',
  'Carga de gás',
  'Troca de peça',
  'Visita técnica / Diagnóstico',
  'Outro'
];
/* motivos de atendimento pesquisáveis, por ramo */
const MOTIVOS = [
  [
    '💈 Barbearia',
    [
      'Corte de cabelo',
      'Corte masculino',
      'Corte infantil',
      'Corte degradê (fade)',
      'Corte na tesoura',
      'Corte na máquina',
      'Corte + barba',
      'Corte + barba + sobrancelha (combo)',
      'Barba',
      'Barba completa com toalha quente',
      'Aparar / modelar barba',
      'Barboterapia',
      'Pezinho / acabamento',
      'Sobrancelha',
      'Desenho / risco no cabelo',
      'Pigmentação de barba',
      'Pigmentação de cabelo',
      'Luzes / reflexo',
      'Platinado / nevou',
      'Coloração / tintura',
      'Relaxamento',
      'Progressiva / alisamento',
      'Selagem',
      'Hidratação capilar',
      'Lavagem',
      'Penteado',
      'Limpeza de pele',
      'Depilação de nariz / orelha (cera)',
      'Dia do noivo',
      'Retorno / ajuste do corte'
    ],
    'barbearia'
  ],
  [
    '💇 Salão / Estética',
    [
      'Corte feminino',
      'Escova',
      'Chapinha',
      'Coloração',
      'Mechas / luzes',
      'Hidratação',
      'Progressiva',
      'Penteado',
      'Manicure',
      'Pedicure',
      'Manicure + pedicure',
      'Alongamento de unhas',
      'Design de sobrancelha',
      'Depilação',
      'Maquiagem',
      'Limpeza de pele',
      'Massagem',
      'Extensão de cílios'
    ],
    'salao'
  ],
  ['❄️ Climatização', TIPOS_SERV.filter(t => t !== 'Outro'), 'refrigeracao'],
  [
    '🚗 Oficina mecânica',
    [
      'Revisão',
      'Troca de óleo e filtros',
      'Alinhamento e balanceamento',
      'Freios',
      'Suspensão',
      'Embreagem',
      'Diagnóstico / scanner',
      'Troca de pneus',
      'Bateria',
      'Elétrica automotiva',
      'Ar-condicionado automotivo',
      'Injeção eletrônica',
      'Arrefecimento / radiador',
      'Escapamento',
      'Funilaria e pintura',
      'Higienização interna',
      'Retífica de motor completa',
      'Retífica de cabeçote',
      'Plaina de cabeçote',
      'Retífica de virabrequim',
      'Brunimento / retífica de cilindros',
      'Encamisamento de cilindros',
      'Montagem de motor',
      'Teste de trinca / estanqueidade',
      'Assentamento de válvulas',
      'Troca de junta do cabeçote',
      'Diesel / bomba injetora',
      'Retífica parcial de motor',
      'Desmontagem e avaliação do motor',
      'Orçamento de retífica',
      'Lavagem / limpeza química de peças',
      'Desincrustação / jateamento de peças',
      'Medição / metrologia do motor',
      'Teste de trinca por magnaflux',
      'Solda / recuperação de cabeçote',
      'Recuperação de rosca (helicoil)',
      'Troca de guias de válvula',
      'Troca de sedes de válvula',
      'Retífica de válvulas',
      'Regulagem de válvulas',
      'Troca de retentores de válvula',
      'Retífica de bloco (face do bloco)',
      'Plaina de bloco',
      'Retífica de mancais (alinhamento / line boring)',
      'Retífica de bielas',
      'Troca de buchas de biela',
      'Polimento de virabrequim',
      'Balanceamento de virabrequim',
      'Balanceamento de conjunto (pistão / biela)',
      'Retífica de comando de válvulas',
      'Troca de bronzinas',
      'Troca de pistões e anéis',
      'Troca de camisas',
      'Troca de selos / buchas de comando',
      'Montagem de cabeçote',
      'Retífica de volante',
      'Instalação / troca de kit de motor',
      'Retífica de motor diesel',
      'Retífica de motor de moto',
      'Retífica de motor estacionário / gerador',
      'Retífica de motor de barco (náutico)',
      'Teste de compressão',
      'Teste de pressão de óleo',
      'Amaciamento / partida do motor',
      'Garantia / revisão pós-retífica',
      'Recondicionamento de turbina',
      'Bomba d’água / bomba de óleo (motor)'
    ],
    'oficina'
  ],
  [
    '⚡ Elétrica',
    [
      'Instalação elétrica',
      'Troca de tomadas / interruptores',
      'Instalação de chuveiro',
      'Instalação de luminárias',
      'Quadro de distribuição',
      'Disjuntor / curto-circuito',
      'Padrão de energia',
      'Aterramento',
      'Ventilador de teto',
      'Manutenção preventiva elétrica',
      'Laudo / vistoria elétrica'
    ],
    'eletrica'
  ],
  [
    '🚰 Hidráulica',
    [
      'Vazamento',
      'Desentupimento',
      'Instalação de torneira / misturador',
      'Troca de registro',
      'Caixa d’água (instalação / limpeza)',
      'Instalação de vaso / descarga',
      'Aquecedor',
      'Bomba d’água',
      'Caça-vazamento',
      'Instalação de filtro'
    ],
    'hidraulica'
  ],
  [
    '💻 Informática',
    [
      'Formatação',
      'Manutenção preventiva / limpeza',
      'Troca de tela',
      'Troca de bateria',
      'Upgrade (SSD / memória)',
      'Remoção de vírus',
      'Recuperação de dados',
      'Instalação de programas',
      'Configuração de rede / Wi-Fi',
      'Instalação de impressora',
      'Diagnóstico / orçamento',
      'Troca de teclado'
    ],
    'informatica'
  ],
  [
    '📡 Internet / Telecom',
    [
      'Instalação de internet',
      'Visita técnica',
      'Sem conexão',
      'Internet lenta',
      'Troca de roteador / ONU',
      'Mudança de endereço',
      'Reparo de fibra',
      'Configuração de Wi-Fi',
      'Cancelamento',
      'Upgrade de plano'
    ],
    'telecom'
  ],
  [
    '🧽 Limpeza',
    [
      'Limpeza residencial',
      'Limpeza pós-obra',
      'Limpeza comercial',
      'Faxina',
      'Limpeza de estofados',
      'Limpeza de tapetes',
      'Limpeza de vidros',
      'Higienização de colchão',
      'Limpeza de caixa d’água'
    ],
    'limpeza'
  ],
  [
    '🐾 Pet shop',
    [
      'Banho',
      'Tosa',
      'Banho e tosa',
      'Tosa higiênica',
      'Hidratação de pelos',
      'Corte de unhas',
      'Limpeza de ouvidos',
      'Escovação de dentes',
      'Consulta veterinária',
      'Vacinação',
      'Leva e traz'
    ],
    'pet'
  ],
  [
    '🩺 Saúde / Clínica',
    [
      'Consulta',
      'Retorno',
      'Avaliação',
      'Exame',
      'Procedimento',
      'Sessão de fisioterapia',
      'Sessão de terapia',
      'Curativo',
      'Aplicação de medicação'
    ],
    'saude'
  ],
  [
    '🏋️ Academia',
    [
      'Matrícula',
      'Aula experimental',
      'Avaliação física',
      'Reavaliação física',
      'Bioimpedância',
      'Montagem de treino',
      'Treino com personal trainer',
      'Musculação',
      'Treino funcional',
      'Spinning / bike',
      'Pilates',
      'Yoga',
      'Dança / zumba',
      'Lutas (muay thai, boxe, jiu-jitsu)',
      'Natação / hidroginástica',
      'Alongamento',
      'Consulta nutricional',
      'Renovação de plano'
    ],
    'academia'
  ],
  ['📋 Geral', ['Atendimento', 'Avaliação / orçamento', 'Retorno', 'Visita técnica', 'Outro'], '']
];
/* ---- cadastro de motivos de atendimento (db.config.motivos) ---- */
/* somente os motivos cadastrados pela empresa selecionada */
function motivosCad() {
  if (!empAtual) return [];
  const l = Array.isArray(db.config.motivos) ? db.config.motivos : [];
  return l.filter(m => m && m.nome && (!m.empresaId || m.empresaId === empAtual));
}
const novoMotivo = d =>
  Object.assign(
    {
      id: uid(),
      grupo: '',
      duracao: 0,
      valor: 0,
      ativo: true,
      criado: Date.now(),
      empresaId: empAtual,
      por: (st.user && st.user.nome) || ''
    },
    d
  );
const podeMotivos = () => pode('agenda') || pode('servicos');
const motivoPorNome = n => motivosCad().find(m => semAcento(m.nome) === semAcento((n || '').trim()));
function motivosTodos() {
  if (!recOn('motivos')) {
    const l = [];
    [...(db.agendamentos || []), ...(db.servicos || [])].forEach(x => {
      const t = (x.tipo || '').trim();
      if (t && !l.some(o => semAcento(o.m) === semAcento(t))) l.push({ m: t, g: 'Já usados' });
    });
    return l.sort((a, b) => a.m.localeCompare(b.m));
  }
  return motivosCad()
    .filter(m => m.ativo !== false)
    .slice()
    .sort((a, b) => !a.grupo - !b.grupo || (a.grupo || '').localeCompare(b.grupo || '') || a.nome.localeCompare(b.nome))
    .map(m => ({ m: m.nome, g: m.grupo || 'Outros', id: m.id }));
}
function abrirMotivos() {
  if (!recGuard('motivos')) return;
  const q = st.q.motivos || '',
    all = motivosCad(),
    l = all
      .filter(m => match(q, m.nome, m.grupo))
      .sort(
        (a, b) => !a.grupo - !b.grupo || (a.grupo || '').localeCompare(b.grupo || '') || a.nome.localeCompare(b.nome)
      );
  const grupos = [...new Set(l.map(m => m.grupo || ''))];
  openSheet(
    'Motivos de atendimento',
    `<div class="osorig" style="margin-top:0">🏢 ${esc(emp() ? emp().nome : '')} · ${all.length} motivo${all.length === 1 ? '' : 's'} cadastrado${all.length === 1 ? '' : 's'}</div>
  <div class="hint" style="margin:0 2px 10px">Somente os motivos cadastrados por esta empresa aparecem na busca do <b>agendamento</b> e do <b>serviço</b>. Você pode definir uma duração e um valor sugeridos para cada um.</div>
  ${podeMotivos() ? `<button class="btn w" style="margin-bottom:10px" onclick="formMotivo()">${ic('plus')}Novo motivo</button>` : ''}
  ${all.length ? `<input class="search" id="mtQ" placeholder="Buscar motivo ou grupo" value="${esc(q)}" oninput="st.q.motivos=this.value;clearTimeout(window._mq);window._mq=setTimeout(()=>{abrirMotivos();const s=$('mtQ');s.focus();s.setSelectionRange(s.value.length,s.value.length)},250)">` : ''}
  ${
    all.length
      ? l.length
        ? grupos
            .map(
              g =>
                `<div class="dgroup">${esc(g || 'Sem grupo')} · ${l.filter(m => (m.grupo || '') === g).length}</div>` +
                l
                  .filter(m => (m.grupo || '') === g)
                  .map(
                    m =>
                      `<div class="item ${m.ativo === false ? 'cancel' : ''}" onclick="${podeMotivos() ? `formMotivo('${m.id}')` : ''}"><div class="b"><div class="t">${esc(m.nome)}${m.ativo === false ? ' <span class="tag">inativo</span>' : ''}</div>${m.duracao || m.valor ? `<div class="s">${[m.duracao ? '⏱ ' + fmtMin(m.duracao) : '', m.valor ? money(m.valor) : ''].filter(Boolean).join(' · ')}</div>` : ''}</div></div>`
                  )
                  .join('')
            )
            .join('')
        : '<div class="cpvazio">Nenhum motivo encontrado.</div>'
      : `<div class="card" style="text-align:center"><div style="font-size:30px">📋</div><b>Nenhum motivo cadastrado</b><div class="hint" style="margin:6px 0 0">Cadastre os seus ou importe uma lista pronta:</div></div>`
  }
  ${
    podeMotivos()
      ? (() => {
          const sg = (segInfo(emp()) || {}).k,
            ord = MOTIVOS.map((x, i) => i).sort((a, b) => (MOTIVOS[b][2] === sg) - (MOTIVOS[a][2] === sg)),
            rec = ord.filter(i => sg && MOTIVOS[i][2] === sg);
          const bt = i =>
            `<button class="btn ${rec.includes(i) ? '' : 'sec'}" onclick="importarMotivos(${i})">${MOTIVOS[i][0]} (${MOTIVOS[i][1].length})</button>`;
          return `<div class="dgroup">Importar motivos sugeridos</div>${rec.length ? `<div class="hint" style="margin:0 2px 6px">⭐ Recomendado para o ramo <b>${esc(segInfo(emp()).nome)}</b>:</div><div class="btns">${rec.map(bt).join('')}</div>${ehOficina() ? '' : '<div class="hint" style="margin:8px 2px 6px">Outros ramos:</div>'}` : ''}${
            ehOficina() && rec.length
              ? ''
              : `<div class="btns" style="flex-wrap:wrap">${ord
                  .filter(i => !rec.includes(i))
                  .map(bt)
                  .join('')}</div>`
          }`;
        })()
      : ''
  }`
  );
}
function formMotivo(id) {
  if (!podeMotivos()) {
    toast('Você não tem permissão para isso');
    return;
  }
  const m = id ? motivosCad().find(x => x.id === id) : { ativo: true, grupo: st.f.mtGrupo || '' };
  if (!m) return;
  const gs = [...new Set([...motivosCad().map(x => x.grupo), ...MOTIVOS.map(x => x[0])].filter(Boolean))];
  openSheet(
    id ? 'Editar motivo' : 'Novo motivo',
    `
  <label style="margin-top:0">Nome do motivo *</label><input class="in" id="mtNome" value="${esc(m.nome)}" placeholder="Ex: Corte de cabelo">
  <label>Grupo</label><input class="in" id="mtGrupo" list="mtGrupos" value="${esc(m.grupo)}" placeholder="Ex: 💈 Barbearia"><datalist id="mtGrupos">${gs.map(g => `<option value="${esc(g)}">`).join('')}</datalist>
  <div class="row"><div><label>Duração sugerida</label><select class="in" id="mtDur"><option value="">—</option>${[
    [15, '15 min'],
    [20, '20 min'],
    [40, '40 min'],
    [45, '45 min'],
    ...DUR_AG
  ]
    .sort((a, b) => a[0] - b[0])
    .map(([v, l]) => `<option value="${v}" ${+m.duracao === v ? 'selected' : ''}>${l}</option>`)
    .join('')}</select></div>
  <div><label>Valor sugerido (R$)</label><input class="in" id="mtValor" inputmode="decimal" value="${m.valor ? moneyIn(m.valor) : ''}" placeholder="Opcional"></div></div>
  ${id ? `<label class="check"><input type="checkbox" id="mtAtivo" ${m.ativo !== false ? 'checked' : ''}> Ativo (aparece na busca)</label>` : ''}
  <div class="btns"><button class="btn full" onclick="saveMotivo('${id || ''}')">${ic('check')}Salvar motivo</button>${id ? `<button class="btn ghost full" onclick="delMotivo('${id}')">${ic('trash')}Excluir</button>` : ''}<button class="btn sec full" onclick="abrirMotivos()">Voltar</button></div>`
  );
  setTimeout(() => $('mtNome')?.focus(), 250);
}
function saveMotivo(id) {
  if (!formEmpOk()) return;
  const d = {
    nome: val('mtNome'),
    grupo: val('mtGrupo'),
    duracao: +val('mtDur') || 0,
    valor: nv(val('mtValor')) || 0,
    ativo: $('mtAtivo') ? $('mtAtivo').checked : true
  };
  if (!d.nome) {
    toast('Informe o nome do motivo');
    return;
  }
  if (motivosCad().some(x => x.id !== id && semAcento(x.nome) === semAcento(d.nome))) {
    toast('Já existe um motivo com este nome');
    return;
  }
  db.config.motivos = motivosCad();
  if (id)
    Object.assign(
      db.config.motivos.find(x => x.id === id),
      d
    );
  else db.config.motivos.push(novoMotivo(d));
  st.f.mtGrupo = d.grupo;
  save();
  abrirMotivos();
  toast('Motivo salvo');
}
function delMotivo(id) {
  askConfirm(
    'Excluir este motivo? Agendamentos e serviços já registrados mantêm o texto.',
    () => {
      db.config.motivos = motivosCad().filter(x => x.id !== id);
      save();
      abrirMotivos();
      toast('Motivo excluído');
    },
    'Excluir'
  );
}
function importarMotivos(i) {
  const [g, it] = MOTIVOS[i];
  db.config.motivos = motivosCad();
  let n = 0;
  it.forEach(nome => {
    if (!motivoPorNome(nome)) {
      db.config.motivos.push(novoMotivo({ nome, grupo: g }));
      n++;
    }
  });
  save();
  abrirMotivos();
  toast(n ? `${n} motivo(s) importado(s) de ${g}` : 'Esses motivos já estavam cadastrados');
}
function mtAddRapido(id, nome) {
  if (!formEmpOk()) return;
  nome = (nome || '').trim();
  if (!nome) return;
  if (!podeMotivos()) {
    toast('Você não tem permissão para cadastrar motivos');
    return;
  }
  db.config.motivos = motivosCad();
  if (!motivoPorNome(nome)) db.config.motivos.push(novoMotivo({ nome }));
  save();
  mvEscolher(id, nome);
  toast(`Motivo “${nome}” cadastrado`);
}
/* motivo informado precisa estar cadastrado (ou ser o mesmo já salvo no registro) */
function motivoOk(id, orig) {
  const v = val(id);
  if (!v) return 'Informe o motivo do atendimento';
  if (!recOn('motivos')) return '';
  const m = motivoPorNome(v);
  if (m && m.ativo !== false) {
    $(id).value = m.nome;
    return '';
  }
  if (orig && semAcento(orig) === semAcento(v)) return '';
  return `O motivo “${v}” não está cadastrado. Escolha um da lista ou toque em ➕ Cadastrar.`;
}
function motivoPicker(id, v) {
  return `<div class="cpick" data-orig="${esc(v || '')}"><div class="cpin"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
  <input class="in" id="${id}" value="${esc(v || '')}" placeholder="Digite para buscar (ex: corte, barba, limpeza…)" autocomplete="off" autocorrect="off" spellcheck="false" oninput="mvFiltro('${id}')" onfocus="this.select();mvFiltro('${id}',1)" onblur="setTimeout(()=>{const l=$('${id}_l');if(l)l.style.display='none'},200)" onkeydown="if(event.key==='Enter'){event.preventDefault();const f=$('${id}_l').querySelector('.cpit');if(f)f.dispatchEvent(new MouseEvent('mousedown'))}">
  <button type="button" class="cpx" style="display:grid" onmousedown="event.preventDefault()" onclick="$('${id}').value='';$('${id}').focus();mvFiltro('${id}',1)" aria-label="Limpar">×</button></div><div class="cplist" id="${id}_l"></div></div>`;
}
function mvFiltro(id, tudo) {
  const inp = $(id),
    l = $(id + '_l');
  if (!inp || !l) return;
  const q = tudo ? '' : inp.value,
    nq = semAcento(q.trim()),
    ts = nq.split(/\s+/).filter(Boolean);
  const tds = motivosTodos();
  if (recOn('motivos') && !motivosCad().length && !q.trim()) {
    l.innerHTML = `<div class="cpvazio">Nenhum motivo cadastrado ainda.<br>Digite o nome para cadastrar ou toque em <b>📋 Motivos</b> na Agenda para importar uma lista pronta (barbearia, climatização…).</div>`;
    l.style.display = 'block';
    return;
  }
  let r = tds.filter(o => ts.every(t => semAcento(o.m).includes(t)));
  if (!r.length) r = tds.filter(o => ts.every(t => semAcento(o.m + ' ' + o.g).includes(t)));
  if (ts.length)
    r.sort((a, b) => (semAcento(b.m).startsWith(ts[0]) ? 1 : 0) - (semAcento(a.m).startsWith(ts[0]) ? 1 : 0));
  const hl = m => {
    if (!ts.length) return esc(m);
    let h = esc(m);
    const sa = semAcento(m);
    const t = ts[0],
      i = sa.indexOf(t);
    return i < 0 ? h : esc(m.slice(0, i)) + '<b>' + esc(m.slice(i, i + t.length)) + '</b>' + esc(m.slice(i + t.length));
  };
  let h = '',
    g = '';
  r.slice(0, 60).forEach(o => {
    if (!ts.length && o.g !== g) {
      g = o.g;
      h += `<div class="cpvazio" style="font-weight:700;padding:7px 12px 3px">${g}</div>`;
    }
    h += `<div class="cpit" onmousedown="event.preventDefault();mvEscolher('${id}',this.dataset.m)" data-m="${esc(o.m)}">${hl(o.m)}${ts.length ? ` <span class="hint" style="margin:0;font-size:11px">${o.g}</span>` : ''}</div>`;
  });
  const exato = r.some(o => semAcento(o.m) === nq);
  if (q.trim() && !exato && !recOn('motivos'))
    h += `<div class="cpit cpnovo" onmousedown="event.preventDefault();mvEscolher('${id}',this.dataset.m)" data-m="${esc(q.trim())}">✔ Usar “${esc(q.trim())}”</div>`;
  else if (q.trim() && !exato && podeMotivos())
    h += `<div class="cpit cpnovo" onmousedown="event.preventDefault();mtAddRapido('${id}',this.dataset.m)" data-m="${esc(q.trim())}">➕ Cadastrar motivo “${esc(q.trim())}”</div>`;
  if (!h)
    h = `<div class="cpvazio">${recOn('motivos') ? 'Nenhum motivo encontrado.' : 'Digite o motivo do atendimento.'}</div>`;
  l.innerHTML = h;
  l.style.display = 'block';
}
function mvEscolher(id, m) {
  $(id).value = m;
  $(id + '_l').style.display = 'none';
  $(id).blur();
  const mo = motivoPorNome(m);
  if (!mo) return;
  if (id === 'aTipo' && mo.duracao && $('aDur')) {
    const s = $('aDur');
    if (![...s.options].some(o => +o.value === mo.duracao))
      s.insertAdjacentHTML('beforeend', `<option value="${mo.duracao}">${fmtMin(mo.duracao)}</option>`);
    s.value = String(mo.duracao);
    aConflUi();
  }
  if (id === 'sTipo' && mo.valor && $('sValor') && !nv($('sValor').value)) {
    $('sValor').value = moneyIn(mo.valor);
    $('sValor').dispatchEvent(new Event('input'));
  }
}
const TIPOS_SERV_OF = MOTIVOS.find(x => x[2] === 'oficina')[1].concat('Outro');
const tiposServ = () => (ehOficina() ? TIPOS_SERV_OF : TIPOS_SERV);
const servPadrao = () => (ehOficina() ? 'Revisão' : 'Manutenção preventiva');
const TIPOS_EQ_OF = [
  'Carro',
  'Moto',
  'Caminhonete / SUV',
  'Utilitário / Van',
  'Caminhão',
  'Ônibus / Micro-ônibus',
  'Máquina / Trator',
  'Motor estacionário / gerador',
  'Barco / motor náutico',
  'Outro'
];
const COMBUST = ['Flex', 'Gasolina', 'Etanol', 'Diesel', 'GNV', 'Elétrico', 'Híbrido'];
/* tipo antigo que saiu da lista continua aparecendo no equipamento que já o usa */
const tiposEq = cur => {
  const l = ehOficina() ? TIPOS_EQ_OF : TIPOS_EQ;
  return cur && !l.includes(cur) ? l.concat(cur) : l;
};
function fmtPlaca(v) {
  v = String(v || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 7);
  return v.length > 3 ? v.slice(0, 3) + '-' + v.slice(3) : v;
}
const MODELOS_ITENS_OF = [
  ['Revisão completa', 250],
  ['Troca de óleo e filtro (mão de obra)', 60],
  ['Alinhamento', 80],
  ['Balanceamento (4 rodas)', 80],
  ['Troca de pastilhas de freio (eixo)', 120],
  ['Diagnóstico com scanner', 100],
  ['Troca de correia dentada', 350],
  ['Troca de amortecedores (par)', 200],
  ['Troca de embreagem', 450],
  ['Higienização do ar-condicionado', 150],
  ['Retífica de cabeçote (plaina + válvulas)', 450],
  ['Plaina de cabeçote', 150],
  ['Retífica de virabrequim', 350],
  ['Brunimento de cilindros', 250],
  ['Retífica de cilindros', 400],
  ['Encamisamento (por cilindro)', 180],
  ['Montagem de motor', 800],
  ['Teste de trinca / estanqueidade', 120],
  ['Embuchamento de bielas', 160],
  ['Lavagem química do bloco', 120]
];
const modelosItens = () => (ehOficina() ? MODELOS_ITENS_OF : MODELOS_ITENS);
const TIPOS_EQ = [
  'Split On / Off',
  'Split Inverter',
  'Piso-Teto',
  'Cassete',
  'Janela',
  'Portátil',
  'Multi-Split',
  'VRF',
  'Outro'
];
const MODELOS_ITENS = [
  ['Limpeza split até 12.000 BTUs', 180],
  ['Limpeza split 18.000 a 24.000 BTUs', 250],
  ['Instalação split até 12.000 BTUs', 550],
  ['Instalação split 18.000 a 24.000 BTUs', 750],
  ['Carga de gás R-410A', 350],
  ['Carga de gás R-22', 300],
  ['Troca de capacitor', 150],
  ['Metro de tubulação de cobre', 90],
  ['Visita técnica / Diagnóstico', 100],
  ['Desinstalação', 200]
];
