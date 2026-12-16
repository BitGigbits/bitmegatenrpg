// ═══ Relatório de Personagem: contas puras (sem DOM), testadas em tests/regras.unit.mjs ═══
// Faixa da ficha contra a referência: abaixo / média / acima, com margem de 15% em volta da média.
const REP_BAND = 0.15;
function repStats(vals) {
  const v = (vals || []).map(x => rNum(x)); if (!v.length) return { mean: 0, min: 0, max: 0, n: 0 };
  return { mean: v.reduce((a, b) => a + b, 0) / v.length, min: Math.min(...v), max: Math.max(...v), n: v.length };
}
// lowBetter: valores em que menos é melhor (fraquezas, custo) invertem a leitura
function repBand(value, vals, lowBetter = false) {
  const st = repStats(vals); const x = rNum(value);
  if (!st.n) return { ...st, band: 'media' };
  const gap = Math.max(Math.abs(st.mean) * REP_BAND, 0.5); // perto de zero a margem mínima é meio ponto
  let band = x > st.mean + gap ? 'acima' : x < st.mean - gap ? 'abaixo' : 'media';
  if (lowBetter && band !== 'media') band = band === 'acima' ? 'abaixo' : 'acima';
  return { ...st, band };
}
// termos já resolvidos: { dice: [n, s], k } (k = multiplicador com sinal) ou { v } (valor fixo com sinal)
function repRange(terms) {
  let min = 0, avg = 0, max = 0;
  (terms || []).forEach(t => {
    if (t.dice) {
      const [n, s] = t.dice; const k = rNum(t.k, 1); if (!(n > 0 && s > 0)) return;
      const lo = n * k, hi = n * s * k; min += Math.min(lo, hi); max += Math.max(lo, hi); avg += n * (s + 1) / 2 * k;
    } else { const v = rNum(t.v); min += v; avg += v; max += v; }
  });
  return { min, avg, max };
}
// chance de acerto no d50 (1 sempre erra, 50 sempre acerta; crítico a partir de critFrom acerta sempre)
// mode 'esq': total ≥ ESQ acerta; 'def': total > DEF acerta, empate = metade do dano
// pct: bônus aditivo do dano (fraqueza +0,5); o crítico soma +0,5 ao mesmo bônus (regra do dano aditivo)
function repHit(mod, target, mode = 'esq', critFrom = 50, pct = 0) {
  let hit = 0, half = 0, crit = 0, factor = 0; const cf = rClamp(Math.round(rNum(critFrom, 50)), 2, 50);
  for (let r = 1; r <= 50; r++) {
    if (r === 1) continue;
    const t = r + rNum(mod);
    if (r >= cf) { crit++; hit++; factor += 1 + rNum(pct) + DMG_CRIT; continue; }
    if (r === 50 || (mode === 'esq' ? t >= target : t > target)) { hit++; factor += 1 + rNum(pct); continue; }
    if (mode !== 'esq' && t === rNum(target)) { half++; factor += (1 + rNum(pct)) * 0.5; }
  }
  return { hit: hit / 50, half: half / 50, crit: crit / 50, factor: factor / 50 };
}
// o alvo escolhe a defesa que mais protege: fica o menor fator entre ESQ e DEF
function repHitBest(mod, esq, def, critFrom = 50, pct = 0) {
  const a = repHit(mod, esq, 'esq', critFrom, pct), b = repHit(mod, def, 'def', critFrom, pct);
  return a.factor <= b.factor ? { ...a, mode: 'esq' } : { ...b, mode: 'def' };
}
// quantas vezes o MP cheio paga a skill (custo 0 = sem limite)
const repCasts = (mp, cost) => (rNum(cost) > 0 ? Math.floor(rNum(mp) / rNum(cost)) : Infinity);
