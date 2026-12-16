// ═══ GERADOR DE PERSONAGEM: ficha completa em um clique (jogador com pressa ou NPC do mestre) ═══
// Segue as mesmas regras da criação (5d6 com os 2 do meio, 25 pontos, aumento do arquétipo, HP/MP, perícias 3-3-2-2-1-1,
// 5 proficiências, rolagens de afinidade, vantagens de peso 2, habilidades da linhagem) e sobe de nível pelo LEVEL UP de verdade.

// funções (papéis no grupo): atributos que importam, que skills combinam, perícias, proficiências e arquétipos preferidos
const GEN_ROLES = [
  { k: 'cura', n: 'Anjo da Guarda', d: 'Suporte de cura: mantém o grupo de pé.', at: ['MAG', 'INT', 'VIT'], sk: s => s.element === 'Cura' || !!s.heal,
    per: ['Cura', 'Sobrenatural', 'Psicologia', 'Percepção'], prof: ['Armas Leves', 'Escudo'], arch: ['Feiticeiro', 'Guardião'], heal: 3 },
  { k: 'buff', n: 'Estrategista', d: 'Suporte de efeito: buffs, debuffs e paredes.', at: ['INT', 'MAG', 'AGI'],
    sk: s => s.category === 'Suporte' && s.element !== 'Cura',
    per: ['Investigação', 'Engenho', 'Percepção', 'Demonologia'], prof: ['Estratégia', 'Armas de Fogo'], arch: ['Feiticeiro', 'Trapaceiro'] },
  { k: 'efeito', n: 'Flagelo', d: 'Personagem de efeito: veneno, sono, medo, charme.', at: ['MAG', 'SOR', 'INT'], sk: s => s.category === 'Efeito',
    per: ['Sobrenatural', 'Enganação', 'Intuição', 'Furtividade'], prof: ['Armas Leves', 'Arremesso'], arch: ['Trapaceiro', 'Feiticeiro'] },
  { k: 'fisico', n: 'Lâmina Rubra', d: 'Ataque físico corpo a corpo.', at: ['FOR', 'TEC', 'AGI'], sk: s => s.category === 'Física',
    per: ['Aeróbico', 'Impulsão', 'Acrobacia', 'Intimidação'],
      prof: ['Armas Versáteis', 'Armas Marciais', 'Armas Pesadas'], arch: ['Polímata', 'Batedor'] },
  { k: 'tiro', n: 'Olho de Falcão', d: 'Ataque à distância: armas de fogo e arcos.', at: ['TEC', 'AGI', 'SOR'],
    sk: s => s.category === 'Física' && s.element === 'Perfurante',
    per: ['Percepção', 'Furtividade', 'Iniciativa', 'Sobrevivência'], prof: ['Armas de Fogo', 'Armas de Longo Alcance'], arch: ['Batedor', 'Trapaceiro'] },
  { k: 'magico', n: 'Arcano', d: 'Ataque mágico elemental.', at: ['MAG', 'INT', 'AGI'], sk: s => s.category === 'Mágica',
    per: ['Sobrenatural', 'História', 'Percepção', 'Demonologia'], prof: ['Armas Leves', 'Arremesso'], arch: ['Feiticeiro'] },
  { k: 'misto', n: 'Espada Rúnica', d: 'Misto: golpes físicos e magia.', at: ['FOR', 'MAG', 'TEC'], sk: s => ['Física', 'Mágica'].includes(s.category),
    per: ['Aeróbico', 'Sobrenatural', 'Acrobacia', 'Percepção'], prof: ['Armas Versáteis', 'Armas Leves'], arch: ['Polímata'] },
  { k: 'tanque', n: 'Bastião', d: 'Tanque: aguenta o golpe e protege os outros.', at: ['VIT', 'FOR', 'SOR'],
    sk: s => /Parede|Provocar/.test(s.name) || (s.category === 'Física' && s.element === 'Impacto'),
    per: ['Fortitude', 'Intimidação', 'Aeróbico', 'Percepção'], prof: ['Escudo', 'Armaduras Pesadas', 'Armas Pesadas'], arch: ['Guardião'], armor: true },
  { k: 'coringa', n: 'Coringa', d: 'All-rounder: um pouco de tudo.', at: ['AGI', 'VIT', 'MAG'], sk: () => true,
    per: ['Percepção', 'Iniciativa', 'Investigação', 'Lábia'], prof: ['Armas Versáteis', 'Armas de Fogo'], arch: ['Polímata', 'Batedor'] },
  { k: 'carisma', n: 'Voz de Ouro', d: 'Carismático: negociação, charme e liderança.', at: ['CAR', 'MAG', 'SOR'],
    sk: s => ['Efeito', 'Suporte'].includes(s.category),
    per: ['Lábia', 'Enganação', 'Psicologia', 'Intimidação'], prof: ['Armas Leves', 'Idiomas'], arch: ['Trapaceiro', 'Guardião'] },
  { k: 'sombra', n: 'Sombra', d: 'Furtivo: infiltração, golpes rápidos e fuga.', at: ['AGI', 'TEC', 'SOR'],
    sk: s => (s.category === 'Física' && ['Corte', 'Perfurante'].includes(s.element)) || s.category === 'Efeito',
    per: ['Furtividade', 'Prestidigitação', 'Acrobacia', 'Enganação'], prof: ['Armas Leves', 'Arremesso'], arch: ['Trapaceiro', 'Batedor'] },
  { k: 'caos', n: 'Caos Puro', d: 'Tudo no dado, sem plano nenhum.', at: [], sk: () => true, per: [], prof: [], arch: [] }
];
const GEN_FIRST = ['Akira', 'Ren', 'Yuki', 'Kaito', 'Hana', 'Sora', 'Rin', 'Daichi', 'Mei', 'Hikaru', 'Aoi', 'Kenji', 'Nao', 'Shin', 'Emi',
  'Lia', 'Caio', 'Iris', 'Davi', 'Nina', 'Theo', 'Luna', 'Rafa', 'Bia', 'Enzo', 'Maya', 'Igor', 'Vera', 'Leon', 'Alex', 'Kim', 'Sasha'];
