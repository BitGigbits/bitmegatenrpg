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
