// ═══ REGRAS · combate: ordem do dano, reduções, morte instantânea, escudo contra efeitos, TdC ═══
// Regra pura (ver rules/costs.js): sem tela nem estado, tudo por parâmetro.

// ── ordem do dano (livro: Combate → Ordem do Dano) ──
// (1) dano rolado com atributo e afinidade; (2) bônus em % SOMADOS (crítico, fraqueza, Taru/Maka, Rakunda…) e aplicados uma vez;
// (3) resistência ×0,5; (4) reduções em % somadas (Rakukaja, Guard), no máximo −75%; (5) reduções fixas (RD, Resiliência,
// VIT do Guard, Aura de Batalha), que nunca tiram mais que metade do dano restante; (6) mínimo 1 (quem chama arredonda).
const DMG_CRIT = 0.5, DMG_WEAK = 0.5, DMG_BUFF = 0.25;
const DMG_RED_MAX = 0.75;  // reduções percentuais somadas: no máximo −75%
const DMG_FLAT_MAX = 0.5;  // reduções fixas: no máximo metade do dano que sobrou
function damageSteps({ raw = 0, pct = 0, weak = false, res = false, red = 0, half = false, flat = 0 } = {}) {
  let d = rNum(raw);
  const bonus = rNum(pct) + (weak ? DMG_WEAK : 0);
  d *= Math.max(0, 1 + bonus);
  if (res) d *= 0.5;
  const r = rClamp(rNum(red), 0, DMG_RED_MAX); d *= 1 - r;
  if (half) d *= 0.5; // Defesa empatada: metade vai para o equipamento
  const f = Math.min(Math.max(0, rNum(flat)), d * DMG_FLAT_MAX); d -= f;
  return { dmg: d, bonus, red: r, flat: f };
}
// buff de Raku no alvo: positivo (Rakukaja) reduz 25% por aplicação; negativo (Rakunda) soma +25% por aplicação aos bônus
const rakuSplit = v => { v = rNum(v); return v > 0 ? { red: DMG_BUFF * v, pct: 0 } : { red: 0, pct: DMG_BUFF * -v }; };
// texto da Redução de Dano ("3 + 2", "5", "5 de redução") → número
function rdNum(txt) {
  const s = String(txt ?? '').trim(); if (!s) return 0;
  if (/^[\d\s+.,]+$/.test(s)) return s.split('+').reduce((a, p) => a + rNum(p.trim()), 0);
  return rNum(s.match(/\d+(?:[.,]\d+)?/)?.[0]);
}
// Aura de Batalha: reduz 5 + metade do nível de todo dano recebido (conta como redução fixa)
const auraFlat = level => 5 + Math.floor(rNum(level, 1) / 2);
// Resiliência I e II: redução fixa pelo nível
const RESIL1_LEVELS = [2, 4, 6, 7, 9, 11, 14, 17, 20, 23, 26, 30];
const RESIL2_LEVELS = [3, 5, 7, 9, 11, 14, 17, 21, 24, 27];
const resil1Rd = lv => 1 + RESIL1_LEVELS.filter(x => rNum(lv, 1) >= x).length;
const resil2Rd = lv => 2 + RESIL2_LEVELS.filter(x => rNum(lv, 1) >= x).length;

// ── habilidades que sempre causam dano crítico: geram Mais Um!, mas nunca devolvem MP ──
const alwaysCrit = s => /sempre causa(m)? dano crítico/i.test(String(s?.desc || ''));

// ── morte instantânea (Hama, Mudo, Mamudo…): ──
// d100 + SOR do lançador (total) + afinidade dele no elemento − SOR do alvo (total) − afinidade do alvo ≥ 101 − chance da habilidade.
// Guard tira 10. A chance é a da habilidade (15% Hama/Mudo); a afinidade só entra na jogada.
const INSTAKILL_GUARD = 10;
const instakillMod = ({ sor = 0, aff = 0, tsor = 0, taff = 0, guard = false } = {}) =>
  rNum(sor) + rNum(aff) - rNum(tsor) - rNum(taff) - (guard ? INSTAKILL_GUARD : 0);
const instakillNeed = chance => 101 - rNum(chance);
const isInstakill = s => /semi-?morte|morte instant[âa]nea|insta-?kill|OH-?KO/i.test(String(s?.desc || ''));
// chance de morte instantânea escrita na habilidade ("com 15(+2*Luz)% de chance", "20% de chance de causar OHKO")
const instakillChance = s => rNum(String(s?.desc || '').match(/(\d+)\s*(?:\([^)]*\))?\s*%/)?.[1], rNum(s?.chance, 15));