const GEN_LAST = ['Kuzunoha', 'Takeda', 'Mori', 'Sakamoto', 'Kurosawa', 'Amano', 'Hayashi', 'Shirogane', 'Fujiwara', 'Tsukishima',
  'Duarte', 'Vasconcelos', 'Moreau', 'Novak', 'Castelo', 'Valente', 'Ferraz', 'Kovac', 'Lindqvist', 'Abara', 'Okafor', 'Reyes'];
const genPick = a => a[rnd(a.length) - 1];
const genShuffle = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = rnd(i + 1) - 1; [b[i], b[j]] = [b[j], b[i]]; } return b; };
const genName = () => `${genPick(GEN_FIRST)} ${genPick(GEN_LAST)}`;
const genRoleOf = c => GEN_ROLES.find(r => r.k === c?.genRole) || null;
// média de uma fórmula de dados ("4d6" → 14)
const genAvg = f => parseFormula(f).reduce((s, t) => s + (t.type === 'dice' ? t.n * (t.s + 1) / 2 : t.type === 'n' ? t.v * t.sg : 0), 0);
// ordem dos atributos: os da função primeiro, o resto embaralhado
const genAttrOrder = role => [...role.at, ...genShuffle(ATTR_KEYS.filter(k => !role.at.includes(k)))];

