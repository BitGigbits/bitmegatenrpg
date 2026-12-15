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

// ═══ dano com mais de um elemento ═══
// Ex.: Estaca de Pedra (3d6 + FOR + Terra + Perfurante) causa dano de Terra e de Perfurante.
// O elemento principal é o da skill; os outros são os elementos de dano citados na fórmula.
// O dano é dividido em partes iguais (metade/metade com dois); o custo só usa a afinidade do principal.
function skillDamageEls(main, formula, damageEls) {
  const out = main ? [main] : [];
  const words = String(formula || '').split(/[^A-Za-zÀ-ÿ]+/);
  damageEls.forEach(el => { if (words.includes(el) && !out.includes(el)) out.push(el); });
  return out;
}
// divide o total entre os elementos; a sobra do arredondamento fica no principal
function damageSplit(total, els) {
  const n = els.length; if (n < 2) return els.map(el => ({ el, v: total }));
  const part = Math.floor(total / n);
  return els.map((el, i) => ({ el, v: i === 0 ? total - part * (n - 1) : part }));
}
