/* ================= LOGIN E USUÁRIOS ================= */
// Usuário master fixo (conta já criada no Firebase Auth; senha NÃO fica no código)
const MASTER = { id: 'master', usuario: 'EzioAdm', nome: 'EzioAdm' };
// A tela de login, a espera entre tentativas e a sessão única ficam em src/lib/auth (Svelte).
function userFromSess(s) {
  if (!s) return null;
  if (s.id === 'master' || (st.user && st.user.master && s.id === st.user.id)) {
    if (!(st.user && st.user.master)) return null;
    if (st.user.principal) return st.user;
    const m = root.usuarios.find(x => x.id === s.id);
    return m && m.ativo !== false && m.perfil === 'master' ? st.user : null;
  }
  const u = root.usuarios.find(x => x.id === s.id && x.ativo !== false);
  return u && root.empresas.some(e => e.id === u.empresaId)
    ? {
        id: u.id,
        nome: u.nome,
        usuario: u.usuario,
        empresaId: u.empresaId,
        master: false,
        perfil: u.perfil,
        perms: Object.assign({}, u.perms)
      }
    : null;
}
function msgErro(e) {
  const c = (e && e.code) || '';
  if (
    [
      'auth/invalid-credential',
      'auth/invalid-login-credentials',
      'auth/user-not-found',
      'auth/wrong-password',
      'auth/invalid-email',
      'auth/user-disabled'
    ].includes(c)
  )
    return 'Usuário ou senha incorretos.';
  if (c === 'auth/network-request-failed' || c === 'unavailable') return 'Sem conexão com a internet. Tente novamente.';
  if (c === 'auth/too-many-requests') return 'Muitas tentativas. Aguarde 5 min para tentar de novo.';
  if (c === 'auth/email-already-in-use') return 'Esse nome de usuário já existe.';
  if (c === 'auth/weak-password') return 'Senha fraca: use pelo menos 6 caracteres.';
  if (c === 'permission-denied') return 'Sem permissão para esta operação.';
  return 'Erro: ' + ((e && e.message) || c || 'desconhecido');
}
function logout() {
  askConfirm(
    'Sair da sua conta neste aparelho?',
    () => {
      pararTudo();
      st.user = null;
      MEPRO.sair('');
    },
    'Sair'
  );
}
function escolherEmpresaInicial() {
  if (!st.user) return;
  if (!st.user.master) {
    setEmpresa(st.user.empresaId);
    return;
  }
  if (empAtual && root.empresas.some(e => e.id === empAtual)) return;
  let last = null;
  try {
    last = localStorage.getItem('climapro_emp');
  } catch (e) {}
  if (!setEmpresa(last) && root.empresas.length)
    setEmpresa(root.empresas.slice().sort((a, b) => a.nome.localeCompare(b.nome))[0].id);
}
function isMaster() {
  return !!(st.user && st.user.master);
}
function isProp() {
  return !!(st.user && st.user.perfil === 'proprietario');
}
function isGestor() {
  return isMaster() || isProp();
}
function pode(p) {
  if (!st.user) return false;
  if (isGestor()) return true;
  return !!(st.user.perms && st.user.perms[p]);
}
function soMaster() {
  if (isMaster()) return true;
  toast('Apenas o administrador master pode fazer isso');
  return false;
}
function soGestor() {
  if (isGestor()) return true;
  toast('Apenas o master ou o proprietário da empresa podem fazer isso');
  return false;
}
function podeGerir(u) {
  return isMaster() || (isProp() && u && u.empresaId === st.user.empresaId);
}
function perfilTag(u) {
  return u.perfil === 'master'
    ? '<span class="tag pri">Master</span>'
    : u.perfil === 'proprietario'
      ? '<span class="tag pri">Proprietário</span>'
      : '<span class="tag">Funcionário</span>';
}
const EYE =
  '<svg viewBox="0 0 24 24"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';