// atributos: 8 × 5d6 (ficam os 2 do meio), maiores nos atributos da função; 25 pontos (máx. 5 cada); Demi-Fiend +5; aumento do arquétipo
function genAttrs(c, role) {
  const z = { vals: [], dice: [], assign: {}, points: blankAttrs(0), demi: blankAttrs(0), bonusIdx: 0 };
  const r = Array.from({ length: 8 }, (_, i) => roll5d6mid(i)); z.vals = r.map(x => x.v); z.dice = r.map(x => x.d);
  const order = role.at.length ? genAttrOrder(role) : genShuffle(ATTR_KEYS); const big = z.vals.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]);
  order.forEach((k, j) => { z.assign[k] = big[j][1]; });
  let left = 25; const give = (k, n) => { const add = Math.min(n, 5 - z.points[k], left); z.points[k] += add; left -= add; };
  if (role.at.length) { give(order[0], 5); give(order[1], 5); give(order[2], 4); }
  for (let n = 0; left > 0 && n < 500; n++) give(genPick(role.at.length ? order.slice(3) : ATTR_KEYS), 1);
  const L = lineageOf(c); if (L.extraAttr) rollDice(L.extraAttr, 8).forEach(i => { z.demi[ATTR_KEYS[i - 1]] += 1; });
  const A = archetypeOf(c); const w = k => [3, 2, 1][role.at.indexOf(k)] || 0;
  const score = b => Object.entries(b).reduce((s, [k, v]) => s + v * w(k), 0);
  z.bonusIdx = role.at.length ? A.bonus.map((b, i) => [score(b), i]).sort((a, b) => b[0] - a[0])[0][1] : rnd(A.bonus.length) - 1;
  const b = A.bonus[z.bonusIdx] || {};
  c.attrs = {}; ATTR_KEYS.forEach(k => { c.attrs[k] = num(z.vals[z.assign[k]]) + z.points[k] + z.demi[k] + num(b[k]); }); c.bonusChoice = z.bonusIdx;
  return z;
}
// HP/MP iniciais: a opção que combina com a função (mágicos querem MP); re-rola os 1 uma vez, como na criação
function genHpMp(c, role, z) {
  const A = archetypeOf(c); const mp = ['MAG', 'INT'].includes(role.at[0]) || role.at[1] === 'MAG';
  const best = list => role.at.length ? list.map((o, i) => [(genAvg(o.mp) - genAvg(o.hp)) * (mp ? 1 : -1), i])
    .sort((a, b) => b[0] - a[0])[0][1] : rnd(list.length) - 1;
  c.start = best(A.start); c.growth = best(A.growth); const st = A.start[c.start];
  z.hpDice = rollStartPart(st.hp, c.attrs.VIT, `HP inicial · ${st.hp} + VIT`); z.mpDice = rollStartPart(st.mp, c.attrs.MAG, `MP inicial · ${st.mp} + MAG`);
  [z.hpDice, z.mpDice].forEach(x => { if (!x.dice.includes(1)) return;
    const s = Math.max(...parseFormula(x.formula).filter(t => t.type === 'dice').map(t => t.s));
    x.dice = x.dice.map(v => (v === 1 ? die(s) : v)); x.total = x.dice.reduce((a, v) => a + v, 0) + x.flat + x.bonus; z.rerolledOnes = true; });
  c.hp = { cur: z.hpDice.total, max: z.hpDice.total }; c.mp = { cur: z.mpDice.total, max: z.mpDice.total };
}
// perícias 3-3-2-2-1-1 (as da função primeiro, depois as do melhor atributo) e 5 proficiências com pelo menos uma de arma
function genPerProf(c, role) {
  const mod = k => attrMod(c.attrs[k]);
  const rest = PERICIAS.filter(p => !role.per.includes(p.n)).sort((a, b) => mod(b.a) - mod(a.a) || rnd(3) - 2).map(p => p.n);
  const list = role.per.length ? [...role.per, ...rest] : genShuffle(PERICIAS.map(p => p.n));
  c.pericias = {}; [3, 3, 2, 2, 1, 1].forEach((lv, i) => { c.pericias[list[i]] = lv; });
  const weap = PROFICIENCIAS.filter(p => p.w).map(p => p.n); const all = PROFICIENCIAS.map(p => p.n);
  const prof = [...new Set([...role.prof, ...genShuffle(all)])].filter(n => all.includes(n)).slice(0, 5);
  if (!prof.some(n => weap.includes(n))) prof[4] = genPick(weap);
  c.proficiencias = prof;
}
// a limitação de tiers do arquétipo deixa ter esta skill neste nível?
function genSkillOk(c, s) {
  const { lim } = archLimits(archetypeOf(c)); if (!lim || !s.tier || !lim[s.category]) return true;
  const need = lim[s.category][num(s.tier) - 1]; return need !== null && need !== undefined && c.level >= need;
}
// habilidades iniciais: o limite da linhagem, de tier 1, as que combinam com a função
function genSkills(c, role) {
  const pool = wizSkillPool().filter(s => genSkillOk(c, s)); const fit = genShuffle(pool.filter(role.sk)); const any = genShuffle(pool);
  const n = startSkillsOf(lineageOf(c)); c.skills = [];
  [...fit, ...any].forEach(s => { if (c.skills.length < n && !c.skills.some(x => x.name === s.name)) c.skills.push({ ...deep(s), slot: slotOfSkill(s) }); });
}
// afinidades com as mesmas rolagens da criação; os +2 escolhidos vão nos elementos das skills e os −2 longe deles
function genAff(c, role) {
  const pool = d => (d ? AFF_RESISTIBLE : AFF_RESISTIBLE.slice(3)); const want = [...new Set(c.skills.map(skillAffKey).filter(k => AFFS.includes(k)))];
  const a = { prot: want.find(k => AFF_RESISTIBLE.includes(k)) || genPick(AFF_RESISTIBLE),
    countRolls: [], res: [], weak: [], posPick: [], posRoll: [], negPick: [], negRoll: [], done: {} };
  a.physRoll = d50(); a.phys = a.physRoll <= 10; const P = pool(a.phys);
  const r1 = d50(); a.countRolls = [r1]; a.count = 1; if (r1 < 25) { a.count = 2; const r2 = d50(); a.countRolls.push(r2); if (r2 < 6) a.count = 3; }
  a.res = Array.from({ length: a.count }, () => { const r = die(P.length); return { roll: r, el: P[r - 1] }; });
  const bad = new Set([a.prot, ...a.res.map(r => r.el)]);
  a.weak = Array.from({ length: a.count }, () => { let r, el, n = 0;
    do { r = die(P.length); el = P[r - 1]; } while (bad.has(el) && ++n < 50); return { roll: r, el }; });
  const isRes = k => a.res.some(r => r.el === k), isWeak = k => a.weak.some(r => r.el === k);
  const posOrder = [...want, ...(role.at.includes('FOR') || role.at.includes('TEC') ? ['Corte', 'Impacto', 'Perfurante'] : []), ...genShuffle(AFFS)];
  posOrder.forEach(k => { if (a.posPick.length < 3 && !a.posPick.includes(k) && !(isRes(k) && a.posPick.some(isRes))) a.posPick.push(k); });
  a.posRoll = rollDice(4, 18).map(r => ({ roll: r, el: AFFS[r - 1] }));
  genShuffle(AFFS).filter(k => !a.posPick.includes(k) && !want.includes(k)).forEach(k => {
    if (a.negPick.length < 2 && !(isWeak(k) && a.negPick.some(isWeak))) a.negPick.push(k); });
  a.negRoll = Array.from({ length: 4 }, () => { let r, n = 0;
    do { r = die(18); } while (a.posPick.includes(AFFS[r - 1]) && ++n < 50); return { roll: r, el: AFFS[r - 1] }; });
  affFromRolls(a, c); return a;
}
// escolhas de uma vantagem feitas pelo dado (as mesmas da janela: lista, várias, pontos de perícia, sorteio)
function genVantChoose(c, n) {
  const fx = VANT_FX[n]; const ch = {}; if (!fx) return ch;
  if (fx.roll) { c.vantRolls = c.vantRolls || {}; ch.rolled = c.vantRolls[n] = c.vantRolls[n] || vantRollRes(); }
  (fx.ask || []).forEach(q => {
    const opts = q.opts ? q.opts(c) : [];
    if (q.type === 'list') ch[q.k] = genPick(n === 'Aproveitando Fraquezas'
      ? opts.filter(e => affV(c, e) + ((ch.low || []).includes(e) ? 1 : 0) >= 1) : opts) || '';
    else if (q.type === 'multi') ch[q.k] = genShuffle(opts).slice(0, q.n);
    else if (q.type === 'text') ch[q.k] = 'a combinar com o mestre';
    else if (q.type === 'points') { const lv = p => perLvl(c, p); const pts = []; const cnt = {};
      const pool = genShuffle(Object.keys(c.pericias).concat(PERICIAS.map(p => p.n)));
      for (const p of pool) { while (pts.length < q.n && lv(p) + (cnt[p] || 0) < PERICIA_MAX && (cnt[p] || 0) < 2)
        { pts.push(p); cnt[p] = (cnt[p] || 0) + 1; } }
      ch[q.k] = pts; }
  });
  return ch;
}
// vantagens do arquétipo até o peso do nível; as que pedem escolha o dado escolhe
function genVants(c) {
  const A = archetypeOf(c); c.vantagens = []; c.vantFx = {};
  genShuffle(A.vantagens).forEach(v => { if (vantFits(c, v)) { c.vantagens.push(v.name);
    if (vantNeedsChoice(v.name)) c.vantFx[v.name] = { ch: genVantChoose(c, v.name) }; } });
}
// itens que combinam: arma das proficiências (ou de punho), armadura no tanque (e às vezes nos outros), acessório e restauração
const genItemProf = it => ({ 'Escudos': 'Escudo', 'Armaduras': '' }[it.t] ?? it.t);
function genItems(c, role) {
  const L = dbItems(); const has = it => it.t === 'Armas de Punho' || c.proficiencias.includes(genItemProf(it));
  const equip = it => { if (!it) return; c.equip.push({ ...deep(it), equipped: equipRoom(c, it).ok, curDur: it.dur }); };
  const weapons = L.filter(it => it.dmg && equipSlot(it) === 'arma' && has(it));
  const byRole = weapons.filter(it => role.prof.includes(genItemProf(it)));
  equip(genPick(byRole.length ? byRole : weapons.length ? weapons : [null]));
  if (role.prof.includes('Escudo')) equip(genPick(L.filter(it => it.t === 'Escudos').concat([null])));
  const armors = L.filter(it => it.t === 'Armaduras'); // o tanque sempre sai de armadura (se o banco tiver)
  if (role.armor) equip(genPick(armors)); else if (rnd(10) <= 4) equip(genPick(armors.concat([null])));
  if (rnd(10) <= 3) equip(genPick(L.filter(it => it.t === 'Acessórios').concat([null])));
  const rest = L.filter(it => it.t === 'Restauração');
  for (let i = 0; i < (role.heal || rnd(3)); i++) { const it = genPick(rest); if (it) invAdd(c, { n: it.n, d: it.d || '', qty: 1, size: it.size || 1 }); }
}
// demônios: até o limite de invocados da linhagem (NPC sem sistema de demônios: 1 ou 2), do compêndio, até o nível do personagem
function genDemons(c, want) {
  const L = lineageOf(c); const yes = want === 'sim' || (want === 'auto' && !!L.demons && rnd(10) <= 7); if (!yes) return;
  const lim = L.demons ? L.demons.summoned : 2; const n = rnd(Math.max(1, lim));
  const ok = genShuffle(compVisible().filter(d => d.sub !== 'Bit' && num(d.lvInit, d.level) <= c.level));
  ok.slice(0, n).forEach(src => { const d = normalizeDemon(deep(src)); d.id = uid(); d.level = num(src.lvInit, src.level);
    d.summoned = false; d.fromComp = src.id;
    d.contractAt = c.level; d.lvAtContract = d.level; d.whispered = false; c.demons.push(d); });
}
// sobe de nível pelo LEVEL UP de verdade (atributos da função + 2d8, HP/MP do crescimento, perícias, afinidade, vantagem, bênção)
function genLevelUp(c, role) {
  const nl = c.level + 1; const G = levelGains(nl);
  const pri = role.at.filter(k => num(c.attrs[k]) < ATTR_MAX).slice(0, 2); const chosen = pri.length === 2 ? pri : lvSuggestAttrs(c);
  const z = { chosen, random: rollDice(2, 8).map(i => ATTR_KEYS[i - 1]), hp: null, mp: null,
    growth: num(c.growth), per: ['', '', ''], aff: '', vant: '', arch: '', muts: [] };
  lvRollHp(c, z);
  if (G.per) z.per = lvSuggestPer(c);
  if (G.aff) z.aff = lvSuggestAff(c);
  const vx = G.vant ? genPick(archetypeOf(c).vantagens.filter(v => !c.vantagens.includes(v.name))) : null;
  if (vx && !vantNeedsChoice(vx.name)) z.vant = vx.name;
  if (lvBlessDue(c, nl)) { z.muts = [mutRoll(c, { noSix: true })]; z.muts.forEach(m => mutAutoChoose(c, m)); }
  UI.lv = z; ACT['lv-ok']();
  if (vx && !z.vant && c.level === nl) { c.vantagens.push(vx.name); c.vantFx[vx.name] = { ch: genVantChoose(c, vx.name) }; vantApply(c, vx.name); }
  return c.level === nl;
}
// NPC acima do nível 1: completa os slots ativos com skills da função, no tier que o nível libera
function genMoreSkills(c, role) {
  const tierMax = Math.min(6, 1 + Math.floor((c.level - 1) / 5));
    const dbs = dbSkills().filter(s => (s.tier || 1) <= tierMax && !['Automática', 'Passiva'].includes(s.category) && genSkillOk(c, s));
  const want = slotCount(c).A; const act = () => c.skills.filter(s => (s.slot || 'A') === 'A' && !s.reserve).length;
  for (const s of [...genShuffle(dbs.filter(role.sk)), ...genShuffle(dbs)]) {
    if (act() >= want) break; const r = giveSkill(c, s.name, 'Gerador');
    if (r.s?.reserve) { c.skills.pop(); break; }
  }
}
// a ficha inteira; p = opções da tela. Roda "em lote": sem registro, sem toasts, sem redesenhar a cada nível.
function genChar(p) {
  const role = GEN_ROLES.find(r => r.k === p.role) || genPick(GEN_ROLES); const c = newChar();
  c.name = String(p.name || '').trim() || genName(); c.genRole = role.k; c.npc = !!p.npc;
  c.lineage = p.lin || genPick(LINEAGES.filter(L => !L.wip)).n;
  const arch = MT_BOOK.archetypes.map(a => a.name); c.archetype = arch.includes(p.arch) ? p.arch : genPick(role.arch.length && rnd(10) <= 8 ? role.arch : arch);
  c.alignLC = genPick(ALIGN_LC); c.alignLD = genPick(ALIGN_LD);
  const z = genAttrs(c, role); genHpMp(c, role, z); genPerProf(c, role); genSkills(c, role);
  if (lineageOf(c).startMantra) atmaStartMantra(c, genPick(atmaStartPool())); const aff = genAff(c, role); genVants(c);
  const mx = magnMaxOf(c); if (mx !== null) c.magn = { cur: mx, max: mx };
  if (lineageOf(c).res.some(r => r.k === 'SP')) c.res.SP = spMaxOf(c);
  if (lineageOf(c).res.some(r => r.k === 'EL')) c.res.EL = elMaxOf(c);
  c.creation = { t: Date.now(), level: 1, attrs: { ...c.attrs }, vals: [...z.vals], dice: deep(z.dice),
    assign: { ...z.assign }, points: { ...z.points }, demi: { ...z.demi },
    bonusIdx: z.bonusIdx, rerolled: false, hp: c.hp.max, mp: c.mp.max,
      hpDice: deep(z.hpDice), mpDice: deep(z.mpDice), lineage: c.lineage, archetype: c.archetype,
    override: {}, generated: role.k, affRolls: aff };
  normalizeChar(c); c.vantagens.forEach(n => vantApply(c, n));
  const lv = clamp(num(p.level, 1), 1, LEVEL_CAP); const keep = S.activeId; S.chars.push(c); S.activeId = c.id; UI.batch = true;
  try { while (c.level < lv && genLevelUp(c, role)); if (c.level > 1) genMoreSkills(c, role); } finally {
    UI.batch = false; S.chars = S.chars.filter(x => x !== c); S.activeId = keep; UI.lv = null; }
  if (p.items !== 'nao') genItems(c, role);
  genDemons(c, p.demons || 'auto');
  return c;
}