// ── escudo contra efeitos: "X% a menos de chance de receber" = X pontos no d100; somados, no máximo 50 ──
const EFFECT_SHIELD_MAX = 50;
const EFFECT_SHIELD_GUARD = 20;
const effectShield = parts => Math.min(EFFECT_SHIELD_MAX, (parts || []).reduce((s, v) => s + Math.max(0, rNum(v)), 0));
// pontos de escudo de passivas da ficha contra um efeito: Máscara Infernal (20 em todos), Resistir <Efeito> (40 naquele)
function passiveShield(skillNames, effectName) {
  const fold = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const names = (skillNames || []).map(fold); const ef = fold(effectName); const out = [];
  if (names.includes('mascara infernal')) out.push(20);
  if (ef && names.includes('resistir ' + ef)) out.push(40);
  return out;
}

// ── TdC: bônus vêm só de Marcos e vantagens; no máximo +2 por habilidade; o TdC final fica entre −5 e +5.
// O tipo da ação (Padrão entre −3 e +3, Bônus em +4/+5) é o do TdC BASE: bônus nunca transformam Padrão em Bônus.
const TDC_BONUS_MAX = 2;
const tdcBonusClamp = v => rClamp(Math.round(rNum(v)), 0, TDC_BONUS_MAX);
const tdcFinal = (base, bonus) => rClamp(rNum(base) + tdcBonusClamp(bonus), -5, 5);
const tdcAction = base => (rNum(base) >= 4 ? 'Bônus' : rNum(base) < -3 ? 'Duas Padrão' : 'Padrão');

// ── rolagem extra / vantagem: no máximo 2 rolagens extras; −1 = desvantagem (role 2, fica o menor) ──
const EXTRA_MAX = 2;
const extraClamp = v => rClamp(Math.round(rNum(v)), -1, EXTRA_MAX);

// ── Caído (no chão; não é o HP 0): −4 na ESQ e na DEF (escala do d50); levantar custa metade do deslocamento ──
const PRONE_PEN = 4;

// ── Devil Summoner: os demônios invocados não rolam iniciativa; agem logo depois do turno do summoner ──
// list já em ordem de iniciativa; ownerOf(x) = id do summoner de x (ou null). Quem não tem dono na lista fica onde está.
function followOwners(list, ownerOf) {
  const ids = new Set((list || []).map(x => x.id));
  const kids = (list || []).filter(x => { const o = ownerOf(x); return !!o && o !== x.id && ids.has(o); });
  const out = [];
  (list || []).filter(x => !kids.includes(x)).forEach(x => { out.push(x); kids.filter(k => ownerOf(k) === x.id).forEach(k => out.push(k)); });
  return out;
}

// ── Cura em quem está com HP negativo (livro: Morte): leva o HP até no máximo 0 e estabiliza; a próxima cura é normal ──
function healFromDown(before, amount, max) {
  const b = rNum(before), v = Math.max(0, rNum(amount));
  if (b < 0) return { hp: Math.min(0, b + v), stable: true };
  return { hp: Math.min(rNum(max), b + v), stable: false };
}

// ── Invocar no meio da luta (cmblin.js) ──
// entra pela iniciativa, antes do primeiro que tem menos (empate: o desempate maior); a vez continua com quem estava
// agindo. Se entrou antes da vez atual, só age na próxima rodada (now = false): invocar nunca dá um turno extra
function initInsert(list, e, turn) {
  const arr = (list || []).slice(); const t = rNum(turn);
  let i = arr.findIndex(y => rNum(y.init) < rNum(e.init) || (rNum(y.init) === rNum(e.init) && rNum(y.initTie) < rNum(e.initTie)));
  if (i < 0) i = arr.length;
  arr.splice(i, 0, e);
  return { list: arr, turn: i <= t && arr.length > 1 ? t + 1 : t, now: i > t };
}
// sai da luta (desinvocar): a vez continua com quem estava agindo; se quem saiu era o da vez, passa ao seguinte
function listRemove(list, id, turn) {
  const arr = (list || []).slice(); const i = arr.findIndex(y => y.id === id); const t = rNum(turn);
  if (i < 0) return { list: arr, turn: t, gone: null, at: -1 };
  const [gone] = arr.splice(i, 1);
  const nt = i < t ? t - 1 : t;
  return { list: arr, turn: arr.length ? Math.min(nt, arr.length - 1) : 0, gone, at: i };
}
// livro (Ação de Invocação): ação bônus + ação padrão, até 2 invocações por rodada; quem voltou ao COMP nesta rodada
// só volta na próxima (sem laço de invocar/desinvocar para limpar estado)
const SUMMON_PER_ROUND = 2;
function summonBlock({ used = 0, downHp = false, benchedRound = null, round = 1, already = false, full = false } = {}) {
  if (downHp) return 'Caído (HP 0): cure antes de invocar.';
  if (benchedRound !== null && rNum(benchedRound) === rNum(round)) return 'Voltou ao COMP nesta rodada: só na próxima.';
  if (already) return '';
  if (rNum(used) >= SUMMON_PER_ROUND) return `Já invocou ${SUMMON_PER_ROUND} nesta rodada (ação bônus + ação padrão).`;
  if (full) return 'Limite de demônios invocados da linhagem.';
  return '';
}
