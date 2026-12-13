/* ================= ACESSO DO ALUNO (página aluno.html) ================= */
const ALUNO_DOM = '@aluno.climapro.app',
  ALUNO_URL = location.origin + '/aluno.html';
const acAluno = c => c && c.acessoApp;
function senhaAluno() {
  const a = 'abcdefghjkmnpqrstuvwxyz23456789';
  for (;;) {
    let s = '';
    crypto.getRandomValues(new Uint32Array(8)).forEach(n => (s += a[n % a.length]));
    if (/[a-z]/.test(s) && /[0-9]/.test(s)) return s;
  }
}
function acessoAlunoCard(c) {
  if (!c || !ehAcademia() || ehFunc(c) || !recOn('treinos')) return '';
  const a = acAluno(c),
    pd = podeTreinos(),
    pn = esc(c.nome.split(' ')[0]);
  if (!a)
    return `<h2>App do aluno</h2><div class="card" style="padding:12px 14px"><div class="hint" style="margin:0 0 8px">Gere um usuário e senha para ${pn} ver os treinos no celular.</div>${pd ? `<button class="btn full" onclick="gerarAcessoAluno('${c.id}')">🔑 Gerar usuário e senha</button>` : ''}</div>`;
  return `<h2>App do aluno</h2><div class="card" style="padding:12px 14px">
   <div class="kv"><span>Usuário</span><span><b>${esc(a.login)}</b></span></div>
   <div class="kv"><span>Situação</span><span class="tag ${a.ativo ? 'ok' : 'bad'}">${a.ativo ? 'Acesso liberado' : 'Acesso bloqueado'}</span></div>
   <div class="kv"><span>Gerado em</span><span>${a.criado ? fdate(new Date(a.criado).toISOString().slice(0, 10)) : '—'}</span></div>
   ${
     pd
       ? `<div class="btns" style="margin-bottom:0"><button class="btn sec" onclick="gerarAcessoAluno('${c.id}')">🔑 Nova senha</button>
   <button class="btn ${a.ativo ? 'ghost' : 'sec'}" onclick="bloquearAcessoAluno('${c.id}',${!a.ativo})">${a.ativo ? 'Bloquear' : 'Liberar'}</button></div>
   <div class="hint" style="margin:6px 2px 0">A senha só aparece na hora em que é gerada. Se o aluno esquecer, toque em <b>Nova senha</b>.</div>`
       : ''
   }</div>`;
}
async function criarContaAluno(login, pwd) {
  if (!SEC) {
    SEC = FBM.initializeApp(FB_CONFIG, 'contas');
    SECAUTH = FBM.initializeAuth(SEC, { persistence: FBM.inMemoryPersistence });
  }
  const r = await FBM.createUserWithEmailAndPassword(SECAUTH, login + ALUNO_DOM, pwd);
  const id = r.user.uid;
  await FBM.signOut(SECAUTH);
  return id;
}
function gerarAcessoAluno(cid) {
  if (!trGuard()) return;
  const c = cli(cid);
  if (!c) return;
  if (!FS || !navigator.onLine) {
    toast('É preciso estar com internet para gerar o acesso');
    return;
  }
  const ant = acAluno(c),
    e0 = empAtual;
  const go = async () => {
    toast('Gerando acesso…');
    const base = (
        semAcento(c.nome.split(' ')[0])
          .toLowerCase()
          .replace(/[^a-z0-9]/g, '') || 'aluno'
      ).slice(0, 12),
      senha = senhaAluno();
    let login, uidA;
    for (let i = 0; i < 5 && !uidA; i++) {
      login = base + (100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000));
      try {
        uidA = await criarContaAluno(login, senha);
      } catch (er) {
        if (er.code !== 'auth/email-already-in-use') {
          toast('Não foi possível gerar: ' + msgErro(er));
          return;
        }
      }
    }
    if (!uidA) {
      toast('Não foi possível gerar o usuário. Tente de novo.');
      return;
    }
    if (empAtual !== e0) {
      toast('A empresa mudou durante a operação. Nada foi salvo.');
      return;
    }
    const e = emp();
    try {
      await FBM.setDoc(dref('alunosAcesso/' + uidA), {
        empresaId: e0,
        clienteId: c.id,
        nome: c.nome,
        login,
        empresaNome: e.nome || '',
        empresaTel: e.telefone || '',
        foto: fotoValida(c.foto) ? c.foto : '',
        ativo: true,
        criado: Date.now(),
        por: st.user.nome
      });
      if (ant && ant.uid) await FBM.updateDoc(dref('alunosAcesso/' + ant.uid), { ativo: false }).catch(() => {});
    } catch (er) {
      toast('Erro ao salvar o acesso: ' + msgErro(er));
      return;
    }
    c.acessoApp = { uid: uidA, login, ativo: true, criado: Date.now() };
    save();
    render();
    mostrarAcessoAluno(c.id, login, senha);
  };
  ant ? askConfirm('Gerar uma nova senha? O usuário e a senha atuais deixam de funcionar.', go, 'Gerar nova') : go();
}
function txtAcessoAluno(c, login, senha) {
  return `Olá ${c.nome.split(' ')[0]}! 💪\nSeu acesso ao app de treinos da *${emp().nome || 'academia'}*:\n\n🔗 ${ALUNO_URL}\n👤 Usuário: *${login}*\n🔑 Senha: *${senha}*\n\nDica: abra o link no celular e toque em "Adicionar à tela inicial" para usar como aplicativo.`;
}
function mostrarAcessoAluno(cid, login, senha) {
  const c = cli(cid);
  if (!c) return;
  const tx = txtAcessoAluno(c, login, senha);
  window._acTx = tx;
  openSheet(
    'Acesso do aluno',
    `<div class="hint" style="margin-top:0">Anote ou envie agora: <b>a senha não aparece de novo</b>.</div>
  <div class="card" style="text-align:center;padding:16px">
   <div class="hint" style="margin:0">Endereço</div><div style="font-weight:600;word-break:break-all;margin-bottom:10px">${ALUNO_URL}</div>
   <div class="hint" style="margin:0">Usuário</div><div style="font-size:24px;font-weight:800;letter-spacing:.5px;margin-bottom:8px">${esc(login)}</div>
   <div class="hint" style="margin:0">Senha</div><div style="font-size:24px;font-weight:800;letter-spacing:2px;font-family:monospace">${esc(senha)}</div></div>
  <div class="btns">${c.telefone ? `<a class="btn full" target="_blank" rel="noopener" href="${waLink(c.telefone, tx)}">${ic('wa')}Enviar pelo WhatsApp</a>` : ''}
   <button class="btn sec full" onclick="navigator.clipboard.writeText(window._acTx).then(()=>toast('Copiado')).catch(()=>toast('Não foi possível copiar'))">${ic('copy')}Copiar dados</button>
   <button class="btn ghost full" onclick="verCliente('${cid}')">Voltar ao cadastro</button></div>`
  );
}
async function bloquearAcessoAluno(cid, liberar) {
  if (!trGuard()) return;
  const c = cli(cid),
    a = acAluno(c);
  if (!a) return;
  try {
    await FBM.updateDoc(dref('alunosAcesso/' + a.uid), { ativo: !!liberar });
  } catch (er) {
    toast('Erro: ' + msgErro(er));
    return;
  }
  a.ativo = !!liberar;
  save();
  render();
  verCliente(cid);
  toast(liberar ? 'Acesso liberado' : 'Acesso bloqueado');
}
function desativarAcessoAluno(c) {
  const a = acAluno(c);
  if (a && a.uid && FBM && FS) FBM.updateDoc(dref('alunosAcesso/' + a.uid), { ativo: false }).catch(() => {});
}