// ── tela ──
const genOpts = () => (UI.gen ||= { role: '', arch: '', lin: '', level: 1, demons: 'auto', items: 'sim', npc: false, name: '' });
function genFormHTML(p) {
  const sel = (k, list, label) => `<label class="f"><span>${label}</span><select data-act-change="pg-opt" data-arg="${k}" aria-label="${label}">
    <option value="">🎲 aleatório</option>${list.map(([v, n]) => opt(v, p[k], n)).join('')}</select></label>`;
  const radio = (k, list, label) => `<div class="f"><span>${label}</span><span class="row">${list.map(([v, n]) => `<label class="row tiny">
    <input type="radio" name="pg-${k}" value="${v}" data-act-change="pg-opt" data-arg="${k}"
      ${p[k] === v ? 'checked' : ''}> ${n}</label>`).join('')}</span></div>`;
  const role = GEN_ROLES.find(r => r.k === p.role);
  return `<div class="win rivet"><h2>GERADOR DE PERSONAGEM</h2>
    <p class="small dim">Escolha o que quiser e deixe o resto no dado. Segue as regras da criação e sobe de nível pelo LEVEL UP.</p>
    <label class="f"><span>NOME (vazio = sorteado)</span><input type="text" value="${esc(p.name)}" data-act-change="pg-opt" data-arg="name"></label>
    <div class="grid g2">${sel('role', GEN_ROLES.map(r => [r.k, r.n]), 'FUNÇÃO')}${sel('arch', MT_BOOK.archetypes.map(a => [a.name, a.name]), 'ARQUÉTIPO')}
      ${sel('lin', LINEAGES.filter(L => !L.wip).map(L => [L.n, L.n]), 'LINHAGEM')}
      <label class="f"><span>NÍVEL</span>
        <input type="number" min="1" max="${LEVEL_CAP}" value="${num(p.level, 1)}" data-act-change="pg-opt" data-arg="level"></label></div>
    ${role ? `<p class="small cy">${esc(role.n)}: ${esc(role.d)}</p>`
      : '<p class="small dim">Função aleatória: o dado escolhe uma das funções abaixo.</p>'}
    ${radio('demons', [['auto', 'se a linhagem tiver'], ['sim', 'sim'], ['nao', 'não']], 'TEM DEMÔNIOS?')}
    ${radio('items', [['sim', 'sim'], ['nao', 'não']], 'ITENS QUE COMBINAM?')}
    <label class="row small"><input type="checkbox" data-act-change="pg-opt" data-arg="npc" ${p.npc ? 'checked' : ''}>
      É um NPC (marca a ficha como NPC)</label>
    <div class="row" style="margin-top:8px"><button class="btn big grn" data-act="pg-go">🎲 GERAR</button></div>
    <details style="margin-top:8px"><summary class="tiny">as funções</summary>
      <ul class="plain">${GEN_ROLES.map(r => `<li class="small"><b>${esc(r.n)}</b> · ${esc(r.d)}</li>`).join('')}</ul></details></div>`;
}
function genPreviewHTML(c) {
  const d = derived(c); const role = genRoleOf(c); const L = lineageOf(c);
  const affs = AFFS.filter(k => c.aff[k].rel || num(c.aff[k].v)).map(k => `<span class="tag ${num(c.aff[k].v) > 0 ? 'gr' : num(c.aff[k].v) < 0 ? 'rd' : ''}">
    ${affIcon(k, 'sm')} ${esc(affName(k))}
    ${c.aff[k].rel ? esc(c.aff[k].rel) + ' ' : ''}${sign(num(c.aff[k].v))}</span>`).join(' ');
  const per = periciaList(c).filter(p => p.lv).map(p => `${esc(p.n)} ${p.lv}`).join(' · ');
  const list = (arr, f) => arr.length ? arr.map(f).join(' · ') : '<span class="mut">—</span>';
  return `<div class="win rivet"><div class="row sb"><h2 style="margin:0">${esc(c.name)}</h2>${c.npc ? '<span class="tag pk">NPC</span>' : ''}</div>
    <p class="small"><b class="ye">${esc(role?.n || '')}</b> · ${esc(c.lineage)} · ${esc(c.archetype)}
      · Nv ${c.level} · ${esc(c.alignLC)}/${esc(c.alignLD)}</p>
    <div class="grid g4">${ATTRS.map(a => `<div class="small"><b>${a.k}</b> <span class="ye">${c.attrs[a.k]}</span>
      <span class="${sgnCls(d.mod[a.k])}">${sign(d.mod[a.k])}</span></div>`).join('')}</div>
    <p class="small">HP <b class="ye">${fmt(c.hp.max)}</b> · MP <b class="ye">${fmt(c.mp.max)}</b>
      · DEF ${fmt(d.def)} · ESQ ${fmt(d.esq)} · PP ${fmt(d.pp)}${L.magn ? ` · MAGn ${fmt(c.magn.max)}` : ''}</p>
    <p class="small"><b>Perícias:</b> ${per}</p><p class="small"><b>Proficiências:</b> ${list(c.proficiencias, esc)}</p>
    <p class="small"><b>Afinidades:</b> ${affs || '<span class="mut">neutras</span>'}</p>
    <p class="small"><b>Habilidades:</b> ${list(c.skills, s => `${affIcon(s.element, 'sm')} ${esc(s.name)}`)}</p>
    <p class="small"><b>Vantagens:</b> ${list(c.vantagens, esc)}</p>
    <p class="small"><b>Equipamento:</b> ${list(c.equip, e => esc(e.n) + (e.equipped ? '' : ' (guardado)'))}
      · <b>Itens:</b> ${list(c.inventory, i => `${esc(i.n)}${num(i.qty) > 1 ? ' ×' + i.qty : ''}`)}</p>
    <p class="small"><b>Demônios:</b> ${list(c.demons, x => `${esc(x.name)} <span class="tiny dim">${esc(x.sub)} Nv ${x.level}</span>`)}</p>
    <p class="tiny dim">O Poder Único fica em branco: combine com o mestre.</p>
    <div class="row"><button class="btn big grn" data-act="pg-keep">REGISTRAR NO COMP</button>
      <button class="btn" data-act="pg-keep" data-arg="foe">REGISTRAR E PÔR NO COMBATE</button>
      <button class="btn ghost" data-act="pg-go">GERAR OUTRO</button></div></div>`;
}
SCREENS.gerador = {
  render() { const p = genOpts();
    return `<div class="grid g2">${genFormHTML(p)}<div>
    ${UI.genC ? genPreviewHTML(UI.genC) : '<div class="win"><p class="mut">Escolha as opções e toque em GERAR.</p></div>'}</div></div>`; }
};
ACT['pg-opt'] = el => {
  const p = genOpts(); const k = el.dataset.arg;
  p[k] = k === 'npc' ? el.checked : k === 'level' ? clamp(num(el.value, 1), 1, LEVEL_CAP) : el.value; refresh();
};
ACT['pg-go'] = () => { UI.genC = diceQuiet(() => genChar(genOpts())); refresh(); };
ACT['pg-keep'] = el => {
  const c = UI.genC; if (!c) return; S.chars.push(c); S.activeId = c.id; UI.genC = null;
  if (el?.dataset?.arg === 'foe') cmbAdd({ kind: 'char', ref: c.id, side: 'foe' });
  logLine(`${L_ok('Gerador')}: ${L_nm(c.name)} registrado (
    ${esc(genRoleOf(c)?.n || '')}, ${esc(c.lineage)} ${esc(c.archetype)} Nv ${c.level})${c.npc ? ' como NPC' : ''}.`);
  saveState(); toast(`${c.name} registrado no COMP.`, 'ok'); refresh();
};
