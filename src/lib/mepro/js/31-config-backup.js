/* ================= CONFIGURAÇÕES E BACKUP ================= */
// itens de menu das Configurações (linha com ícone, título, detalhe e seta)
function cfgItem(icon, t, sub, on, cls = '', bdg = '') {
  return `<button class="mi ${cls}" onclick="${on}"><span class="mic">${icon}</span><span class="mib"><b>${t}</b>${sub ? `<small>${sub}</small>` : ''}</span>${bdg ? `<span class="mbdg">${bdg}</span>` : ''}<span class="mia">›</span></button>`;
}
function cfgGrupo(t, itens) {
  itens = itens.filter(Boolean);
  return itens.length
    ? `${t ? `<div class="mnut">${t}</div>` : ''}<div class="mnu"${t ? '' : ' style="margin-top:8px"'}>${itens.join('')}</div>`
    : '';
}
function openSettings() {
  if (!empAtual && !isMaster()) return;
  const n = db.clientes.length,
    sv = db.servicos.length,
    M = isMaster(),
    G = isGestor(),
    set = setorEmp(emp());
  const nSup = M && typeof supNaoLidos === 'function' ? supNaoLidos() : 0,
    usuEmp = root.usuarios.filter(u => u.empresaId === st.user.empresaId).length;
  openSheet(
    'Configurações',
    `
  <div class="ubar"><button class="fotobtn" onclick="escolherFoto()" aria-label="Alterar foto">${avatar(st.user.nome, minhaFoto(), 'av fotoav')}<span class="fotocam"><svg viewBox="0 0 24 24"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg></span></button><div class="b"><b>${esc(st.user.nome)}</b><div class="hint" style="margin:0">${PERFIS[st.user.perfil]} · login ${esc(st.user.usuario)}</div><div style="margin-top:4px"><button class="mutlink" onclick="escolherFoto()">${minhaFoto() ? 'Trocar foto' : 'Adicionar foto'}</button>${minhaFoto() ? ' · <button class="mutlink" style="color:var(--bad)" onclick="removerFoto()">Remover</button>' : ''}</div></div><button class="btn sec" style="padding:9px 12px" onclick="logout()">Sair</button></div>
  ${
    !G
      ? `<div class="card" style="font-size:13px;color:var(--mut);margin-top:8px"><b style="color:var(--tx)">Suas permissões:</b> ${
          PERMS.filter(([k]) => pode(k))
            .map(([, l]) => l.replace('equipamentos', tEq(0, 1)).toLowerCase())
            .join('; ') || 'apenas visualizar'
        }.</div>`
      : ''
  }
  ${M ? '' : cfgGrupo('', [cfgItem('🔑', 'Alterar minha senha', 'Senha usada para entrar no app', 'minhaSenha()')])}
  ${
    M
      ? cfgGrupo('Administração do sistema', [
          cfgItem('📊', 'Painel administrativo', 'Licenças, pagamentos, planos e uso', 'abrirAdmin()', 'dark'),
          cfgItem(
            '🎧',
            'Central de suporte',
            'Chamados dos usuários',
            'abrirHelpdesk()',
            'dark',
            nSup ? nSup + ' novo' + (nSup > 1 ? 's' : '') : ''
          ),
          cfgItem(
            '🏢',
            'Empresas',
            `${root.empresas.length} cadastrada${root.empresas.length === 1 ? '' : 's'} · trocar ou criar`,
            'abrirEmpresas()'
          ),
          cfgItem('👥', 'Usuários', `${root.usuarios.length} no total`, "gerenciarUsuarios('')"),
          cfgItem('📋', 'Planos de assinatura', 'Preços e limite de usuários', 'abrirTabelaPlanos()'),
          cfgItem('☎️', 'Contato do suporte', 'Aparece na licença vencida e nos recibos', 'suporteForm()')
        ])
      : ''
  }
  ${empAtual ? `<div class="mnut">Empresa atual</div>${empCard(emp())}` : ''}
  ${cfgGrupo(empAtual ? '' : 'Empresa', [
    G &&
      empAtual &&
      cfgItem('✏️', 'Dados da empresa', 'Nome, documento, endereço e logo', `formEmpresa('${empAtual}')`),
    isProp() &&
      cfgItem('👥', 'Usuários da empresa', `${usuEmp} usuário${usuEmp === 1 ? '' : 's'}`, 'gerenciarUsuarios()'),
    G && empAtual && cfgItem('🎨', 'Cor do aplicativo', corAtualApp() ? 'Personalizada' : 'Padrão', 'abrirCorApp()')
  ])}
  ${cfgGrupo('Recursos', [
    set === 'servicos' &&
      cfgItem(
        '🔔',
        'Notificações',
        notifResumoTxt()
          .replace(/<[^>]*>/g, '')
          .replace(/^\s*·\s*/, '') || 'Desligadas',
        'abrirNotif()'
      ),
    set === 'servicos' &&
      isGestor() &&
      recOn('whatsbot') &&
      cfgItem('🤖', 'Robô de agendamento (WhatsApp)', botCfg().ativo ? 'Ativo' : 'Desligado', 'abrirBot()'),
    set === 'servicos' &&
      typeof nfseConfig === 'function' &&
      (M || (isGestor() && nfseLib())) &&
      cfgItem('🧾', 'Nota fiscal de serviço (NFS-e)', nfseResumo(), 'nfseConfig()'),
    set !== 'escolar' &&
      isGestor() &&
      cfgItem('💲', 'Margem de lucro dos produtos', `Padrão ${pct(margemPadrao())}%`, 'abrirMargem()')
  ])}
  ${M ? '' : `<div class="mnut">Ajuda e suporte</div><div class="card" style="margin-top:0">${contatoSuporteHtml(emp())}</div>`}
  <div class="mnut">Dados na nuvem</div>
  <div class="card" style="font-size:14px;margin-top:0">${statusNuvemHtml()}<div class="hint" style="margin:6px 0 0">Empresa atual: ${n} clientes, ${sv} serviços, ${db.orcamentos.length} orçamentos, ${db.agendamentos.length} agendamentos. Os dados sincronizam entre os aparelhos e, sem internet, são enviados quando a conexão voltar.</div></div>
  ${
    M
      ? `<div class="mnu" style="margin-top:8px">
    ${dadosLocais() ? cfgItem('⬆️', 'Enviar dados antigos deste aparelho', 'Manda para a nuvem o que ficou só aqui', 'enviarLocalParaNuvem()') : ''}
    ${cfgItem('💾', 'Backup completo', 'Todas as empresas', 'backupCompleto()')}
    ${cfgItem('📋', 'Copiar backup desta empresa', 'Cole no WhatsApp consigo mesmo, e-mail ou Keep', "copyText(JSON.stringify({tipo:'climapro-empresa',empresa:emp(),dados:db}))")}
    <details class="mdet"><summary class="mi"><span class="mic">♻️</span><span class="mib"><b>Restaurar backup</b><small>Colar o texto ou abrir arquivo</small></span><span class="mia">›</span></summary>
     <div class="mbody"><textarea class="in" id="cPaste" placeholder='Cole aqui o texto do backup…'></textarea>
     <div class="btns" style="margin:8px 0 0"><button class="btn sec" onclick="importText(val('cPaste'))">Restaurar do texto</button><button class="btn sec" onclick="$('fileIn').click()">Abrir arquivo</button></div></div></details>
    ${cfgItem('🧪', 'Dados de exemplo', 'Preenche a empresa atual para demonstração', 'loadSample()')}</div>
  <div class="zona"><b>⚠️ Zona de risco</b><div class="hint" style="margin:4px 0 8px">Apaga todos os registros desta empresa para começar do zero. Mantém apenas o cadastro da empresa e os usuários.</div>
  <button class="btn bad w" onclick="abrirZerar()">🗑️ Zerar registros da empresa</button></div>`
      : '<div class="hint">Backups e limpeza de dados são feitos pelo administrador do aplicativo.</div>'
  }
  <div class="hint" style="text-align:center;margin-top:18px">MEPRO APP 11.2 · nuvem</div>`
  );
}
async function exportar() {
  await carregarHistorico();
  const txt = JSON.stringify(db, null, 1);
  try {
    const b = new Blob([txt], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(b);
    a.download = 'climapro-backup-' + today() + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast('Backup gerado');
  } catch (e) {
    copyText(txt);
  }
}
function importText(t) {
  if (!soMaster()) return;
  let d;
  try {
    d = JSON.parse(t);
  } catch (e) {
    toast('Backup inválido');
    return;
  }
  if (!isMaster() && !(d && d.tipo === 'climapro-empresa' && d.empresa && d.empresa.id === st.user.empresaId)) {
    toast('Você só pode restaurar o backup da sua empresa');
    return;
  }
  if (d && d.versao === 2 && Array.isArray(d.empresas)) {
    askConfirm(
      `Enviar para a nuvem o backup com ${d.empresas.length} empresa(s)? Os registros do backup serão gravados por cima dos atuais com o mesmo código (os demais são mantidos). Usuários não são restaurados – crie-os novamente.`,
      async () => {
        const r = migrate(d);
        closeSheet();
        toast('Enviando backup…');
        try {
          for (const e of r.empresas) await enviarEmpresa(e, r.dados[e.id]);
          toast('Backup enviado para a nuvem');
        } catch (err) {
          toast(msgErro(err));
        }
      },
      'Enviar'
    );
  } else if (d && d.tipo === 'climapro-empresa' && d.empresa && d.dados) {
    const ex = root.empresas.find(e => e.id === d.empresa.id);
    askConfirm(
      ex
        ? `Substituir os dados da empresa "${ex.nome}" por este backup?`
        : `Adicionar a empresa "${d.empresa.nome}" com os dados deste backup?`,
      async () => {
        closeSheet();
        if (ex && ex.id === empAtual) {
          Object.assign(ex, d.empresa);
          root.dados[empAtual] = normEmp(d.dados);
          db = root.dados[empAtual];
          save();
          render();
          toast('Empresa restaurada');
          return;
        }
        try {
          await enviarEmpresa(d.empresa, normEmp(d.dados));
          toast('Empresa enviada para a nuvem');
        } catch (err) {
          toast(msgErro(err));
        }
      },
      'Restaurar'
    );
  } else if (d && Array.isArray(d.clientes)) {
    if (!empAtual) {
      toast('Cadastre ou selecione uma empresa primeiro');
      return;
    }
    askConfirm(
      `Backup da versão antiga (${d.clientes.length} clientes). Importar para a empresa "${emp().nome}"? Os dados atuais desta empresa serão substituídos.`,
      () => {
        const c = d.config || {};
        root.dados[empAtual] = normEmp({
          clientes: d.clientes,
          orcamentos: d.orcamentos,
          servicos: d.servicos,
          agendamentos: d.agendamentos,
          despesas: d.despesas,
          questoes: d.questoes || [],
          provas: d.provas || [],
          produtos: d.produtos || [],
          vendas: d.vendas || [],
          config: Object.assign({}, c, {
            intervaloPadrao: c.intervaloPadrao || 6,
            seqOrc: c.seqOrc || 1,
            seqOS: c.seqOS || 1
          })
        });
        db = root.dados[empAtual];
        save();
        closeSheet();
        render();
        toast('Backup importado');
      },
      'Importar'
    );
  } else toast('Backup inválido');
}
function importFile(inp) {
  const f = inp.files[0];
  if (!f) return;
  const r = new FileReader();
  r.onload = () => importText(r.result);
  r.readAsText(f);
  inp.value = '';
}

function loadSample() {
  if (!soMaster()) return;
  const go2 = () => {
    const t = today();
    resetEmpData();
    if (ehTransporte()) return amostraTransp(t);
    if (ehOficina()) return amostraOficina(t);
    const mk = (nome, tel, end, bairro, eqs) => {
      const c = {
        id: uid(),
        nome,
        telefone: tel,
        endereco: end,
        bairro,
        email: '',
        obs: '',
        criado: Date.now(),
        equipamentos: eqs.map(e => Object.assign({ id: uid() }, e))
      };
      db.clientes.push(c);
      return c;
    };
    const a = mk('Maria Silva', '(92) 99123-4567', 'Rua das Palmeiras, 120', 'Adrianópolis', [
      { tipo: 'Split Inverter', marca: 'LG', btus: '12000', local: 'Quarto' },
      { tipo: 'Split On / Off', marca: 'Samsung', btus: '9000', local: 'Sala' }
    ]);
    const b = mk('Padaria Pão Quente', '(92) 99234-5678', 'Av. Djalma Batista, 800', 'Chapada', [
      { tipo: 'Piso-Teto', marca: 'Carrier', btus: '36000', local: 'Salão' }
    ]);
    const c = mk('João Pereira', '(92) 99345-6789', 'Rua Rio Negro, 45', 'Ponta Negra', [
      { tipo: 'Split On / Off', marca: 'Midea', btus: '18000', local: 'Sala' }
    ]);
    const d = mk('Escritório Contábil Souza', '(92) 99456-7890', 'Rua 10 de Julho, 300', 'Centro', [
      { tipo: 'Cassete', marca: 'Daikin', btus: '24000', local: 'Recepção' },
      { tipo: 'Split On / Off', marca: 'Gree', btus: '12000', local: 'Sala reunião' }
    ]);
    const sv = (cl, ei, data, tipo, valor, meses, pago = true, desc = '') =>
      db.servicos.push({
        id: uid(),
        criado: Date.now(),
        clienteId: cl.id,
        equipId: cl.equipamentos[ei]?.id || '',
        data,
        tipo,
        valor,
        pago,
        descricao: desc,
        intervalo: String(meses),
        proxima: addMonths(data, meses),
        garantia: '90 dias',
        tecnico: 'Carlos'
      });
    sv(a, 0, addMonths(t, -7), 'Limpeza / Higienização', 180, 6, true, 'Limpeza completa evaporadora e condensadora.');
    sv(a, 1, addMonths(t, -5), 'Limpeza / Higienização', 160, 6);
    sv(
      b,
      0,
      addMonths(addDays(t, -10), -3),
      'Manutenção preventiva',
      350,
      3,
      false,
      'Limpeza, verificação de pressão e corrente.'
    );
    sv(c, 0, addDays(t, -20), 'Instalação', 750, 6, true, 'Instalação com 3m de tubulação.');
    sv(d, 0, addMonths(addDays(t, 12), -3), 'Manutenção preventiva', 280, 3);
    sv(d, 1, addMonths(addDays(t, 25), -6), 'Carga de gás', 350, 6);
    for (let k = 0; k <= 10; k++) {
      const cl = [a, b, c, d][k % 4];
      const dt = k ? addDays(addMonths(t, -k), k % 9) : addDays(t, -1);
      sv(
        cl,
        0,
        dt,
        ['Limpeza / Higienização', 'Manutenção preventiva', 'Carga de gás', 'Manutenção corretiva'][k % 4],
        [180, 280, 350, 420][k % 4] + k * 10,
        k % 2 ? 6 : 3,
        k === 0 || k % 3 !== 0
      );
      db.agendamentos.push({
        id: uid(),
        clienteId: cl.id,
        equipId: '',
        data: dt,
        hora: '10:00',
        tipo: 'Manutenção preventiva',
        obs: '',
        status: k % 5 === 0 && k ? 'cancelado' : 'concluido'
      });
    }
    db.agendamentos.push({
      id: uid(),
      clienteId: a.id,
      equipId: '',
      data: addDays(t, -2),
      hora: '15:00',
      tipo: 'Manutenção preventiva',
      obs: '',
      status: 'agendado'
    });
    [
      ['Compra de capacitores e relés', 220, -3, 'Peças e materiais'],
      ['Combustível da semana', 150, -1, 'Combustível / transporte'],
      ['Cilindro de gás R-410A', 480, -12, 'Gás refrigerante'],
      ['Kit de limpeza e bomba', 320, -40, 'Ferramentas e equipamentos'],
      ['Combustível', 130, -65, 'Combustível / transporte'],
      ['Peças diversas', 260, -95, 'Peças e materiais']
    ].forEach(([ds, v, dd, cat]) =>
      db.despesas.push({ id: uid(), descricao: ds, valor: v, data: addDays(t, dd), categoria: cat, por: 'Exemplo' })
    );
    db.servicos.forEach((x, i) => {
      if (x.pago) {
        x.pagoEm = x.data;
        x.formaPag = ['pix', 'dinheiro', 'debito', 'credito', 'parcelado'][i % 5];
        x.parcelas = x.formaPag === 'parcelado' ? 3 : 1;
      }
    });
    db.agendamentos.push({
      id: uid(),
      clienteId: c.id,
      equipId: '',
      data: t,
      hora: '14:00',
      tipo: 'Visita técnica / Diagnóstico',
      obs: 'Cliente relatou barulho na condensadora',
      status: 'agendado'
    });
    db.agendamentos.push({
      id: uid(),
      clienteId: d.id,
      equipId: d.equipamentos[0].id,
      data: addDays(t, 3),
      hora: '09:00',
      tipo: 'Manutenção preventiva',
      obs: '',
      status: 'agendado'
    });
    db.orcamentos.push({
      id: uid(),
      numero: db.config.seqOrc++,
      clienteId: b.id,
      equipId: b.equipamentos[0].id,
      data: addDays(t, -2),
      validade: addDays(t, 13),
      itens: [
        { desc: 'Troca de capacitor', qtd: 1, valor: 150 },
        { desc: 'Carga de gás R-410A', qtd: 1, valor: 350 }
      ],
      desconto: 0,
      pagamento: 'Pix ou cartão',
      obs: 'Garantia de 90 dias.',
      status: 'pendente'
    });
    db.orcamentos.push({
      id: uid(),
      numero: db.config.seqOrc++,
      clienteId: c.id,
      equipId: '',
      data: addDays(t, -25),
      validade: addDays(t, -10),
      itens: [{ desc: 'Instalação split 18.000 a 24.000 BTUs', qtd: 1, valor: 750 }],
      desconto: 0,
      pagamento: 'Pix',
      obs: '',
      status: 'executado'
    });
    save();
    closeSheet();
    go('inicio');
    toast('Dados de exemplo carregados');
  };
  if (db.clientes.length)
    askConfirm('Substituir os dados da empresa ' + emp().nome + ' pelos dados de exemplo?', go2, 'Substituir');
  else go2();
}

/* dados de exemplo do ramo oficina mecânica */
function amostraOficina(t) {
  const mk = (nome, tel, end, bairro, eqs) => {
    const c = {
      id: uid(),
      nome,
      telefone: tel,
      endereco: end,
      bairro,
      email: '',
      obs: '',
      criado: Date.now(),
      equipamentos: eqs.map(e => Object.assign({ id: uid() }, e))
    };
    db.clientes.push(c);
    return c;
  };
  const a = mk('Maria Silva', '(92) 99123-4567', 'Rua das Palmeiras, 120', 'Adrianópolis', [
    {
      tipo: 'Carro',
      placa: 'PHX-4A21',
      marca: 'Fiat',
      modelo: 'Argo 1.3',
      ano: '2020',
      cor: 'Branco',
      km: '48000',
      combustivel: 'Flex'
    }
  ]);
  const b = mk('Transportadora Rio Negro', '(92) 99234-5678', 'Av. Djalma Batista, 800', 'Chapada', [
    {
      tipo: 'Utilitário / Van',
      placa: 'OAB-7C33',
      marca: 'Renault',
      modelo: 'Master',
      ano: '2019',
      cor: 'Branco',
      km: '132000',
      combustivel: 'Diesel'
    },
    {
      tipo: 'Caminhonete / SUV',
      placa: 'QZT-2E90',
      marca: 'Toyota',
      modelo: 'Hilux',
      ano: '2021',
      cor: 'Prata',
      km: '76000',
      combustivel: 'Diesel'
    }
  ]);
  const c = mk('João Pereira', '(92) 99345-6789', 'Rua Rio Negro, 45', 'Ponta Negra', [
    {
      tipo: 'Carro',
      placa: 'JXK-8B12',
      marca: 'Chevrolet',
      modelo: 'Onix 1.0',
      ano: '2018',
      cor: 'Prata',
      km: '91000',
      combustivel: 'Flex'
    }
  ]);
  const d = mk('Carlos Souza', '(92) 99456-7890', 'Rua 10 de Julho, 300', 'Centro', [
    {
      tipo: 'Moto',
      placa: 'NOP-3D45',
      marca: 'Honda',
      modelo: 'CG 160',
      ano: '2022',
      cor: 'Vermelha',
      km: '21000',
      combustivel: 'Flex'
    }
  ]);
  const sv = (cl, ei, data, tipo, valor, meses, pago = true, desc = '') =>
    db.servicos.push({
      id: uid(),
      criado: Date.now(),
      clienteId: cl.id,
      equipId: cl.equipamentos[ei]?.id || '',
      data,
      tipo,
      valor,
      pago,
      descricao: desc,
      intervalo: String(meses),
      proxima: addMonths(data, meses),
      garantia: '90 dias',
      tecnico: 'Carlos'
    });
  sv(a, 0, addMonths(t, -5), 'Troca de óleo e filtros', 220, 6, true, 'Óleo 5W30 sintético + filtro de óleo e de ar.');
  sv(
    b,
    0,
    addMonths(addDays(t, -10), -3),
    'Revisão',
    890,
    6,
    false,
    'Revisão 130 mil km: correias, filtros e fluido de freio.'
  );
  sv(b, 1, addDays(t, -20), 'Alinhamento e balanceamento', 180, 6);
  sv(c, 0, addMonths(addDays(t, 12), -6), 'Freios', 420, 12, true, 'Troca de pastilhas e discos dianteiros.');
  sv(d, 0, addDays(t, -8), 'Troca de óleo e filtros', 90, 3);
  for (let k = 0; k <= 10; k++) {
    const cl = [a, b, c, d][k % 4];
    const dt = k ? addDays(addMonths(t, -k), k % 9) : addDays(t, -1);
    sv(
      cl,
      0,
      dt,
      ['Revisão', 'Troca de óleo e filtros', 'Suspensão', 'Diagnóstico / scanner'][k % 4],
      [350, 220, 600, 120][k % 4] + k * 10,
      k % 2 ? 6 : 3,
      k === 0 || k % 3 !== 0
    );
  }
  [
    ['Pastilhas e discos de freio', 380, -3, 'Peças e materiais'],
    ['Óleo 5W30 (caixa 24 L)', 620, -6, 'Óleos e lubrificantes'],
    ['Retífica de cabeçote', 450, -15, 'Serviços de terceiros (retífica, torno…)'],
    ['Jogo de chaves e macaco', 520, -40, 'Ferramentas e equipamentos'],
    ['Pneus 175/65 R14 (4 un.)', 1200, -55, 'Pneus']
  ].forEach(([ds, v, dd, cat]) =>
    db.despesas.push({ id: uid(), descricao: ds, valor: v, data: addDays(t, dd), categoria: cat, por: 'Exemplo' })
  );
  db.servicos.forEach((x, i) => {
    if (x.pago) {
      x.pagoEm = x.data;
      x.formaPag = ['pix', 'dinheiro', 'debito', 'credito', 'parcelado'][i % 5];
      x.parcelas = x.formaPag === 'parcelado' ? 3 : 1;
    }
  });
  db.agendamentos.push({
    id: uid(),
    clienteId: c.id,
    equipId: c.equipamentos[0].id,
    data: t,
    hora: '14:00',
    tipo: 'Diagnóstico / scanner',
    obs: 'Luz da injeção acesa no painel',
    status: 'agendado'
  });
  db.agendamentos.push({
    id: uid(),
    clienteId: a.id,
    equipId: a.equipamentos[0].id,
    data: addDays(t, 3),
    hora: '09:00',
    tipo: 'Revisão',
    obs: '',
    status: 'agendado'
  });
  db.orcamentos.push({
    id: uid(),
    numero: db.config.seqOrc++,
    clienteId: b.id,
    equipId: b.equipamentos[0].id,
    data: addDays(t, -2),
    validade: addDays(t, 13),
    itens: [
      { desc: 'Kit embreagem (peça)', qtd: 1, valor: 980 },
      { desc: 'Troca de embreagem', qtd: 1, valor: 450 }
    ],
    desconto: 0,
    pagamento: 'Pix ou cartão',
    obs: 'Garantia de 90 dias.',
    status: 'pendente'
  });
  db.orcamentos.push({
    id: uid(),
    numero: db.config.seqOrc++,
    clienteId: d.id,
    equipId: d.equipamentos[0].id,
    data: addDays(t, -25),
    validade: addDays(t, -10),
    itens: [
      { desc: 'Kit relação (coroa, pinhão e corrente)', qtd: 1, valor: 280 },
      { desc: 'Mão de obra', qtd: 1, valor: 60 }
    ],
    desconto: 0,
    pagamento: 'Pix',
    obs: '',
    status: 'executado'
  });
  save();
  closeSheet();
  go('inicio');
  toast('Dados de exemplo (oficina) carregados');
}

// ===== Cor do aplicativo (por empresa, db.config.corApp; vazio = padrão) =====
const COR_PADRAO = '#0b6e8a';
const CORES_APP = [
  ['#0b6e8a', 'Padrão'],
  ['#3D5AFE', 'Azul'],
  ['#1565c0', 'Azul escuro'],
  ['#00897b', 'Verde-água'],
  ['#2e7d32', 'Verde'],
  ['#6a1b9a', 'Roxo'],
  ['#c2185b', 'Rosa'],
  ['#c62828', 'Vermelho'],
  ['#e65100', 'Laranja'],
  ['#5d4037', 'Marrom'],
  ['#37474f', 'Grafite'],
  ['#212121', 'Preto']
];
function corValida(c) {
  return typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);
}
function corMix(h, alvo, p) {
  const a = parseInt(h.slice(1), 16),
    b = parseInt(alvo.slice(1), 16);
  const f = s => Math.round(((a >> s) & 255) * (1 - p) + ((b >> s) & 255) * p);
  return '#' + [16, 8, 0].map(s => f(s).toString(16).padStart(2, '0')).join('');
}
function corLum(h) {
  const n = parseInt(h.slice(1), 16);
  const l = v => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * l((n >> 16) & 255) + 0.7152 * l((n >> 8) & 255) + 0.0722 * l(n & 255);
}
function corAtualApp() {
  const c = empAtual && db && db.config && db.config.corApp;
  return corValida(c) ? c : '';
}
let _corAplicada = null;
function aplicarCorApp(c) {
  c = c === undefined ? corAtualApp() : c;
  if (c === _corAplicada) return;
  _corAplicada = c;
  const r = document.documentElement.style,
    cor = c || COR_PADRAO;
  if (c) {
    r.setProperty('--pri', c);
    r.setProperty('--pri-d', corMix(c, '#000000', 0.25));
    r.setProperty('--pri-l', corMix(c, '#ffffff', 0.88));
  } else ['--pri', '--pri-d', '--pri-l'].forEach(k => r.removeProperty(k));
  const m = document.querySelector('meta[name=theme-color]');
  if (m) m.setAttribute('content', cor);
  try {
    c ? localStorage.setItem('mepro_cor', c) : localStorage.removeItem('mepro_cor');
  } catch (e) {}
}
function abrirCorApp() {
  if (!empAtual || !soGestor()) return;
  const at = corAtualApp();
  openSheet(
    '🎨 Cor do aplicativo',
    `
  <div class="hint" style="margin:-4px 2px 10px">A cor vale para todos os usuários desta empresa (web e APK).</div>
  <label class="check"><input type="radio" name="corModo" id="corPad" ${at ? '' : 'checked'} onchange="corPrev()"> Usar a cor padrão do MEPRO APP</label>
  <label class="check"><input type="radio" name="corModo" id="corPer" ${at ? 'checked' : ''} onchange="corPrev()"> Escolher uma cor</label>
  <div id="corBox" style="${at ? '' : 'opacity:.45;'}">
  <div style="display:grid;grid-template-columns:repeat(6,1fr);gap:8px;margin:8px 0">${CORES_APP.map(([c, n]) => `<button type="button" title="${n}" aria-label="${n}" onclick="corEsc('${c}')" style="height:40px;border-radius:12px;border:2px solid #fff;box-shadow:0 0 0 1px var(--ln);background:${c};cursor:pointer"></button>`).join('')}</div>
  <label>Outra cor</label><div style="display:flex;gap:8px;align-items:center"><input type="color" id="corSel" value="${at || COR_PADRAO}" oninput="corEsc(this.value)" style="width:56px;height:44px;border:1px solid var(--ln);border-radius:12px;padding:2px;background:#fff"><input class="in" id="corHex" value="${(at || COR_PADRAO).toUpperCase()}" maxlength="7" oninput="corHexIn()" style="flex:1"></div>
  </div>
  <div class="hint" id="corAviso"></div>
  <div class="card" style="margin-top:10px;padding:0;overflow:hidden"><div id="corPv" style="padding:12px 14px;color:#fff;font-weight:700">Pré-visualização</div><div style="padding:10px 14px;display:flex;gap:8px;align-items:center"><span id="corPvBtn" class="btn" style="padding:8px 12px">Botão</span><span id="corPvTag" class="tag" style="font-weight:600">Etiqueta</span></div></div>
  <div class="btns"><button class="btn sec" onclick="aplicarCorApp();closeSheet()">Cancelar</button><button class="btn" onclick="salvarCorApp()">${ic('check')}Salvar</button></div>`
  );
  corPrev();
}
function corEsc(c) {
  if (!corValida(c)) return;
  $('corPer').checked = true;
  $('corSel').value = c;
  $('corHex').value = c.toUpperCase();
  corPrev();
}
function corHexIn() {
  let v = val('corHex').trim();
  if (v && v[0] !== '#') v = '#' + v;
  if (corValida(v)) {
    $('corPer').checked = true;
    $('corSel').value = v;
    corPrev();
  }
}
function corEscolhida() {
  return $('corPer').checked ? $('corSel').value.toLowerCase() : '';
}
function corPrev() {
  const c = corEscolhida(),
    cor = c || COR_PADRAO;
  $('corBox').style.opacity = c || $('corPer').checked ? 1 : 0.45;
  $('corPv').style.background = cor;
  $('corPvBtn').style.background = cor;
  $('corPvTag').style.cssText = `font-weight:600;background:${corMix(cor, '#ffffff', 0.88)};color:${cor}`;
  $('corAviso').innerHTML =
    c && corLum(c) > 0.45 ? '⚠️ Cor muito clara: textos brancos no topo e nos botões podem ficar difíceis de ler.' : '';
  aplicarCorApp(c);
}
function salvarCorApp() {
  if (!soGestor()) return;
  const c = corEscolhida();
  if ($('corPer').checked && !corValida(c)) {
    toast('Cor inválida');
    return;
  }
  if (c && c !== COR_PADRAO) db.config.corApp = c;
  else delete db.config.corApp;
  save();
  closeSheet();
  _corAplicada = null;
  aplicarCorApp();
  render();
  toast(c && c !== COR_PADRAO ? 'Cor do aplicativo atualizada' : 'Cor padrão restaurada');
}
try {
  const c = localStorage.getItem('mepro_cor');
  if (corValida(c)) aplicarCorApp(c);
} catch (e) {}
