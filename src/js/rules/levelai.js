// ═══ Subida de nível inteligente: quais atributos recebem os pontos (regra pura, sem DOM e sem S) ═══
// Nota de cada atributo = base + skills + uso:
//   base   (0 a 1): o quanto o atributo já se destaca na ficha (o base costuma dizer no que ele é bom, mas não é regra)
//   skills (0 a 1): parte dos pesos vindos das skills, do ataque básico e das armas (acerto e atributos das fórmulas)
//   uso    (0 a 1): parte dos testes, acertos e danos que de fato usaram o atributo
//   prefer: pesos extras (ex.: o aumento de atributos escolhido no arquétipo do personagem)
// Cada ponto já dado no mesmo atributo reduz a nota (×0,55): a subida não joga tudo num atributo só.
const LVAI_W = { base: 1, skill: 1.6, use: 1.4, prefer: 0.8, again: 0.55, jitter: 0.12 };

function lvaiShare(map, keys) {
  const tot = keys.reduce((s, k) => s + Math.max(0, Number(map?.[k]) || 0), 0);
  const out = {}; keys.forEach(k => { out[k] = tot ? Math.max(0, Number(map?.[k]) || 0) / tot : 0; }); return out;
}
function lvaiScores({ attrs = {}, skill = {}, use = {}, prefer = {}, keys }) {
  const vals = keys.map(k => Number(attrs[k]) || 0); const lo = Math.min(...vals), hi = Math.max(...vals);
  const sk = lvaiShare(skill, keys), us = lvaiShare(use, keys), pf = lvaiShare(prefer, keys);
  const out = {};
  keys.forEach(k => {
    const base = hi > lo ? ((Number(attrs[k]) || 0) - lo) / (hi - lo) : 0.5;
    out[k] = LVAI_W.base * base + LVAI_W.skill * sk[k] * keys.length / 2 + LVAI_W.use * us[k] * keys.length / 2 + LVAI_W.prefer * pf[k] * keys.length / 2;
  });
  return out;
}
// n pontos; max: teto do atributo; rnd: função 0–1 (para dar um pouco de variedade; sem ela, sempre a mesma escolha)
function lvaiPick({ attrs = {}, skill = {}, use = {}, prefer = {}, keys, n = 1, max = Infinity, rnd = null }) {
  const sc = lvaiScores({ attrs, skill, use, prefer, keys }); const got = {}; const out = [];
  for (let i = 0; i < n; i++) {
    const ok = keys.filter(k => (Number(attrs[k]) || 0) + (got[k] || 0) < max); if (!ok.length) break;
    const v = {}; ok.forEach(k => { v[k] = sc[k] * Math.pow(LVAI_W.again, got[k] || 0) * (rnd ? 1 - LVAI_W.jitter + 2 * LVAI_W.jitter * rnd() : 1); });
    const k = ok.reduce((a, b) => (v[b] > v[a] ? b : a)); out.push(k); got[k] = (got[k] || 0) + 1;
  }
  return out;
}
