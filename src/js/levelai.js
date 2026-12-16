// ═══ Subida de nível inteligente (a regra está em rules/levelai.js) ═══
// Junta o que a ficha diz: atributos base, skills (acerto e fórmulas), ataque básico/armas e o uso real dos atributos
// (o.attrUse: cada teste, acerto e dano soma no atributo usado). Personagem: o aumento do arquétipo entra como preferência.
function attrUse(o, k, v = 1) {
  if (!o || typeof o !== 'object' || !ATTR_KEYS.includes(k)) return;
  o.attrUse ||= {}; o.attrUse[k] = Math.round((num(o.attrUse[k]) + v) * 100) / 100;
}
const ATTR_RE = /\((FOR|VIT|TEC|AGI|INT|MAG|CAR|SOR)\)|^Teste de (FOR|VIT|TEC|AGI|INT|MAG|CAR|SOR)\b/;
// atributos que aparecem numa fórmula ("2d8 + 1,5×MAG + Fogo" → MAG)
const formulaAttrs = f => parseFormula(f || '').filter(t => t.type === 'attr').map(t => [t.k, Math.abs(t.mult || 1)]);
const EFFECT_HIT = { Sorte: 'SOR', Magia: 'MAG', Força: 'FOR', Inteligência: 'INT', Vitalidade: 'VIT' };
function lvaiSkillWeights(o) {
  const w = {}; const add = (k, v) => { if (ATTR_KEYS.includes(k)) w[k] = (w[k] || 0) + v; };
  (o.skills || []).filter(s => !s.dormant).forEach(s0 => {
    const s = s0.category ? s0 : (findSkill?.(s0.name) || s0);
    if (!['Física', 'Mágica', 'Efeito', 'Suporte'].includes(s.category)) return;
    const v = 1 + 0.25 * num(s.tier);
    const h = s.category === 'Efeito' ? EFFECT_HIT[(s.effectRoll || '').match(/Acerto:\s*([A-Za-zÀ-ú]+)/)?.[1]] || 'SOR' : hitAttrOf(s);
    if (h) add(h, v); formulaAttrs(s.formula).forEach(([k, m]) => add(k, v * m));
  });
  const arms = (o.equip || []).filter(e => e.equipped && e.dmg);
  if (o.bonus && arms.length) arms.forEach(e => { add(weaponHitAttr(e), 1); formulaAttrs(e.dmg).forEach(([k, m]) => add(k, m)); });
  else { add('FOR', 0.5); formulaAttrs(o.bonus ? unarmedF(o) : demonAtk(o).f || ATK_DEFAULT).forEach(([k, m]) => add(k, 0.5 * m)); }
  return w;
}
// n atributos para subir; prefer: pesos extras
function smartAttrs(o, n, prefer = {}) {
  return lvaiPick({ attrs: o.attrs, skill: lvaiSkillWeights(o), use: o.attrUse || {}, prefer, keys: ATTR_KEYS, n, max: ATTR_MAX });
}
// por que essa escolha (texto curto para a janela de subida)
function smartWhy(o) {
  const sk = lvaiSkillWeights(o); const top = (m, n = 2) => Object.entries(m || {}).sort((a, b) => b[1] - a[1]).slice(0, n).map(x => x[0]);
  const parts = [top(sk).length ? `skills/ataque: ${top(sk).join(', ')}` : '', top(o.attrUse).length ? `mais usados: ${top(o.attrUse).join(', ')}` : ''];
  return parts.filter(Boolean).join(' · ');
}