/* ---- foto do aluno (cadastro → app do aluno) ---- */
let cfFoto = '';
function cliFotoBloco(c) {
  cfFoto = fotoValida(c.foto) ? c.foto : '';
  return `<div class="pfoto" style="margin-top:12px"><button type="button" class="pfbox redondo" id="cfFotoBox" onclick="$('cliFotoIn').click()" aria-label="Escolher foto"></button>
   <div><b style="font-size:14px">Foto</b><div class="hint" style="margin:2px 0 6px">Aparece no cadastro e no app do aluno.</div>
   <button type="button" class="btn sec" id="cfFotoBt" style="padding:7px 12px;font-size:13px" onclick="$('cliFotoIn').click()">📷 Adicionar foto</button> <button type="button" class="mutlink" id="cfFotoDel" style="display:none" onclick="cfFoto='';cfFotoUi()">Remover</button></div></div>`;
}
function cfFotoUi() {
  const b = $('cfFotoBox');
  if (!b) return;
  b.style.backgroundImage = cfFoto ? `url('${cfFoto}')` : '';
  b.innerHTML = cfFoto ? '' : '<span>📷</span>';
  $('cfFotoDel').style.display = cfFoto ? '' : 'none';
  $('cfFotoBt').textContent = cfFoto ? '📷 Trocar foto' : '📷 Adicionar foto';
}
function cliFotoSel(inp) {
  const f = inp.files && inp.files[0];
  inp.value = '';
  if (!f) return;
  if (!/^image\//.test(f.type)) {
    toast('Escolha uma imagem (foto)');
    return;
  }
  const url = URL.createObjectURL(f),
    img = new Image();
  img.onload = () => {
    const S = 320,
      c = document.createElement('canvas');
    c.width = c.height = S;
    const k = Math.min(img.width, img.height),
      g = c.getContext('2d');
    g.fillStyle = '#fff';
    g.fillRect(0, 0, S, S);
    g.drawImage(img, (img.width - k) / 2, (img.height - k) / 2, k, k, 0, 0, S, S);
    URL.revokeObjectURL(url);
    cfFoto = c.toDataURL('image/jpeg', 0.8);
    cfFotoUi();
    toast('Foto pronta – toque em Salvar');
  };
  img.onerror = () => {
    URL.revokeObjectURL(url);
    toast('Não foi possível abrir esta imagem');
  };
  img.src = url;
}
function verFotoCli(id) {
  const c = cli(id);
  if (!c || !fotoValida(c.foto)) return;
  window._fotoLista = [{ data: c.foto }];
  abrirVisor(0);
}
// leva a foto (e o nome) para o doc alunosAcesso, que é o que o app do aluno lê
function sincFotoAluno(c) {
  const a = acAluno(c);
  if (!a || !a.uid || !FBM || !FS) return;
  FBM.updateDoc(dref('alunosAcesso/' + a.uid), { foto: fotoValida(c.foto) ? c.foto : '', nome: c.nome }).catch(e =>
    toast('Foto salva, mas não chegou ao app do aluno: ' + msgErro(e))
  );
}
