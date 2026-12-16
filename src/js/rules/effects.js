// ═══ REGRAS · efeitos de status (aplicar, sair, rodadas) ═══
// Regra pura (ver rules/costs.js). A tabela de efeitos (livro ou do mestre) fica em data.js e entra aqui por parâmetro.

const EFFECT_MAX_ROUNDS = 3;     // ninguém fica preso no mesmo efeito por mais de 3 rodadas (salvo exceções)
const EFFECT_EASE_PER_ROUND = 6; // a dificuldade para sair cai 6 por rodada
const EFFECT_MIN_DIFF = 25;      // dificuldade mínima
const EFFECT_AFF_APPLY = 2;      // ao aplicar, cada +1 de afinidade no elemento vale 2% (para quem aplica e para quem resiste)

// limite de rodadas do efeito (0 = sem limite: Veneno, Adormecer, Possessão, Petrificação)
const effectLimit = e => (e && e.lim !== undefined ? e.lim : EFFECT_MAX_ROUNDS);
// soma de uma expressão do livro como "SOR + MAG" ou "SOR ou FOR + MAG ou FOR" (em "ou" vale o maior; só siglas de atributo contam)
function attrExprSum(expr, attrs) {
  return String(expr || '').split('+').reduce((tot, part) => {
    const ks = part.split(/\bou\b/).map(s => s.trim()).filter(k => /^[A-Z]{3}$/.test(k));
    return tot + (ks.length ? Math.max(...ks.map(k => Number(attrs?.[k]) || 0)) : 0);
  }, 0);
}
// o MAIOR dos atributos citados numa expressão do livro ("SOR + MAG" → o maior entre SOR e MAG)
function attrExprMax(expr, attrs) {
  const ks = String(expr || '').match(/\b[A-Z]{3}\b/g) || [];
  return ks.length ? Math.max(...ks.map(k => Number(attrs?.[k]) || 0)) : 0;
}
// Dificuldade para sair (auditoria #7, opção A): 25 + nível do lançador + afinidade dele no elemento
// + o MAIOR atributo de "sair" dele (total) − atributo de resistência do alvo (total). Mínimo 25; cai 6 por rodada.
// Entre dois personagens equivalentes, sair fica perto de 50% / 64% / 76% nas rodadas 1, 2 e 3 (nível baixo: o mínimo 25 segura).
const EFFECT_DIFF_BASE = 25;
const effectBaseDiff = (exitMax, casterLevel, casterAff, targetRes) => Math.max(EFFECT_MIN_DIFF,
  EFFECT_DIFF_BASE + (Number(exitMax) || 0) + (Number(casterLevel) || 0) + (Number(casterAff) || 0) - (Number(targetRes) || 0));
const effectExitDiff = (e, casterAttrs, casterLevel, casterAff = 0, targetRes = 0) =>
  effectBaseDiff(attrExprMax(e?.exit, casterAttrs), casterLevel, casterAff, targetRes);
// afinidade de alguém no elemento (grupo) do efeito: Nervos, Mente ou Maldição
const effectAffOf = (e, o) => Number(o?.aff?.[e?.g]?.v) || 0;
// dificuldade na rodada atual: cai 6 por rodada já passada, nunca abaixo de 25
const effectDiffNow = (diff, age) => Math.max(EFFECT_MIN_DIFF, (Number(diff) || EFFECT_MIN_DIFF) - EFFECT_EASE_PER_ROUND * (Number(age) || 0));
// atributo de resistência do alvo para sair (valor total; em "ou" vale o maior)
const effectResistVal = (e, attrs) => attrExprSum(e?.res, attrs);
// bônus do alvo para sair: d50 + nível do alvo + afinidade dele no elemento (a resistência dele já saiu da dificuldade)
const effectEscapeBonus = (e, attrs, level, aff) => (Number(level) || 0) + (Number(aff) || 0);
// efeito novo; def = definição da tabela (pode faltar). rounds null = sem limite de rodadas
function effectMake(def, n, diff, rounds = EFFECT_MAX_ROUNDS) {
  const lim = effectLimit(def);
  const r = lim ? rClamp(rNum(rounds, EFFECT_MAX_ROUNDS), 1, 9) : null;
  return { n, rounds: r, diff: Math.max(EFFECT_MIN_DIFF, rNum(diff, EFFECT_MIN_DIFF)), age: 0 };
}
// fim de rodada: conta uma rodada em cada efeito (a dificuldade cai pela idade) e separa os que acabaram.
// Muda os efeitos que ficam (rounds/age) e devolve { kept, gone } com os nomes dos que saíram.
function effectTick(list) {
  (list || []).forEach(e => { if (e.rounds != null) e.rounds -= 1; e.age = (Number(e.age) || 0) + 1; });
  const over = e => e.rounds != null && e.rounds <= 0;
  return { kept: (list || []).filter(e => !over(e)), gone: (list || []).filter(over).map(e => e.n) };
}
