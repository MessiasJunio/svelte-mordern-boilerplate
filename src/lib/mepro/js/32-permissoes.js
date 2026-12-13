/* ================= PERMISSÕES POR FUNÇÃO ================= */
const GUARDS = {
  clientes: ['formCliente', 'saveCliente', 'formEquip', 'saveEquip'],
  orcamentos: ['formOrc', 'saveOrc', 'setOrc', 'dupOrc'],
  agenda: ['formAgenda', 'saveAgenda', 'cancelAgenda', 'reabrirAgenda'],
  servicos: [
    'formServico',
    'saveServico',
    'concluirAgenda',
    'execOrc',
    'adiarManut',
    'reabrirOS',
    'confirmarReabrirOS'
  ],
  financeiro: ['marcarPago', 'confirmarPago', 'formDespesa', 'saveDespesa', 'delDespesa'],
  excluir: ['delCliente', 'delEquip', 'delAgenda', 'delOrc', 'delServico']
};
for (const [perm, fns] of Object.entries(GUARDS))
  for (const n of fns) {
    const f = window[n];
    if (typeof f !== 'function') throw new Error('guard ' + n);
    window[n] = function (...a) {
      if (!pode(perm)) {
        toast('Seu perfil não tem permissão para isso');
        return;
      }
      return f.apply(this, a);
    };
  }

setInterval(() => {
  if (typeof st === 'undefined' || !st.user || !['inicio', 'agenda'].includes(st.view)) return;
  if ($('sheet').classList.contains('open')) return;
  agendarRender();
}, 60000);
