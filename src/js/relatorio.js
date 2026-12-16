// ═══ Relatório de Personagem (botão RELATÓRIO da ficha) ═══
// Referência: os pré-montados do Gerador (uma ficha de cada função, mesma linhagem e nível), feitos pelas regras de verdade
// e guardados só na memória (UI.repBase). As contas puras estão em rules/report.js.
const REP_ROLES = () => GEN_ROLES.filter(r => r.k !== 'caos');
const repSk = s => (s.category ? s : findSkill(s.name) || s);
// skills que a ficha usa: as dos slots e as dadas por vantagem (Magia Hereditária, Paredes…); fora as do depósito e as adormecidas
const repActive = c => (c.skills || []).filter(s => !s.dormant && !s.reserve).map(repSk);
// fórmula → termos resolvidos para a ficha (atributos efetivos, afinidade, perícia, nível)
function repTerms(f, o, attrs) {
  return parseFormula(f).map(t => {
    const k = (t.mult || 1) * t.sg;
    if (t.type === 'dice') return { dice: [t.n, t.s], k };
    if (t.type === 'n') return { v: t.v * t.sg };
    if (t.type === 'attr') return { v: attrMod(attrs[t.k]) * k };
    if (t.type === 'aff') return { v: num(o.aff?.[t.k]?.v) * k };
    if (t.type === 'per') return { v: num(o.pericias?.[t.k]) * 2 * k };
    if (t.type === 'lvl') return { v: num(o.level, 1) * k };
    return { v: 0 };
  });
}
// dano de uma fórmula: mínimo, média e máximo, cada um com o piso de 1
function repDmg(f, o, attrs) {
  const r = repRange(repTerms(f, o, attrs)); // todo acerto causa no mínimo 1 de dano
  return { min: Math.max(1, r.min), avg: Math.max(1, r.avg), max: Math.max(1, r.max) };
}
// ataques e skills de dano da ficha: [{ name, f, hit, els, cost, kind }]
function repAttacks(c) {
  const d = derived(c); const arms = (c.equip || []).filter(e => e.equipped && e.dmg)
    .map(e => ({ name: e.n, f: e.dmg, hit: weaponHitAttr(e), els: skillDamageEls('', e.dmg, DAMAGE_ELS), cost: 0, kind: 'arma' }));
  const out = [...arms, { name: 'Desarmado', f: unarmedF(c), hit: 'FOR', els: ['Impacto'], cost: 0, kind: 'básico' }];
  repActive(c).filter(s => s.formula && ['Física', 'Mágica'].includes(s.category) && !s.heal && s.element !== 'Cura').forEach(s => {
    const k = skillCost(c, s); out.push({ name: s.name, f: s.formula, hit: hitAttrOf(s) || 'TEC', els: skillDamageEls(s.element, s.formula, DAMAGE_ELS),
      cost: k.mp, hpCost: k.hp, kind: s.category, noMiss: /nunca pode errar|não precisa (de )?acerto/i.test(s.desc || ''), s });
  });
  return out.map(a => ({ ...a, dmg: repDmg(a.f, c, d.attrs), mod: attrMod(d.attrs[a.hit]) }));
}
// números da ficha que entram na comparação
function repMetrics(c) {
  const d = derived(c); const a = d.attrs; const atks = repAttacks(c); const aff = AFFS.map(k => num(c.aff[k].v));
  return { hp: num(c.hp.max), mp: num(c.mp.max), soma: ATTR_KEYS.reduce((s, k) => s + num(a[k]), 0), topo: Math.max(...ATTR_KEYS.map(k => num(a[k]))),
    def: d.def, esq: d.esq, pp: d.pp, init: d.init, move: d.move, aff: Math.max(...aff), affSum: aff.filter(v => v > 0).reduce((s, v) => s + v, 0),
    fraq: AFFS.filter(k => c.aff[k].rel === 'Fraq').length, dano: Math.max(0, ...atks.map(x => x.dmg.avg)),
    skills: repActive(c).length, dem: (c.demons || []).length };
}
const REP_ROWS = [['hp', 'HP máximo'], ['mp', 'MP máximo'], ['soma', 'Soma dos atributos'], ['topo', 'Maior atributo'], ['def', 'DEF'], ['esq', 'ESQ'],
  ['pp', 'PP'], ['init', 'Iniciativa'], ['move', 'Deslocamento'], ['aff', 'Melhor afinidade'], ['affSum', 'Afinidades positivas (soma)'],
  ['fraq', 'Fraquezas', true], ['dano', 'Melhor dano médio'], ['skills', 'Skills ativas'], ['dem', 'Demônios']];
