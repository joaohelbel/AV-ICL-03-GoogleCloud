// Todos os calculos financeiros ficam aqui (backend), nunca no Gemini.
const arred = (n) => Math.round(n * 100) / 100;

function resumir(movs) {
  let receitas = 0;
  let despesas = 0;
  for (const m of movs) {
    if (m.tipo === 'RECEITA') receitas += m.valor;
    else despesas += m.valor;
  }
  return { receitas: arred(receitas), despesas: arred(despesas), saldo: arred(receitas - despesas) };
}

function despesasPorCategoria(movs) {
  const porCategoria = {};
  for (const m of movs) {
    if (m.tipo !== 'DESPESA') continue;
    porCategoria[m.categoria] = (porCategoria[m.categoria] || 0) + m.valor;
  }
  for (const c of Object.keys(porCategoria)) porCategoria[c] = arred(porCategoria[c]);
  return porCategoria;
}

module.exports = { resumir, despesasPorCategoria };
