// ═══ REGRAS · custos de skill ═══
// Arquivos em rules/ são regra pura: sem tela, sem estado (S/UI), sem sorteio. Recebem tudo por parâmetro.
// Rodam no navegador e direto no Node (tests/regras.unit.mjs), por isso trazem os próprios ajudantes (rNum, rClamp).

// número do livro: aceita vírgula; vazio/ruim vira o padrão
const rNum = (v, d = 0) => {
  if (v === null || v === undefined || v === '') return d;
  const n = Number(String(v).replace(',', '.'));
  return Number.isFinite(n) ? n : d;
};
const rClamp = (v, a, b) => Math.max(a, Math.min(b, v));

// custo numérico (MP/HP) do texto do livro: "6", "5% do Máximo" (a porcentagem é do máximo, arredondada para cima)
function costValue(str, max) {
  if (!str) return 0;
  const p = String(str).match(/(\d+(?:[.,]\d+)?)\s*%/);
  if (p) return Math.ceil(max * rNum(p[1]) / 100);
  return rNum(String(str).match(/\d+(?:[.,]\d+)?/)?.[0]);
}
// custo pela afinidade (regra do mestre, vale para personagens e demônios):
// −15% a cada +2 de afinidade no elemento (máx. −75% com +10); +15% a cada −1 (máx. +150% com −10)
function affCostMult(v) {
  v = rClamp(rNum(v), -10, 10);
  if (v > 0) return 1 - 0.15 * Math.floor(v / 2);
  if (v < 0) return 1 + 0.15 * -v;
  return 1;
}
// custo final: base × multiplicador, arredondado; nunca abaixo de 1 (custo 0 continua 0)
const costApply = (base, mult) => (base ? Math.max(1, Math.round(base * mult)) : 0);