let usuFiltroEmp = '';
function itemUsuario(u) {
  return `<div class="item" onclick="formUsuario('${u.id}')">${avatar(u.nome, u.foto)}<div class="b"><div class="t">${esc(u.nome)}${u.id === st.user.id ? ' (você)' : ''}</div><div class="s">login: ${esc(u.usuario)}</div><div class="s">${u.ultimoAcesso ? 'Último acesso ' + new Date(u.ultimoAcesso).toLocaleDateString('pt-BR') : 'Nunca acessou'}</div></div><div class="r">${perfilTag(u)}<br>${u.ativo === false ? '<span class="tag bad">Inativo</span>' : ''}</div></div>`;
}
const ORD_PERFIL = { master: -1, proprietario: 0, funcionario: 1 };
const ordUsu = (a, b) => (ORD_PERFIL[a.perfil] ?? 2) - (ORD_PERFIL[b.perfil] ?? 2) || a.nome.localeCompare(b.nome);
function gerenciarUsuarios(fEmp) {
  if (!soGestor()) return;
  const M = isMaster();
  if (fEmp !== undefined) usuFiltroEmp = fEmp;
  let corpo;
  if (M) {
    // master: separado por empresa
    const emps = root.empresas.slice().sort((a, b) => a.nome.localeCompare(b.nome));
    if (usuFiltroEmp && !emps.some(e => e.id === usuFiltroEmp)) usuFiltroEmp = '';
    const grupos = emps.map(e => ({
      id: e.id,
      nome: e.nome,
      l: root.usuarios.filter(u => u.empresaId === e.id).sort(ordUsu)
    }));
    const masters = root.usuarios.filter(u => u.perfil === 'master').sort(ordUsu);
    const orfaos = root.usuarios
      .filter(u => u.perfil !== 'master' && !emps.some(e => e.id === u.empresaId))
      .sort(ordUsu);
    if (orfaos.length) grupos.push({ id: '', nome: 'Sem empresa', l: orfaos, orf: true });
    grupos.unshift({ id: '', nome: 'Administradores master', l: masters, mst: true });
    const vis = usuFiltroEmp ? grupos.filter(g => g.id === usuFiltroEmp) : grupos;
    corpo = `<div class="ubar"><div class="av">${ic('users')}</div><div class="b"><b>${esc(st.user.nome)}</b><div class="hint" style="margin:0">Administrador master · todas as empresas</div></div><span class="tag pri">Master</span></div>
    ${emps.length > 1 ? `<label>Empresa</label><select class="in" id="usuEmp" onchange="gerenciarUsuarios(this.value)"><option value="">Todas as empresas (${root.usuarios.length} usuários)</option>${emps.map(e => `<option value="${e.id}" ${usuFiltroEmp === e.id ? 'selected' : ''}>${esc(e.nome)} (${root.usuarios.filter(u => u.empresaId === e.id).length})</option>`).join('')}</select>` : ''}
    ${vis
      .map(
        g => `<div class="usugrp"><h2 class="usuh">${ic('home')}<span style="flex:1">${esc(g.nome)}</span><span class="tag">${g.l.length} usuário${g.l.length === 1 ? '' : 's'}${!g.mst && !g.orf && limiteUsuarios(g.id).max ? ' · máx. ' + limiteUsuarios(g.id).max : ''}</span></h2>
      ${g.l.map(itemUsuario).join('') || `<div class="hint" style="margin:0 4px 8px">${g.mst ? 'Só o master principal (' + esc(MASTER.usuario) + '). Adicione outros administradores abaixo.' : 'Nenhum usuário nesta empresa.'}</div>`}
      ${g.mst ? `<button class="mutlink" style="margin:2px 4px 6px" onclick="formUsuario(null,'__master')">+ Novo usuário master</button>` : g.orf ? '' : `<button class="mutlink" style="margin:2px 4px 6px" onclick="formUsuario(null,'${g.id}')">+ Novo usuário em ${esc(g.nome)}</button>`}</div>`
      )
      .join('')}
    <button class="btn w" style="margin-top:6px" onclick="formUsuario(null,usuFiltroEmp||undefined)">${ic('plus')}Novo usuário</button>`;
  } else {
    // proprietário: somente a própria empresa
    const l = root.usuarios.filter(u => u.empresaId === st.user.empresaId).sort(ordUsu);
    corpo = `<div class="hint" style="margin:-4px 2px 10px">${esc(emp().nome)} · ${l.length} usuário${l.length === 1 ? '' : 's'}${limiteUsuTxt(st.user.empresaId) ? ' · ' + limiteUsuTxt(st.user.empresaId) : ''}</div>
    ${l.map(itemUsuario).join('') || '<div class="hint" style="margin:6px 4px 10px">Nenhum usuário criado ainda.</div>'}
    <button class="btn w" style="margin-top:6px" onclick="formUsuario()">${ic('plus')}Novo usuário</button>`;
  }
  openSheet(
    M ? 'Usuários por empresa' : 'Usuários da empresa',
    `${corpo}
  <div class="card" style="font-size:13px;color:var(--mut);margin-top:12px"><b style="color:var(--tx)">Perfis de acesso</b><br>
  • <b>Master:</b> acesso total a todas as empresas. Só um master pode criar outro master.<br>
  • <b>Proprietário:</b> acesso total apenas à própria empresa; cadastra e gerencia usuários dela.<br>
  • <b>Funcionário:</b> só a própria empresa, com as permissões marcadas no cadastro.</div>
  <button class="btn sec w" style="margin-top:4px" onclick="openSettings()">Voltar</button>`
  );
}
function formUsuario(id, empPre) {
  if (!soGestor()) return;
  if (!root.empresas.length) {
    toast('Cadastre uma empresa primeiro');
    formEmpresa();
    return;
  }
  const M = isMaster();
  const novoM = M && empPre === '__master';
  if (novoM) empPre = '';
  const u = id
    ? root.usuarios.find(x => x.id === id)
    : {
        ativo: true,
        empresaId: M ? empPre || empAtual : st.user.empresaId,
        perfil: novoM ? 'master' : 'funcionario',
        perms: Object.assign({}, PERMS_PADRAO)
      };
  if (id && !podeGerir(u)) {
    toast('Você não pode editar este usuário');
    return;
  }
  const eu = id === st.user.id;
  openSheet(
    id ? 'Editar usuário' : 'Novo usuário',
    `
  <label>Nome completo *</label><input class="in" id="uNome" value="${esc(u.nome)}" placeholder="Ex: Carlos Souza">
  <div id="uEmpBox" style="display:${u.perfil === 'master' ? 'none' : 'block'}"><label>Empresa *</label>${
    M
      ? `<select class="in" id="uEmp">${root.empresas
          .slice()
          .sort((a, b) => a.nome.localeCompare(b.nome))
          .map(e => `<option value="${e.id}" ${e.id === u.empresaId ? 'selected' : ''}>${esc(e.nome)}</option>`)
          .join('')}</select>`
      : `<input class="in" value="${esc(emp().nome)}" disabled><input type="hidden" id="uEmp" value="${st.user.empresaId}">`
  }</div>
  <label>Perfil de acesso *</label>
  <select class="in" id="uPerfil" onchange="$('uPermsBox').style.display=this.value==='funcionario'?'block':'none';$('uEmpBox').style.display=this.value==='master'?'none':'block'" ${eu ? 'disabled' : ''}>
    <option value="funcionario" ${u.perfil === 'funcionario' ? 'selected' : ''}>Funcionário – permissões escolhidas abaixo</option>
    <option value="proprietario" ${u.perfil === 'proprietario' ? 'selected' : ''}>Proprietário – acesso total à empresa</option>
    ${M ? `<option value="master" ${u.perfil === 'master' ? 'selected' : ''}>Master – administrador do sistema (todas as empresas)</option>` : ''}
  </select>
  ${eu ? '<div class="hint">Você não pode alterar o seu próprio perfil.</div>' : ''}
  <div id="uPermsBox" style="display:${u.perfil === 'funcionario' ? 'block' : 'none'}"><div class="card" style="margin-top:8px;padding:6px 14px">
   <div class="hint" style="margin:6px 0 0">Todos os funcionários podem <b>ver</b> clientes, agenda, orçamentos, serviços e manutenções. Marque o que ele também pode fazer:</div>
   ${PERMS.map(([k, l]) => `<label class="check" style="margin:10px 0;color:var(--tx);font-weight:500"><input type="checkbox" class="uPerm" data-k="${k}" ${u.perms && u.perms[k] ? 'checked' : ''}> ${l.replace('equipamentos', tEq(0, 1))}</label>`).join('')}
  </div></div>
  <label>Usuário (login) *</label><input class="in" id="uLogin" name="cp-ulogin" autocomplete="off" data-lpignore="true" value="${esc(u.usuario)}" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="Ex: carlos" ${id ? 'disabled' : ''}>
  ${id ? '<div class="hint">O login não pode ser alterado. Para trocar a senha, o próprio usuário usa “Alterar minha senha”. Se ele esqueceu a senha, desative este usuário e crie um novo.</div>' : ''}
  <div style="display:${id ? 'none' : 'block'}"><label>Senha * (mínimo 6 caracteres)</label><div class="pw"><input class="in mask" id="uPass" name="cp-upass" type="text" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" data-lpignore="true" data-form-type="other"><button type="button" class="eye" onmousedown="event.preventDefault()" onclick="$('uPass').classList.toggle('mask');$('uPass2').classList.toggle('mask',$('uPass').classList.contains('mask'))">${EYE}</button></div>
  <label>Confirmar senha</label><input class="in mask" id="uPass2" name="cp-upass2" type="text" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" data-lpignore="true" data-form-type="other"></div>
  ${eu ? '' : `<label class="check"><input type="checkbox" id="uAtivo" ${u.ativo !== false ? 'checked' : ''}> Usuário ativo (pode entrar no app)</label>`}
  <div class="btns"><button class="btn full" id="uSalvar" onclick="saveUsuario('${id || ''}')">${ic('check')}Salvar usuário</button>
  ${id && !eu ? `<button class="btn sec full" onclick="alternarAtivoUsuario('${id}')">${u.ativo !== false ? '🚫 Desativar usuário' : '✅ Reativar usuário'}</button>` : ''}
  ${id && !eu ? `<button class="btn ghost full" onclick="delUsuario('${id}')">${ic('trash')}Excluir usuário</button>` : ''}
  <button class="btn sec full" onclick="gerenciarUsuarios()">Voltar</button></div>`
  );
}
async function saveUsuario(id) {
  if (!soGestor()) return;
  const M = isMaster(),
    eu = id === st.user.id;
  let u = id ? root.usuarios.find(x => x.id === id) : null;
  if (id && !podeGerir(u)) {
    toast('Você não pode editar este usuário');
    return;
  }
  const nome = val('uNome'),
    login = id ? u.usuario : val('uLogin'),
    p1 = $('uPass').value,
    p2 = $('uPass2').value;
  const perfil = eu ? u.perfil : val('uPerfil');
  if (perfil === 'master' && !M) {
    toast('Apenas um usuário master pode criar outro master');
    return;
  }
  const empresaId = perfil === 'master' ? '' : M ? val('uEmp') : st.user.empresaId;
  if (!nome || !login) {
    toast('Preencha nome e usuário');
    return;
  }
  if (!/^[A-Za-z0-9._-]{3,30}$/.test(login)) {
    toast('Usuário: 3 a 30 letras/números, sem espaços');
    return;
  }
  if (
    login.toLowerCase() === MASTER.usuario.toLowerCase() ||
    root.usuarios.some(x => x.id !== id && x.usuario.toLowerCase() === login.toLowerCase())
  ) {
    toast('Esse nome de usuário já existe');
    return;
  }
  if (!id) {
    if (p1.length < 6) {
      toast('A senha deve ter pelo menos 6 caracteres');
      return;
    }
    if (p1 !== p2) {
      toast('As senhas não conferem');
      return;
    }
  }
  const ativoNovo = eu ? true : $('uAtivo').checked; // limite de usuários do plano (16 checarLimiteUsuarios)
  if (
    perfil !== 'master' &&
    ativoNovo &&
    (!u || u.ativo === false || u.empresaId !== empresaId || u.perfil === 'master') &&
    !checarLimiteUsuarios(empresaId, id)
  )
    return;
  const perms = {};
  document.querySelectorAll('.uPerm').forEach(c => (perms[c.dataset.k] = c.checked));
  if (!u) {
    const b = $('uSalvar');
    b.disabled = true;
    b.textContent = 'Criando acesso na nuvem…';
    let novoId;
    try {
      novoId = await criarContaAuth(login, p1);
    } catch (e) {
      b.disabled = false;
      b.innerHTML = ic('check') + 'Salvar usuário';
      toast(msgErro(e));
      return;
    }
    u = { id: novoId, criado: Date.now(), criadoPor: st.user.nome };
    root.usuarios.push(u);
  }
  Object.assign(u, {
    nome,
    usuario: login,
    empresaId,
    perfil,
    perms: perfil === 'master' ? {} : perms,
    ativo: eu ? true : $('uAtivo').checked
  });
  save();
  if (eu) st.user = userFromSess({ id: u.id });
  render();
  gerenciarUsuarios();
  toast(id ? 'Usuário atualizado' : 'Usuário criado');
}
function alternarAtivoUsuario(id) {
  if (!soGestor()) return;
  const u = root.usuarios.find(x => x.id === id);
  if (!u || !podeGerir(u) || id === st.user.id) {
    toast('Você não pode alterar este usuário');
    return;
  }
  const fz = () => {
    u.ativo = u.ativo === false;
    save();
    formUsuario(id);
    toast(u.ativo ? 'Usuário reativado' : 'Usuário desativado');
  };
  if (u.ativo === false) {
    if (u.perfil !== 'master' && !checarLimiteUsuarios(u.empresaId, u.id)) return;
    fz();
  } else
    askConfirm(
      `Desativar ${u.nome}? Ele sai do app na hora e não consegue mais entrar até ser reativado.`,
      fz,
      'Desativar'
    );
}
function delUsuario(id) {
  if (!soGestor()) return;
  const u = root.usuarios.find(x => x.id === id);
  if (!podeGerir(u) || id === st.user.id) {
    toast('Você não pode excluir este usuário');
    return;
  }
  askConfirm(
    `Excluir o usuário ${u.nome}? Ele não poderá mais entrar no app. (O nome de login “${u.usuario}” não poderá ser reutilizado — se preferir, apenas desative.)`,
    () => {
      root.usuarios = root.usuarios.filter(x => x.id !== id);
      save();
      gerenciarUsuarios();
      toast('Usuário excluído');
    },
    'Excluir'
  );
}
/* ---- foto do usuário ---- */
function avatar(nome, foto, cls = 'av') {
  return foto
    ? `<div class="${cls}" style="background:url('${foto}') center/cover;color:transparent">${esc(initials(nome))}</div>`
    : `<div class="${cls}">${esc(initials(nome))}</div>`;
}
const fotoValida = f => typeof f === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(f);
function minhaFoto() {
  if (!st.user) return '';
  if (st.user.principal) return (root.master && root.master.foto) || '';
  const u = root.usuarios.find(x => x.id === st.user.id);
  return (u && u.foto) || '';
}
function atualizarFotoTopo() {
  const b = $('hcfg');
  if (!b) return;
  b.classList.remove('comfoto');
  b.style.backgroundImage = '';
}
function escolherFoto() {
  $('fotoIn').click();
}
function fotoSelecionada(inp) {
  const f = inp.files && inp.files[0];
  inp.value = '';
  if (!f) return;
  if (!/^image\//.test(f.type)) {
    toast('Escolha uma imagem (foto)');
    return;
  }
  toast('Preparando a foto…');
  const url = URL.createObjectURL(f),
    img = new Image();
  img.onload = () => {
    const S = 256,
      c = document.createElement('canvas');
    c.width = c.height = S;
    const k = Math.min(img.width, img.height);
    c.getContext('2d').drawImage(img, (img.width - k) / 2, (img.height - k) / 2, k, k, 0, 0, S, S);
    URL.revokeObjectURL(url);
    salvarFoto(c.toDataURL('image/jpeg', 0.82));
  };
  img.onerror = () => {
    URL.revokeObjectURL(url);
    toast('Não foi possível abrir esta imagem');
  };
  img.src = url;
}
function salvarFoto(d) {
  if (st.user.principal) {
    root.master = Object.assign({}, root.master, { foto: d });
    FBM.setDoc(dref('sistema/master'), { foto: d }, { merge: true }).catch(e => toast(msgErro(e)));
  } else {
    const u = root.usuarios.find(x => x.id === st.user.id);
    if (!u) return;
    u.foto = d;
    save();
  }
  atualizarFotoTopo();
  openSettings();
  toast(d ? 'Foto atualizada' : 'Foto removida');
}
function removerFoto() {
  askConfirm('Remover sua foto?', () => salvarFoto(''), 'Remover');
}
function minhaSenha() {
  openSheet(
    'Alterar minha senha',
    `
  <label>Senha atual</label><input class="in mask" id="mAtual" name="cp-matual" type="text" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" data-lpignore="true" data-form-type="other">
  <label>Nova senha</label><input class="in mask" id="mNova" name="cp-mnova" type="text" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" data-lpignore="true" data-form-type="other">
  <label>Confirmar nova senha</label><input class="in mask" id="mNova2" name="cp-mnova2" type="text" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" data-lpignore="true" data-form-type="other">
  <div class="btns"><button class="btn full" onclick="salvarMinhaSenha()">${ic('check')}Salvar nova senha</button><button class="btn sec full" onclick="openSettings()">Voltar</button></div>`
  );
}
async function salvarMinhaSenha() {
  const n = $('mNova').value;
  if (n.length < 6) {
    toast('A senha deve ter pelo menos 6 caracteres');
    return;
  }
  if (n !== $('mNova2').value) {
    toast('As senhas não conferem');
    return;
  }
  try {
    const cu = AUTH.currentUser;
    await FBM.reauthenticateWithCredential(cu, FBM.EmailAuthProvider.credential(cu.email, $('mAtual').value));
    await FBM.updatePassword(cu, n);
    openSettings();
    toast('Senha alterada');
  } catch (e) {
    toast(
      ['auth/invalid-credential', 'auth/wrong-password', 'auth/invalid-login-credentials'].includes(e.code)
        ? 'Senha atual incorreta'
        : msgErro(e)
    );
  }
}
