// ═══ Descanso (livro: Combate → Descanso) ═══
// Longo (7 h ou mais): 100% do HP e do MP. Curto (1 a 6 h): 1–2 h 25%, 3–5 h 50%, 6 h 75% do HP e do MP máximos.
// O limite de 2 descansos curtos a cada 24 h fica só no livro (o app não conta).
const REST_OPTS = [
  { k: 'c1', n: 'CURTO 1–2h', p: 0.25 }, { k: 'c3', n: 'CURTO 3–5h', p: 0.5 },
  { k: 'c6', n: 'CURTO 6h', p: 0.75 }, { k: 'longo', n: 'LONGO 7h+', p: 1 }
];
// porcentagem recuperada por horas de descanso (0 = menos de 1 hora)
const restPct = h => (h >= 7 ? 1 : h >= 6 ? 0.75 : h >= 3 ? 0.5 : h >= 1 ? 0.25 : 0);
// valor depois do descanso: soma a porcentagem do máximo (arredondada para cima), sem passar do máximo e sem baixar
function restGain(cur, max, p) {
  const c = Number(cur) || 0, m = Math.max(0, Number(max) || 0);
  if (p >= 1) return Math.max(c, m);
  return Math.max(c, Math.min(m, c + Math.ceil(m * p)));
}

// ═══ Atma: Sanidade passiva (livro: Atma Avatar → Sanidade) ═══
// Relógio: horas sem devorar; ao passar de 24 começa a perda. Ativo: o relógio anda 1:1 e perde 5/h.
// Parado (acordado, sem fazer nada): o relógio anda à metade (2 h reais = 1 h) e perde 2/h.
// Dormindo: o relógio anda 1:1 (as horas de sono contam para as 24 h), mas NÃO perde Sanidade.
const ATMA_SAN_TRIGGER = 24;
const ATMA_PASSIVE = { ativo: { clock: 1, loss: 5 }, parado: { clock: 0.5, loss: 2 }, sono: { clock: 1, loss: 0 } };
function atmaPassive(clock, hours, mode = 'ativo') {
  const m = ATMA_PASSIVE[mode] || ATMA_PASSIVE.ativo; const c0 = Math.max(0, rNum(clock)), h = Math.max(0, rNum(hours));
  const before = Math.max(0, ATMA_SAN_TRIGGER - c0) / m.clock; // horas reais até o gatilho
  const over = Math.max(0, h - before);                          // horas reais depois do gatilho
  return { clock: c0 + h * m.clock, loss: Math.floor(over * m.loss) };
}
// AP comprado com 100 MAGn: no máximo 1 por nível de Atma (nível do personagem) por dia
const atmaApDayMax = level => Math.max(1, Math.floor(rNum(level, 1)));

// ═══ Tempo de Recarga (contagem inclusiva) ═══
// Recarga N: usada na rodada R, volta na rodada R + N. 1 = uma vez por rodada; 2 = rodadas alternadas;
// 3 = duas rodadas sem uso. O contador começa em N e cai 1 no início de cada rodada; com 0 está pronto.
const cdNextRound = (useRound, cd) => rNum(useRound) + Math.max(0, rNum(cd));
const cdTick = cd => Math.max(0, rNum(cd) - 1);
