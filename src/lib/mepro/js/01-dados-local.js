/* ================= BANCO DE DADOS LOCAL ================= */
const KEY = 'climapro_db_v1';
let storageOk = true;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
// Estrutura: root = {versao:2, usuarios:[], empresas:[{id,nome,tipoDoc,cnpj,cpf,proprietario,endereco,cidade,telefone,email}], dados:{empresaId:{clientes,orcamentos,servicos,agendamentos,config}}}
// Perfis: master (fixo) · proprietario (tudo na própria empresa) · funcionario (permissões escolhidas)
const PERMS = [
  ['clientes', 'Cadastrar e editar clientes e equipamentos'],
  ['orcamentos', 'Criar e editar orçamentos'],
  ['agenda', 'Criar e editar agendamentos'],
  ['servicos', 'Registrar serviços e ajustar manutenções'],
  ['produtos', 'Cadastrar e editar produtos'],
  ['financeiro', 'Ver faturamento, totais e marcar como pago'],
  ['excluir', 'Excluir registros']
];
const PERMS_PADRAO = {
  clientes: true,
  orcamentos: true,
  agenda: true,
  servicos: true,
  financeiro: false,
  excluir: false
};
const PERFIS = { master: 'Administrador master', proprietario: 'Proprietário', funcionario: 'Funcionário' };
function normUser(u) {
  if (!u.perfil) {
    u.perfil = 'funcionario';
    u.perms = u.perms || Object.fromEntries(PERMS.map(([k]) => [k, true]));
  }
  if (!u.perms) u.perms = Object.assign({}, PERMS_PADRAO);
  return u;
}
function emptyEmpData() {
  return {
    clientes: [],
    orcamentos: [],
    servicos: [],
    agendamentos: [],
    despesas: [],
    questoes: [],
    provas: [],
    produtos: [],
    vendas: [],
    maoobra: [],
    alunos: [],
    chamadas: [],
    mensalidades: [],
    treinos: [],
    fretes: [],
    frota: [],
    motoristas: [],
    manutfrota: [],
    config: { intervaloPadrao: 6, seqOrc: 1, tecnico: '' }
  };
}
function emptyRoot() {
  return { versao: 2, usuarios: [], empresas: [], dados: {} };
}
function normEmp(d) {
  d = Object.assign(emptyEmpData(), d || {});
  d.config = Object.assign(emptyEmpData().config, d.config || {});
  return d;
}
function migrate(d) {
  if (!d) return emptyRoot();
  if (d.versao === 2) {
    const r = Object.assign(emptyRoot(), d);
    r.empresas.forEach(e => (r.dados[e.id] = normEmp(r.dados[e.id])));
    r.usuarios.forEach(normUser);
    return r;
  }
  const r = emptyRoot(),
    c = d.config || {}; // formato antigo (uma empresa só)
  if (
    (d.clientes && d.clientes.length) ||
    (d.servicos && d.servicos.length) ||
    c.empresa ||
    (d.usuarios && d.usuarios.length)
  ) {
    const id = uid();
    r.empresas.push({
      id,
      nome: c.empresa || 'Minha Empresa',
      telefone: c.telefone || '',
      cnpj: '',
      proprietario: '',
      endereco: '',
      cidade: '',
      email: '',
      criado: Date.now()
    });
    r.dados[id] = normEmp({
      clientes: d.clientes,
      orcamentos: d.orcamentos,
      servicos: d.servicos,
      agendamentos: d.agendamentos,
      config: { intervaloPadrao: c.intervaloPadrao || 6, seqOrc: c.seqOrc || 1, tecnico: c.tecnico || '' }
    });
    r.usuarios = (d.usuarios || []).map(u => normUser(Object.assign(u, { empresaId: u.empresaId || id })));
  }
  return r;
}
let root = emptyRoot(); // preenchido pela nuvem
function dadosLocais() {
  try {
    const s = localStorage.getItem(KEY);
    const r = s ? migrate(JSON.parse(s)) : null;
    return r && r.empresas.length ? r : null;
  } catch (e) {
    return null;
  }
}
let empAtual = null,
  db = emptyEmpData(); // db = dados da empresa selecionada
function emp() {
  return (
    root.empresas.find(e => e.id === empAtual) || {
      nome: '',
      telefone: '',
      cnpj: '',
      endereco: '',
      cidade: '',
      proprietario: ''
    }
  );
}
function setEmpresa(id) {
  if (!id || !root.empresas.some(e => e.id === id)) {
    empAtual = null;
    db = emptyEmpData();
    ouvirEmpresa(null);
    return false;
  }
  empAtual = id;
  if (!root.dados[id]) root.dados[id] = emptyEmpData();
  db = root.dados[id];
  sincronizarAcesso();
  try {
    localStorage.setItem('climapro_emp', id);
  } catch (e) {}
  return true;
}
function resetEmpData() {
  const iv = db.config.intervaloPadrao;
  root.dados[empAtual] = emptyEmpData();
  db = root.dados[empAtual];
  db.config.intervaloPadrao = iv;
}

function empNome(id) {
  const e = root.empresas.find(x => x.id === id);
  return e ? e.nome : '(sem empresa)';
}
function fmtCnpj(v) {
  const d = (v || '').replace(/\D/g, '').slice(0, 14);
  return d
    .replace(/^(\d{2})(\d)/, '$1.$2')
    .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1/$2')
    .replace(/(\d{4})(\d)/, '$1-$2');
}
function fmtCpf(v) {
  const d = (v || '').replace(/\D/g, '').slice(0, 11);
  return d
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
}
function cpfValido(v) {
  const c = (v || '').replace(/\D/g, '');
  if (c.length !== 11 || /^(\d)\1+$/.test(c)) return false;
  const dv = n => {
    let sm = 0;
    for (let i = 0; i < n; i++) sm += c[i] * (n + 1 - i);
    const r = (sm * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return dv(9) == c[9] && dv(10) == c[10];
}
// documento da empresa: CNPJ ou, enquanto não tiver, CPF do proprietário
function docEmp(e) {
  return e.tipoDoc === 'cpf'
    ? e.cpf
      ? { tipo: 'CPF', num: e.cpf }
      : null
    : e.cnpj
      ? { tipo: 'CNPJ', num: e.cnpj }
      : null;
}
function docTxt(e) {
  const d = docEmp(e);
  return d ? d.tipo + ' ' + d.num : '';
}
function cnpjValido(v) {
  const c = (v || '').replace(/\D/g, '');
  if (c.length !== 14 || /^(\d)\1+$/.test(c)) return false;
  const dv = n => {
    let sm = 0,
      w = n - 7;
    for (let i = 0; i < n; i++) {
      sm += c[i] * w--;
      if (w < 2) w = 9;
    }
    const r = sm % 11;
    return r < 2 ? 0 : 11 - r;
  };
  return dv(12) == c[12] && dv(13) == c[13];
}
