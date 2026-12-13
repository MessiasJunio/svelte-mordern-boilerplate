/* ================= LÓGICA DE PRÓXIMA MANUTENÇÃO ================= */
function manutencoes() {
  if (ehBarbearia()) return [];
  const map = {};
  for (const s0 of servsFeitos()) {
    const ids = orcEquipIds(s0);
    // serviço com vários equipamentos: uma manutenção por equipamento
    for (const eid of ids.length ? ids : ['']) {
      const s = ids.length > 1 ? Object.assign({}, s0, { equipId: eid }) : s0;
      const k = s.clienteId + '|' + eid;
      if (!map[k] || s.data > map[k].data || (s.data === map[k].data && (s.criado || 0) > (map[k].criado || 0)))
        map[k] = s;
    }
  }
  // data informada no cadastro do equipamento vale até um serviço concluído depois dela
  for (const c of db.clientes)
    for (const e of c.equipamentos || [])
      if (e.proxManut) {
        const k = c.id + '|' + e.id,
          s = map[k];
        if (!s || !(s.data > (e.proxManutEm || '')))
          map[k] = {
            id: 'eq:' + e.id,
            _eq: true,
            clienteId: c.id,
            equipId: e.id,
            data: s ? s.data : '',
            tipo: s ? s.tipo : '',
            proxima: e.proxManut
          };
      }
  const t = today();
  const out = [];
  for (const k in map) {
    const s = map[k];
    if (!s.proxima) continue;
    const c = cli(s.clienteId);
    if (!c) continue;
    const dias = diffDays(t, s.proxima);
    const ag = db.agendamentos
      .filter(
        a =>
          a.clienteId === s.clienteId &&
          a.status === 'agendado' &&
          a.data >= t &&
          (!a.equipId || !s.equipId || a.equipId === s.equipId)
      )
      .sort((a, b) => a.data.localeCompare(b.data))[0];
    out.push({
      serv: s,
      cliente: c,
      equip: equip(c, s.equipId),
      proxima: s.proxima,
      dias,
      agendado: ag || null,
      status: dias < 0 ? 'atrasada' : dias <= 30 ? 'proxima' : 'emdia'
    });
  }
  return out.sort((a, b) => a.proxima.localeCompare(b.proxima));
}
function manutTag(m) {
  if (m.agendado) return `<span class="tag pri">Agendada ${fdateShort(m.agendado.data)}</span>`;
  if (m.status === 'atrasada') return `<span class="tag bad">Atrasada ${-m.dias}d</span>`;
  if (m.status === 'proxima') return `<span class="tag warn">${m.dias === 0 ? 'Hoje' : 'Em ' + m.dias + 'd'}</span>`;
  return `<span class="tag ok">Em dia</span>`;
}
function orcTotal(o) {
  const sub = (o.itens || []).reduce((a, i) => a + (Number(i.qtd) || 0) * (Number(i.valor) || 0), 0);
  return Math.max(0, sub - (Number(o.desconto) || 0));
}
const ORC_ST = {
  pendente: ['Pendente', 'warn'],
  aprovado: ['Aprovado', 'ok'],
  recusado: ['Recusado', 'bad'],
  executado: ['Executado', 'pri']
};