// referência: um pré-montado de cada função, mesma linhagem e nível (guardado até recarregar a página)
function repBaseline(c) {
  const key = `${c.lineage}|${c.level}`; UI.repBase ||= {}; if (UI.repBase[key]) return UI.repBase[key];
  const list = []; diceQuiet(() => REP_ROLES().forEach(r => {
    const p = { role: r.k, lin: c.lineage, level: c.level, demons: 'auto', items: 'sim', npc: true };
    try { list.push(repMetrics(genChar(p))); } catch (e) { /* função sem ficha */ }
  }));
  return (UI.repBase[key] = list);
}
// demônios do compêndio perto do nível (±3; sem nenhum, todos): alvo típico
function repFoes(level) {
  const all = compVisible(); const near = all.filter(d => Math.abs(num(d.lvInit, d.level) - level) <= 3); const L = near.length ? near : all;
  const co = L.map(demonCoef); const avg = k => (co.length ? co.reduce((s, x) => s + x[k], 0) / co.length : 25);
  const share = (el, rels) => (L.length ? L.filter(d => rels.includes(d.aff?.[el]?.rel)).length / L.length : 0);
  return { n: L.length, esq: avg('esq'), def: avg('def'), hp: L.length ? L.reduce((s, d) => s + num(d.hp?.max ?? d.hp), 0) / L.length : 0, list: L,
    weak: el => share(el, ['Fraq']), res: el => share(el, ['Res', 'Nul', 'Ref', 'Abs']) };
}
const REP_TAG = { abaixo: '<span class="tag rd">ABAIXO</span>', media: '<span class="tag cy">NA MÉDIA</span>', acima: '<span class="tag gr">ACIMA</span>' };
const repPct = v => `${fmt(Math.round(v * 100))}%`;
const repN = v => fmt(Math.round(num(v) * 10) / 10);
function repBenchHTML(m, base) {
  const rows = REP_ROWS.map(([k, n, low]) => { const b = repBand(m[k], base.map(x => x[k]), !!low);
    return { k, b, html: `<tr><td>${n}</td><td><b>${repN(m[k])}</b></td><td>${repN(b.mean)}</td>
      <td class="dim">${repN(b.min)}–${repN(b.max)}</td><td>${REP_TAG[b.band]}</td></tr>` }; });
  return { rows, html: `<table class="t">
    <tr><th>Métrica</th><th>Ficha</th><th>Média</th><th>Faixa</th><th>Status</th></tr>${rows.map(r => r.html).join('')}</table>` };
}
function repCombatHTML(c, foes) {
  const d = derived(c); const crit = d.critFrom; const atks = repAttacks(c);
  const rows = atks.map(a => {
    const h = a.noMiss ? { factor: 1, hit: 1, mode: '—' } : repHitBest(a.mod, foes.esq, foes.def, crit, 0);
    const hw = a.noMiss ? { factor: 1.5 } : repHitBest(a.mod, foes.esq, foes.def, crit, DMG_WEAK); const casts = repCasts(c.mp.max, a.cost);
    const cost = a.cost ? `${a.cost} MP${casts !== Infinity ? ` <span class="dim">(${casts}×)</span>` : ''}` : a.hpCost ? `${a.hpCost} HP` : '—';
    return `<tr><td>${esc(a.name)} <span class="tiny dim">${esc(a.els.join(' + '))}</span></td>
      <td>${repN(a.dmg.min)} / <b>${repN(a.dmg.avg)}</b> / ${repN(a.dmg.max)}</td>
      <td>${repN(a.dmg.max * (1 + DMG_CRIT + DMG_WEAK))}</td><td>${cost}</td><td>${a.cost ? repN(a.dmg.avg / a.cost) : '—'}</td>
      <td>${a.noMiss ? 'sempre' : repPct(h.hit)}</td><td><b>${repN(a.dmg.avg * h.factor)}</b> · ${repN(a.dmg.avg * hw.factor)}</td></tr>`;
  }).join('');
  return `<p class="small">Alvo típico: ${foes.n} demônio(s) do compêndio perto do nível ${c.level} —
    ESQ média <b>${repN(foes.esq)}</b>, DEF média <b>${repN(foes.def)}</b>,
    HP médio <b>${repN(foes.hp)}</b>. 
    Acerto: d50 + modificador (1 sempre erra, 50 sempre acerta, crítico a partir de ${crit}); o alvo usa a defesa que mais protege.
    Sem buffs, bônus de situação, equipamento do alvo nem RD.</p>
    <table class="t"><tr><th>Ataque</th><th>Mín / Méd / Máx</th><th>Teto (crít. + fraq.)</th><th>Custo</th>
      <th>Dano/MP</th><th>Acerto</th><th>Esperado · na fraqueza</th></tr>${rows}</table>`;
}
// elementos de dano que a ficha usa (ataques + skills) com a fraqueza/resistência dos alvos típicos
function repEls(c, foes) {
  const els = [...new Set(repAttacks(c).flatMap(a => a.els))].filter(el => DAMAGE_ELS.includes(el) && el !== 'Almighty');
  return els.map(el => ({ el, w: foes.weak(el), r: foes.res(el) })).sort((a, b) => b.w - a.w);
}
// falta para um Marco: "35 de VIT ou MAG e 30 de AGI" → soma do que falta em cada parte (no "ou", o mais perto)
function repMarcoGap(req, attrs) {
  return String(req).split(/\s+e\s+/).reduce((sum, part) => {
    const m = part.match(/(\d+)\s+de\s+(.+)/); if (!m) return sum;
    const ks = m[2].split(/\s+ou\s+/).map(x => x.trim().toUpperCase()).filter(k => ATTR_KEYS.includes(k));
    return sum + (ks.length ? Math.min(...ks.map(k => Math.max(0, +m[1] - num(attrs[k])))) : 0);
  }, 0);
}
// chance de um alvo típico acertar a ficha (modificador do melhor atributo de ataque dele)
function repFoeHit(foes, d) {
  const mods = foes.list.map(x => Math.max(...['FOR', 'MAG', 'TEC'].map(k => attrMod(num(x.attrs?.[k], 10)))));
  const mod = mods.length ? mods.reduce((s, v) => s + v, 0) / mods.length : 0;
  return { mod, esq: repHit(mod, d.esq, 'esq').factor, def: repHit(mod, d.def, 'def').factor };
}
const repEscape = (diff, level) => rClamp((51 - (diff - level)) / 50, 0, 1); // d50 + nível ≥ dificuldade (afinidade do alvo 0)
function repTactics(c, foes) {
  const d = derived(c); const sk = repActive(c); const out = []; const fh = repFoeHit(foes, d); const els = repEls(c, foes);
  const best = fh.esq <= fh.def ? 'ESQ' : 'DEF';
  out.push(`<b>Defesa:</b> contra um demônio típico (acerto ${sign(Math.round(fh.mod * 10) / 10)}),
    a ESQ ${repN(d.esq)} deixa passar ~${repPct(fh.esq)} do dano e a DEF ${repN(d.def)}
    ~${repPct(fh.def)} (empate na DEF = meio dano). Prefira <b>${best}</b>.`);
  const good = els.filter(x => x.w >= 0.15), bad = els.filter(x => x.r >= 0.3);
  out.push(good.length ? `<b>Mais Um!:</b> abra com
    ${good.map(x => `<b>${esc(x.el)}</b> (${repPct(x.w)} dos alvos fracos)`).join(', ')}; acertar a fraqueza dá a ação extra.`
    : `<b>Mais Um!:</b> nenhum elemento seu pega fraqueza em 15% dos alvos típicos —
      dependa de crítico (a partir de ${d.critFrom} no d50) ou dos demônios.`);
  if (bad.length) out.push(`<b>Evite:</b> ${bad.map(x => `${esc(x.el)} (${repPct(x.r)} resistem, anulam, refletem ou absorvem)`).join(', ')};
    nulo/absorção/reflexão cortam o resto da rodada.`);
  const paid = repAttacks(c).filter(a => a.cost).sort((a, b) => b.dmg.avg - a.dmg.avg)[0];
  if (paid) out.push(`<b>MP:</b> ${esc(paid.name)} custa ${paid.cost} MP → ${repCasts(c.mp.max, paid.cost)} uso(s) com o MP cheio.
    Crítico com magia devolve
    ${repPct(omRateOf(true, d.attrs.MAG))} do custo${num(d.attrs.MAG) < 28 ? ' (50% com MAG 28)' : ''}; 
    guarde MP para a fraqueza e use o ataque básico no resto.`);
  if (sk.some(s => BUFFS.some(b => s.name.startsWith(b.up) || s.name.startsWith(b.down))))
    out.push('<b>Buffs:</b> os bônus de dano somam (crítico + fraqueza + kaja/nda são aditivos); '
      + 'aplique antes do golpe mais forte do grupo.');
  sk.filter(s => s.category === 'Efeito').forEach(s => { const e = effectOfSkill(s); if (!e) return; const g = effectGroupOf(s);
    const res = foes.list.length
      ? foes.list.reduce((t, x) => t + effectResistVal(e, x.attrs || {}), 0) / foes.list.length : 0;
    const diff = effectExitDiff(e, d.attrs, c.level, num(c.aff[g]?.v), res);
    out.push(`<b>${esc(s.name)}:</b> ${esc(e.n)} com ${num(s.chance, 40)}% (+ acerto); sair pede ${repN(diff)}
      → um alvo do mesmo nível sai em ~${repPct(repEscape(diff, c.level))}
      por turno (cai 6 por rodada).`); });
  sk.filter(isInstakill).forEach(s => out.push(`<b>${esc(s.name)}:</b> morte instantânea ${instakillChance(s)}%;
    SOR e a afinidade mudam a chance, Guarda do alvo dá +${INSTAKILL_GUARD}.`));
  out.push(...repTacticsMore(c, foes, sk, els));
  return out;
}
function repTacticsMore(c, foes, sk, els) {
  const out = []; const heal = s => s && (s.heal || s.element === 'Cura');
  const dsk = (c.demons || []).flatMap(x => (x.skills || []).map(repSk)); const mine = new Set(els.map(x => x.el));
  if (!sk.some(heal) && !dsk.some(heal)) out.push('<b>Cura:</b> nem a ficha nem os demônios curam — leve itens ou dependa do grupo; '
    + 'cura em quem está negativo só leva a 0 e estabiliza.');
  const extra = [...new Set(dsk.filter(s => s.formula && DAMAGE_ELS.includes(s.element) && !mine.has(s.element)).map(s => s.element))]
    .map(el => ({ el, w: foes.weak(el) })).filter(x => x.w >= 0.1).sort((a, b) => b.w - a.w);
  if (extra.length) out.push(`<b>Demônios:</b> cobrem ${extra.map(x => `${esc(x.el)} (${repPct(x.w)} fracos)`).join(', ')}
    — use-os nos alvos que seus elementos não pegam.`);
  const weak = AFFS.filter(k => c.aff[k].rel === 'Fraq');
  if (weak.length) { const has = x => el => (x.skills || []).some(s => findSkill(s.name)?.element === el);
    const hits = el => (foes.list.length ? foes.list.filter(x => has(x)(el)).length / foes.list.length : 0);
    out.push(`<b>Fraquezas:</b> ${weak.map(el => `${esc(el)} (${repPct(hits(el))} dos alvos têm skill)`).join(', ')};
      contra esses, Guarde ou fique atrás do tanque.`); }
  if (linIs(c, LIN_STAR)) out.push('<b>Star Summoner:</b> SP vem de abates (+2) e apoio (+1);'
    + ' ignora a restrição de tier ao melhorar skills (até o tier 7).');
  if (linIs(c, LIN_DEVIL)) out.push('<b>Devil Summoner:</b> seus demônios agem logo depois de você — prepare (buff/debuff) e deixe o demônio fechar.');
  if (linIs(c, LIN_ATMA)) out.push('<b>Atma:</b> controle a Sanidade (FÚRIA em 15, descontrole em 0) '
    + 'antes de gastar AP em sequência.');
  if (linIs(c, LIN_ELY)) out.push('<b>Elysium:</b> cada Él usado trava 2 rodadas;'
    + ' Revigorar dá 15% do HP e MP máximos por Él e DAR ÉL (até 5, ao toque) sustenta o grupo.');
  return out;
}
// roteiro: atributos, próxima subida, Marcos, perícias, afinidade e skills que os próximos níveis liberam
function repRoadmap(c, foes) {
  const d = derived(c); const out = []; const nl = c.level + 1; const G = levelGains(nl);
  const pri = smartAttrs(c, 3); const why = smartWhy(c);
  out.push(`<b>Atributos:</b> priorize ${pri.map(k => `<b>${k}</b> (${num(d.attrs[k])})`).join(', ')}
    ${why ? ` <span class="dim">— ${esc(why)}</span>` : ''}.`);
  if (c.level < LEVEL_CAP) out.push(`<b>Nível ${nl}:</b> ${[G.per && '+perícias', G.aff && '+1 afinidade', G.vant && 'vantagem',
    G.arch && 'troca de arquétipo',     G.pct && '+10% HP/MP'].filter(Boolean).join(', ') || 'atributos e HP/MP'}.`);
  const mk = marcosOf(c).filter(x => !x.met).map(x => ({ ...x, gap: repMarcoGap(x.req, d.attrs) }))
    .sort((a, b) => a.gap - b.gap).slice(0, 3);
  if (mk.length) out.push(`<b>Marcos mais perto:</b> ${mk.map(x => `${esc(x.req)} (faltam ${x.gap}) — ${esc(x.text)}`).join('; ')}`);
  const per = lvSuggestPer(c).filter(Boolean); const perAt = Math.ceil(nl / 4) * 4;
  if (per.length && perAt <= LEVEL_CAP) { const lv = n => perLvl(c, n); const two = per[0], one = per[2];
    out.push(`<b>Perícias (nível ${perAt}):</b> ${esc(two)} Nível ${lv(two)} → Nível ${Math.min(PERICIA_MAX, lv(two) + 2)}
      ${one ? `; ${esc(one)} Nível ${lv(one)} → Nível ${lv(one) + 1}` : ''}.`); }
  const af = lvSuggestAff(c);
  if (af) { const v = num(c.aff[af].v); out.push(`<b>Afinidade:</b> ${esc(af)} ${sign(v)} → ${sign(v + 1)}${v >= 0 && (v + 1) % 2 === 0
    ? ' (fecha um degrau: −15% no custo das skills desse elemento)' : ' (o custo só cai a cada +2; o próximo ponto fecha o degrau)'}.`); }
  const sk = repFuture(c);
  out.push(sk.length ? `<b>Skills que os próximos níveis liberam</b> <span class="dim">(o mestre entrega)</span>:
    ${sk.map(x => `Nv ${x.need} · ${esc(x.s.name)}
    (T${x.s.tier}, ${esc(x.s.element || x.s.category)}${x.dmg ? `, ~${repN(x.dmg)} de dano` : ''}
    ${x.cost ? `, ${x.cost} MP` : ''})`).join('; ')}.`
    : '<b>Skills:</b> nenhuma skill nova dos seus elementos libera nos próximos 6 níveis.');
  return out;
}
// skills dos elementos da ficha (ou do melhor elemento) que o arquétipo libera nos próximos 6 níveis, as de mais dano primeiro
function repFuture(c) {
  const d = derived(c); const known = new Set(c.skills.map(s => fold(s.name)));
  const focus = new Set([...repActive(c).map(s => s.element), ...AFFS.filter(k => num(c.aff[k].v) >= 2)].filter(Boolean));
  return dbSkills().filter(s => s.tier && !known.has(fold(s.name)) && focus.has(s.element))
    .map(s => ({ s, need: skillTierNeed(c, s) }))
    .filter(x => x.need > c.level && x.need <= c.level + 6 && x.need !== Infinity)
    .map(x => ({ ...x, dmg: x.s.formula && !x.s.heal ? repDmg(x.s.formula, c, d.attrs).avg : 0, cost: skillCost(c, x.s).mp }))
    .sort((a, b) => a.need - b.need || b.dmg - a.dmg).slice(0, 8);
}
// armadilhas da ficha
function repTraps(c, m, base) {
  const d = derived(c); const out = []; const w = lvaiSkillWeights(c); const sk = repActive(c);
  [...new Set(sk.map(skillAffKey).filter(k => k && AFFS.includes(k)))].forEach(k => { const v = num(c.aff[k].v);
    if (v > 0 && v % 2) out.push(`${esc(k)} ${sign(v)}: o ponto ímpar não reduz custo (−15% só a cada +2).`); });
  const paid = repAttacks(c).filter(a => a.cost); const low = paid.filter(a => repCasts(c.mp.max, a.cost) < 3);
  if (low.length) out.push(`MP curto: ${low.map(a => `${esc(a.name)} (${repCasts(c.mp.max, a.cost)}×)`).join(', ')} com o MP cheio.`);
  ['FOR', 'TEC', 'MAG', 'INT'].filter(k => num(d.attrs[k]) >= 20 && !w[k]).forEach(k => out.push(
    `${k} ${num(d.attrs[k])} sem nenhum ataque ou skill que use ${k}.`));
  const fb = repBand(m.fraq, base.map(x => x.fraq), true);
  if (fb.band === 'abaixo') out.push(`${m.fraq} fraqueza(s), acima da média dos pré-montados (${repN(fb.mean)}).`);
  Object.entries(d.slots || {}).forEach(([k, n]) => {
    const used = c.skills.filter(s => (s.slot || slotOfSkill(s)) === k && inSlot(s)).length;
    if (used >= n && n > 0) out.push(`Slots ${k} cheios (${used}/${n}): skill nova vai para o depósito — troque antes de aprender.`); });
  const thin = AFFS.filter(k => num(c.aff[k].v) === 1).length;
  if (thin >= 4) out.push(`${thin} afinidades em +1: espalhadas não reduzem custo nem dano; concentre.`);
  return out;
}
// alertas de equilíbrio (modo BALANCEAMENTO, automáticos)
function repFlags(c, rows, foes) {
  const out = []; const n = rows.length;
  const up = rows.filter(r => r.b.band === 'acima').length, dn = rows.filter(r => r.b.band === 'abaixo').length;
  if (up >= n * 0.6) out.push(`Acima da curva em ${up} de ${n} métricas: confira atributos e itens com o mestre.`);
  if (dn >= n * 0.6) out.push(`Abaixo da curva em ${dn} de ${n} métricas: a ficha pode estar atrasada para o nível ${c.level}.`);
  const d = derived(c);
  const top = repAttacks(c).map(a => a.dmg.avg * (a.noMiss ? 1 : repHitBest(a.mod, foes.esq, foes.def, d.critFrom).factor));
  const best = Math.max(0, ...top);
  if (foes.hp && best >= foes.hp) out.push(`O dano esperado (${repN(best)}) derruba um demônio típico (HP ${repN(foes.hp)}) num golpe.`);
  const fh = repFoeHit(foes, d);
  if (Math.min(fh.esq, fh.def) < 0.2) out.push(`Quase intocável: um demônio típico causa só ~${repPct(Math.min(fh.esq, fh.def))} do dano.`);
  return out;
}
const repList = (l, empty) => (l.length ? l.map(x => `<p class="small vrow">• ${x}</p>`).join('') : `<p class="small dim">${empty}</p>`);
ACT['report'] = () => {
  const c = activeChar(); if (!c) return; const base = repBaseline(c);
  const m = repMetrics(c); const foes = repFoes(c.level); const bench = repBenchHTML(m, base);
  const flags = repFlags(c, bench.rows, foes);
  openModal(`<h2>RELATÓRIO · ${esc(c.name.toUpperCase())}</h2>
    <p class="small">${esc(c.lineage)} · ${esc(c.archetype)} · nível ${c.level} —
      referência: ${base.length} pré-montado(s) do Gerador (uma ficha de cada função, mesma linhagem e nível).</p>
    <div class="valbox repbox">${flags.length ? `<div class="win slate"><h3>⚠ EQUILÍBRIO</h3>${repList(flags, '')}</div>` : ''}
    <h3>1 · COMPARAÇÃO</h3>${bench.html}<p class="tiny dim">Na média = até 15% da média para cima ou para baixo. Em Fraquezas, menos é melhor.</p>
    <h3>2 · MATEMÁTICA DE COMBATE</h3>${repCombatHTML(c, foes)}
    <h3>3 · ESTRATÉGIA E TÁTICA</h3>${repList(repTactics(c, foes), '')}
    <h3>4 · ROTEIRO DE PROGRESSÃO</h3>${repList(repRoadmap(c, foes), '')}
    <h3>ARMADILHAS</h3>${repList(repTraps(c, m, base), 'Nenhuma armadilha encontrada.')}</div>
    <div class="row"><button class="btn ghost" data-act="report-redo" title="Gera de novo os pré-montados da referência">NOVA REFERÊNCIA</button>
      <span class="grow"></span>
      <button class="btn grn" data-act="modal-close">FECHAR</button></div>`);
};
ACT['report-redo'] = () => { const c = activeChar(); if (!c || !UI.repBase) return; delete UI.repBase[`${c.lineage}|${c.level}`]; ACT.report(); };
