/* ================= INÍCIO ================= */
// chamado por src/lib/mepro/app.ts quando todos os arquivos estão carregados e há um usuário conectado
function iniciarMepro(conta) {
  const h = (location.hash || '').slice(1);
  if (TITLES[h]) st.view = h;
  usoInstrumentar(FBM);
  entrouNaNuvem(conta);
}
window.addEventListener('hashchange', () => {
  const h = location.hash.slice(1);
  if (TITLES[h] && h !== st.view) {
    st.view = h;
    render();
  }
});
