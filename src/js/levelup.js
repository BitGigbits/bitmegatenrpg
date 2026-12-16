// ═══ Subir de nível ═══
// 4 pontos de atributo: 2 à escolha e 2 aleatórios (1d8 na ordem da ficha). HP/MP pelo crescimento do arquétipo.
// Perícias: +3 pontos nos níveis múltiplos de 4 (2+1 ou 1+1+1). Níveis pares: +1 de afinidade num elemento qualquer.
// Níveis 10 e 20: vantagem extra de qualquer arquétipo (no 10 também pode trocar o arquétipo). Níveis 10, 20 e 30: +10% de HP e MP.
// AUTOMÁTICO preenche tudo pelas diretrizes (atributos do arquétipo, perícias que já usa, elemento das skills); o jogador revisa e confirma.

// ═══ Mutação (1d6): a mesma para demônios (subida de nível) e para a Bênção de Elysium (personagem, sem o 6) ═══
// Cada mutação vira um objeto m = { r, ... } com as partes aleatórias já roladas e as escolhas do jogador;
// mutHTML mostra o que muda e pede as escolhas, mutReady diz se falta algo, mutApply aplica e devolve o texto do registro.
const MUT_CHAIN = { '': 'Res', Fraq: 'Res', Res: 'Nul', Nul: 'Abs', Ref: 'Abs' };
// melhoria de habilidade (+N), igual à do Star Summoner: o nome ganha "+N", o tier sobe N e o mestre anota o que melhorou
function skillUpgrade(s, n = 1) {
  s.baseTier = s.baseTier ?? num(s.tier); s.baseName = s.baseName || s.name; s.up = num(s.up) + n;
  if (s.baseTier) s.tier = Math.min(6, s.baseTier + s.up); s.name = `${s.baseName} +${s.up}`; return s;
}
// mutação 4: sorteia o elemento; se a afinidade já estiver no máximo, sorteia outro
function mutRollElement(o) {
  const ok = DMG_AFFS.filter(e => num(o.aff[e]?.v) < AFF_MAX); if (!ok.length) return null;
  const g = diceGroup('Mutação 4 · elemento aleatório'); const e = ok[rnd(ok.length) - 1]; g.note = e; return e;
}
// fixed = número já rolado antes (reabrir uma bênção incompleta): só as partes aleatórias dela são sorteadas
function mutRoll(o, { noSix = false, fixed = 0 } = {}) {
  let r = fixed;
  if (!r) { const g = diceGroup(noSix ? 'Mutação (1d6, o 6 rola de novo)' : 'Mutação (1d6)'); r = die(6); while (noSix && r === 6) r = die(6); g.note = MUTATIONS[r - 1]; }
  const m = { r, attrs: ['', '', ''], skill: '', swap: true };
  if (r === 4) m.elem = mutRollElement(o);
  if (r === 5 && o.skills.length) { m.from = rnd(o.skills.length) - 1; const pool = dbSkills().filter(s => !o.skills.some(x => fold(x.baseName || x.name) === fold(s.name))); m.to = pool.length ? pool[rnd(pool.length) - 1].name : ''; }
  return m;
}
function mutPreview4(o, e) { const a = o.aff[e] || { v: 0, rel: '' }; const next = MUT_CHAIN[a.rel || '']; return next ? { rel: next, v: Math.min(AFF_MAX, num(a.v) + 1) } : { rel: a.rel, v: Math.min(AFF_MAX, num(a.v) + 4) }; }
// key = onde ficam as escolhas (UI.lv = subida do personagem, UI.dlv = do demônio, UI.bl = bênção pendente); i = índice da mutação
// add = HP/MP que a subida já soma antes da mutação (a 1 usa 15% do máximo já com a subida)
function mutHTML(o, m, key, i, add = { hp: 0, mp: 0 }) {
  const arg = `${key}|${i}`; const head = `<p class="small ye" style="margin:6px 0 2px"><b>MUTAÇÃO ${m.r}</b> · ${esc(MUTATIONS[m.r - 1])}</p>`;
  if (m.r === 1) { const hb = Math.round((num(o.hp.max) + num(add.hp)) * 0.15), mb = Math.round((num(o.mp.max) + num(add.mp)) * 0.15);
    return head + `<p class="small">→ HP máx. <b class="gr">+${hb}</b>, MP máx. <b class="cy">+${mb}</b> (15% do máximo já com esta subida), DEF/ESQ/PP <b class="gr">+1</b>.</p>`; }
  if (m.r === 2) return head + `<div class="row"><span class="small">Escolha 3 pontos:</span>${[0, 1, 2].map(j => `<select data-act-change="mut-attr" data-arg="${arg}|${j}" aria-label="Ponto ${j + 1}"><option value="">—</option>${ATTR_KEYS.map(k => opt(k, m.attrs[j])).join('')}</select>`).join('')}</div>`;
  if (m.r === 3) {
    if (!o.skills.length) return head + '<p class="small mut">Sem habilidades: nada muda.</p>';
    const s = m.skill === '' ? null : o.skills[+m.skill]; const k = s && skillAffKey(s);
    return head + `<div class="row"><span class="small">Habilidade:</span><select data-act-change="mut-skill" data-arg="${arg}"><option value="">— escolha —</option>${o.skills.map((x, j) => opt(j, m.skill, `${x.name}${x.tier ? ' (T' + x.tier + ')' : ''}`)).join('')}</select></div>
      ${s ? `<p class="small">→ <b class="cy">${esc(s.baseName || s.name)} +${num(s.up) + 2}</b>${s.tier || s.baseTier ? ` (tier ${num(s.tier)} → ${Math.min(6, num(s.baseTier ?? s.tier) + num(s.up) + 2)})` : ''}; o mestre anota o que melhorou.${k ? ` Afinidade ${esc(affName(k))} <b class="gr">${sign(num(o.aff[k]?.v))} → ${sign(Math.min(AFF_MAX, num(o.aff[k]?.v) + 1))}</b>.` : ' Sem tipo: a afinidade não sobe.'}</p>` : ''}`;
  }
  if (m.r === 4) { if (!m.elem) return head + '<p class="small mut">Todas as afinidades já estão no máximo: nada muda.</p>'; const a = o.aff[m.elem]; const p = mutPreview4(o, m.elem);
    return head + `<p class="small">Elemento sorteado: ${affIcon(m.elem, 'sm')} <b>${esc(affName(m.elem))}</b>: ${relBadge(a.rel) || 'normal'} ${sign(num(a.v))} → ${relBadge(p.rel) || 'normal'} <b class="gr">${sign(p.v)}</b>.</p>`; }
  if (m.r === 5) { const s = o.skills[m.from]; if (!s || !m.to) return head + '<p class="small mut">Sem habilidade para trocar.</p>';
    return head + `<p class="small">Sorteio: <b>${esc(s.name)}</b> → <b class="cy">${esc(m.to)}</b></p><label class="row small"><input type="checkbox" ${m.swap ? 'checked' : ''} data-act-change="mut-swap" data-arg="${arg}"> Aceitar a troca (desmarque para manter ${esc(s.name)})</label>`; }
  if (m.r === 6) return head + `<p class="small">→ Evolui ao chegar no nível <b class="ye">${num(o.level) + 3}</b> (2 níveis depois deste). O mestre define em qual demônio.</p>`;
  return head;
}
const mutReady = (m, o) => (m.r === 2 ? m.attrs.every(Boolean) : m.r === 3 ? m.skill !== '' || !o?.skills?.length : true);
function mutApply(o, m, { isChar = false } = {}) {
  if (m.r === 1) { const hb = Math.round(num(o.hp.max) * 0.15), mb = Math.round(num(o.mp.max) * 0.15); o.hp.max += hb; o.hp.cur += hb; o.mp.max += mb; o.mp.cur += mb; m.hp = hb; m.mp = mb;
    if (isChar) ['def', 'esq', 'pp'].forEach(k => { o.bonus[k] = num(o.bonus[k]) + 1; }); else ['defBase', 'esqBase', 'ppBase'].forEach(k => { o[k] = num(o[k], { defBase: 22, esqBase: 25, ppBase: 24 }[k]) + 1; });
    return `+${hb} HP, +${mb} MP, +1 DEF/ESQ/PP`; }
  if (m.r === 2) { m.attrs.forEach(k => { o.attrs[k] = Math.min(ATTR_MAX, num(o.attrs[k]) + 1); }); return `+1 ${m.attrs.join(', +1 ')}`; }
  if (m.r === 3) { const s = m.skill === '' ? null : o.skills[+m.skill]; if (!s) return 'sem habilidade para melhorar'; skillUpgrade(s, 2); const k = skillAffKey(s); if (k && o.aff[k]) { o.aff[k].v = Math.min(AFF_MAX, num(o.aff[k].v) + 1); m.aff = k; } m.skillName = s.name; m.skillBase = s.baseName; return `${s.name}${k ? `, ${k} +1` : ''}`; }
  if (m.r === 4) { if (!m.elem) return 'afinidades no máximo'; const p = mutPreview4(o, m.elem); o.aff[m.elem].rel = p.rel; o.aff[m.elem].v = p.v; m.aff = m.elem; return `${m.elem}: ${p.rel || 'normal'} ${sign(p.v)}`; }
  if (m.r === 5) { const old = o.skills[m.from]; if (!m.swap || !m.to || !old) return 'manteve a habilidade'; const b = findSkill(m.to); const n = { ...deep(b), slot: slotOfSkill(b) }; if (old.learn) n.learn = old.learn; o.skills[m.from] = n; m.fromName = old.baseName || old.name; m.toName = n.name; return `${old.name} virou ${n.name}`; }
  if (m.r === 6) { o.evolveAt = num(o.level) + 2; return `evolui no nível ${o.evolveAt}`; }
  return '';
}
const MUT_RENDER = { lv: () => renderLevelModal(), dlv: () => renderDemonLevel(), bl: () => renderBlessModal() };
ACT['mut-attr'] = el => { const [key, i, j] = el.dataset.arg.split('|'); UI[key].muts[+i].attrs[+j] = el.value; MUT_RENDER[key](); };
ACT['mut-skill'] = el => { const [key, i] = el.dataset.arg.split('|'); UI[key].muts[+i].skill = el.value; MUT_RENDER[key](); };
ACT['mut-swap'] = el => { const [key, i] = el.dataset.arg.split('|'); UI[key].muts[+i].swap = el.checked; MUT_RENDER[key](); };
// escolhas do AUTOMÁTICO: atributos do arquétipo, habilidade com tier; a troca de habilidade (5) não é aceita sozinha
function mutAutoChoose(o, m) {
  if (m.r === 2 && !m.attrs.every(Boolean)) { const s = o.bonus ? lvSuggestAttrs(o) : smartAttrs(o, 3); m.attrs = [s[0], s[1] || s[0], s[2] || s[0]]; }
  if (m.r === 3 && m.skill === '' && o.skills.length) { const i = o.skills.findIndex(s => s.tier); m.skill = String(Math.max(0, i)); }
  if (m.r === 5) m.swap = false;
}
// antes → depois: atributos com modificador e as linhas extras (HP/MP máximos, coeficientes)
function lvDiffHTML(before, after, extra = []) {
  const rows = ATTR_KEYS.map(k => { const a = num(before.attrs[k]), b = num(after.attrs[k]); const ma = attrMod(a), mb = attrMod(b);
    return `<tr class="${a === b ? 'mut' : ''}"><td>${k}</td><td class="num">${a} <span class="tiny">(${sign(ma)})</span></td><td class="num">${a === b ? b : `<b class="gr">${b}</b>`} <span class="tiny ${mb !== ma ? 'gr' : ''}">(${sign(mb)})</span></td></tr>`; }).join('');
  const ex = extra.map(([n, a, b]) => `<tr class="${a === b ? 'mut' : ''}"><td>${n}</td><td class="num">${fmt(a)}</td><td class="num">${a === b ? fmt(b) : `<b class="gr">${fmt(b)}</b>`}</td></tr>`).join('');
  return `<h3 style="margin-top:10px">RESULTADO FINAL <span class="tiny dim">(valor e modificador, antes → depois)</span></h3><div class="tscroll"><table class="t lvdiff"><thead><tr><th></th><th>ANTES</th><th>DEPOIS</th></tr></thead><tbody>${rows}${ex}</tbody></table></div>`;
}

ACT.levelup = () => {
  const c = activeChar(); if (!c) return;
  if (c.level >= LEVEL_CAP) { toast(`Nível limite (${LEVEL_CAP}).`, 'info'); return; }
  UI.lv = { chosen: [], random: [], hp: null, mp: null, growth: num(c.growth), per: ['', '', ''], aff: '', vant: '', arch: '', muts: [] };
  renderLevelModal();
};
const lvAfter = (c, z) => { const a = { ...c.attrs }; [...z.chosen, ...z.random].forEach(k => { a[k] = Math.min(ATTR_MAX, num(a[k]) + 1); }); return a; };
// ── HP/MP retroativo (rules/progress.js): o VIT/MAG que sobe nesta subida vale também para os níveis já passados ──
// atributos depois das mutações 2 já escolhidas (Bênção de Elysium ou mutação de demônio)
function mutAttrsAfter(a, muts) {
  const x = { ...a };
  (muts || []).filter(m => m.r === 2 && m.attrs.every(Boolean)).forEach(m => m.attrs.forEach(k => { x[k] = Math.min(ATTR_MAX, num(x[k]) + 1); }));
  return x;
}
// before: antes da subida; roll: os que entram na rolagem deste nível; final: depois de tudo; nl: nível novo
function lvRetro(before, roll, final, nl) {
  const g = k => retroGain(attrMod(before[k]), attrMod(roll[k]), attrMod(final[k]), nl);
  return { hp: g('VIT'), mp: g('MAG') };
}
// a rolagem guarda os atributos que usou (z.rollAttrs): ponto escolhido depois de rolar entra aqui como ajuste
const lvRetroOf = (c, z) => {
  const now = lvAfter(c, z); return lvRetro(c.attrs, z.rollAttrs || now, mutAttrsAfter(now, z.muts), c.level + 1);
};
// linha do passo 3: quanto vem do retroativo e por quê
function lvRetroHTML(before, final, nl, rt, hint = false) {
  const tip = hint ? '<p class="tiny dim">O VIT e o MAG que sobem neste nível já valem para o HP/MP deste nível (se rolar antes, entram como ajuste).</p>' : '';
  const part = (k, v, n) => (v ? `${n} <b class="gr">+${fmt(v)}</b> (mod ${k} ${sign(attrMod(before[k]))} → ${sign(attrMod(final[k]))})` : '');
  const t = [part('VIT', rt.hp, 'HP'), part('MAG', rt.mp, 'MP')].filter(Boolean);
  return tip + (t.length ? `<p class="small">Retroativo: ${t.join(' · ')}: o aumento vale para os ${nl - 1} nível(is) anteriores.</p>` : '');
}
// níveis de perícia depois dos pontos escolhidos; erro se passar do máximo ou se os 3 pontos forem na mesma
function lvPerCheck(c, picks) {
  const cnt = {}; picks.filter(Boolean).forEach(n => { cnt[n] = (cnt[n] || 0) + 1; });
  const list = periciaList(c); const errs = [];
  Object.entries(cnt).forEach(([n, k]) => { const p = list.find(x => x.n === n); if (k > 2) errs.push(`${n}: no máximo 2 pontos na mesma perícia (2+1 ou 1+1+1).`); else if (p && p.lv + k > PERICIA_MAX) errs.push(`${n} passaria do nível ${PERICIA_MAX}.`); });
  return { cnt, errs };
}
// cada perícia escolhida: nível atual → nível depois da subida
function lvPerTransHTML(c, cnt) {
  const list = periciaList(c);
  const t = Object.entries(cnt).map(([n, k]) => { const p = list.find(x => x.n === n); if (!p) return '';
    return `<b>${esc(n)}</b>: Nível ${p.lv} → <b class="gr">Nível ${Math.min(PERICIA_MAX, p.lv + k)}</b>${p.lv ? '' : ' (nova)'}`; }).filter(Boolean);
  return t.length ? `<p class="small">${t.join(' · ')}</p>` : '';
}
function renderLevelModal() {
  const c = activeChar(), z = UI.lv, nl = c.level + 1; const G = levelGains(nl);
  const A = archetypeOf(c); const An = lvArchOf(c, z); const g = An.growth[z.growth] || An.growth[0];
  const need = expToNext(c.level); const left = 2 - z.chosen.length; const after = lvAfter(c, z);
  const notes = [];
  if (G.pct) notes.push(`+10% de HP e MP máximos (aplicado ao confirmar).`);
  const L = lineageOf(c); const bless = lvBlessDue(c, nl);
  if (L.atma && nl % 2 === 1) notes.push('Atma: +1 ponto de atributo exclusivo da forma Atma (aba LINHAGEM).');
  if (L.atma && nl === 10) notes.push('Atma: os atributos reduzidos da forma são removidos.');
  if (L.n === 'Star Summoner') notes.push(`Star Power máximo vai para ${spMaxOf({ ...c, attrs: after, level: nl })}.`);
  if (L.n === 'Elysium Traveler') notes.push(`Él máximo vai para ${elMaxOf({ ...c, level: nl })}.`);
  if (L.magn) notes.push(`MAGn máxima +${fmt(L.magn[1])} (vai para ${fmt(L.magn[0] + L.magn[1] * (nl - 1))}).`);
  const slotsNow = slotCount(c), slotsNext = slotCount({ ...c, level: nl }); const slotUp = ['A', 'P', 'Au'].filter(k => slotsNext[k] > slotsNow[k]);
  if (slotUp.length) notes.push(`Novo slot de habilidade: ${slotUp.map(k => SLOT_NAMES[k].toLowerCase()).join(', ')}.`);
  const before = marcosOf(c).filter(m => m.met).map(m => m.req);
  const newMarcos = A.marcos.filter(m => !before.includes(m.req) && marcoMet(m.req, after));
  // perícias
  let perHTML = '', perOk = true;
  if (G.per) {
    const chk = lvPerCheck(c, z.per); perOk = !chk.errs.length;
    const opts = periciaList(c).filter(p => p.lv < PERICIA_MAX);
    perHTML = `<h3 style="margin-top:10px">PERÍCIAS · +3 PONTOS <span class="tiny dim">(2 numa e 1 noutra, ou 1+1+1)</span></h3>
      <div class="row">${[0, 1, 2].map(i => `<select data-act-change="lv-per" data-arg="${i}" aria-label="Ponto de perícia ${i + 1}"><option value="">— depois —</option>${opts.map(p => opt(p.n, z.per[i], `${p.n} (Nv ${p.lv} → ${p.lv + 1})`)).join('')}</select>`).join('')}</div>${lvPerTransHTML(c, chk.cnt)}
      ${chk.errs.map(e => `<p class="small rd">✖ ${esc(e)}</p>`).join('')}${z.per.some(x => !x) && perOk ? '<p class="tiny or">Pontos em "depois" ficam para distribuir na aba PERÍCIAS.</p>' : ''}`;
  }
  // afinidade
  const affHTML = G.aff ? `<h3 style="margin-top:10px">AFINIDADE · +1 <span class="tiny dim">(nível par: qualquer elemento, até +${AFF_MAX})</span></h3>
    <div class="row"><select data-act-change="lv-aff" aria-label="Elemento"><option value="">— escolha —</option>${AFFS.map(a => { const v = num(c.aff[a].v); return v >= AFF_MAX ? '' : opt(a, z.aff, `${affName(a)} (${sign(v)} → ${sign(v + 1)})`); }).join('')}</select>
      ${z.aff ? `<span class="small">${affIcon(z.aff, 'sm')} custo das skills de ${esc(affName(z.aff))}: ×${fmt(affCostMult(num(c.aff[z.aff].v)))} → <b class="cy">×${fmt(affCostMult(num(c.aff[z.aff].v) + 1))}</b></span>` : ''}</div>` : '';
  // vantagem extra / troca de arquétipo
  let vantHTML = '';
  if (G.vant) {
    const all = MT_BOOK.archetypes.flatMap(a => a.vantagens.map(v => ({ ...v, arch: a.name }))).filter(v => !c.vantagens.includes(v.name));
    vantHTML = `<h3 style="margin-top:10px">VANTAGEM EXTRA <span class="tiny dim">(de qualquer arquétipo)</span></h3>
      <div class="row"><select data-act-change="lv-vant" class="full" aria-label="Vantagem"><option value="">— escolher depois (aba PERFIL) —</option>${MT_BOOK.archetypes.map(a => `<optgroup label="${esc(a.name)}">${all.filter(v => v.arch === a.name).map(v => opt(v.name, z.vant, `${v.name} · peso ${v.peso}`)).join('')}</optgroup>`).join('')}</select></div>
      ${z.vant ? `<p class="tiny dim">${esc((all.find(v => v.name === z.vant)?.text || '').slice(0, 240))}</p>` : ''}`;
    if (G.arch) vantHTML += `<h3 style="margin-top:10px">ARQUÉTIPO BASE <span class="tiny dim">(opcional: muda limitação de skills e crescimento de HP/MP)</span></h3>
      <div class="row"><select data-act-change="lv-arch" aria-label="Arquétipo"><option value="">Manter ${esc(c.archetype)}</option>${MT_BOOK.archetypes.filter(a => a.name !== c.archetype).map(a => opt(a.name, z.arch)).join('')}</select></div>`;
  }
  const blessOk = !bless || (z.muts.length > 0 && z.muts.every(m => mutReady(m, c)));
  const ready = left <= 0 && z.random.length && z.hp !== null && perOk && (!G.aff || z.aff) && blessOk;
  const blessHTML = bless ? `<h3 style="margin-top:10px">BÊNÇÃO DE ELYSIUM <span class="tiny dim">(nível ${nl}: uma mutação de demônio no personagem, menos a 6)</span></h3>
    ${z.muts.length ? z.muts.map((m, i) => mutHTML(c, m, 'lv', i, lvHpAdd(c, z, G))).join('') : `<button class="btn ylw" data-act="lv-bless">ROLAR MUTAÇÃO (1d6)</button>`}` : '';
  const pv = lvPreview(c, z, G);
  const tags = [G.per && 'perícias', G.aff && 'afinidade', G.vant && 'vantagem', G.arch && 'arquétipo', G.pct && '+10% HP/MP'].filter(Boolean);
  openModal(`<h2>NÍVEL ${c.level} → <span class="ye">${nl}</span></h2>
    <div class="row sb">${c.exp < need ? `<p class="or small" style="margin:0">EXP ${fmt(c.exp)}/${fmt(need)}: ainda falta EXP. Suba só se o mestre liberar.</p>` : `<p class="small gr" style="margin:0">EXP ${fmt(c.exp)}/${fmt(need)}: sobra ${fmt(c.exp - need)} para o próximo nível.</p>`}
      <button class="btn ylw" data-act="lv-auto" title="Escolhe atributos do arquétipo, rola os dados, distribui perícias e afinidade pelas diretrizes. Você revisa antes de confirmar.">⚡ AUTOMÁTICO</button></div>
    ${tags.length ? `<p class="tiny">Este nível traz também: <b class="cy">${tags.join(' · ')}</b></p>` : ''}
    <h3>1 · PONTOS ESCOLHIDOS (${left} restante${left === 1 ? '' : 's'})</h3>
    <div class="row">${ATTR_KEYS.map(k => `<button class="btn ${z.chosen.includes(k) ? 'ylw' : ''}" data-act="lv-pick" data-arg="${k}" ${left <= 0 || num(c.attrs[k]) + z.chosen.filter(x => x === k).length >= ATTR_MAX ? 'disabled' : ''}>${k} ${num(c.attrs[k])}${z.chosen.includes(k) ? ' +' + z.chosen.filter(x => x === k).length : ''}</button>`).join('')}
      ${z.chosen.length ? `<button class="btn ghost" data-act="lv-unpick">DESFAZER</button>` : ''}</div>
    <h3 style="margin-top:10px">2 · PONTOS ALEATÓRIOS (2 × 1d8)</h3>
    <div class="row">${z.random.length ? z.random.map(k => `<span class="die pick">${ATTR_KEYS.indexOf(k) + 1}·${k}</span>`).join('') : `<button class="btn" data-act="lv-random">ROLAR 2d8</button>`}
      <span class="tiny dim">1 FOR · 2 VIT · 3 TEC · 4 AGI · 5 INT · 6 MAG · 7 CAR · 8 SOR</span></div>
    <h3 style="margin-top:10px">3 · HP E MP</h3>
    <div class="row">${z.arch ? `<select data-act-change="lv-growth" aria-label="Crescimento do novo arquétipo">${An.growth.map((x, i) => opt(i, z.growth, `${x.hp} + VIT de HP · ${x.mp} + MAG de MP`)).join('')}</select><span class="tiny or">novo arquétipo: escolha o crescimento (vale daqui em diante)</span>`
      : `<span class="small">Crescimento da criação: <b>${esc(g.hp)} + VIT</b> de HP · <b>${esc(g.mp)} + MAG</b> de MP</span>`}
      ${z.hp === null ? `<button class="btn" data-act="lv-hp">ROLAR</button>` : `<span>HP <b class="ye">+${z.hp.total}</b> <span class="tiny dim">${esc(z.hp.text)}</span> · MP <b class="cy">+${z.mp.total}</b> <span class="tiny dim">${esc(z.mp.text)}</span></span>${growOnesBtn('lv-ones', z.hp, z.mp)}`}</div>
    ${lvRetroHTML(c.attrs, mutAttrsAfter(after, z.muts), nl, lvRetroOf(c, z), true)}${perHTML}${affHTML}${vantHTML}${blessHTML}
    ${lvDiffHTML(c, pv.c, pv.extra)}
    ${newMarcos.length ? `<h3 style="margin-top:10px">MARCOS ALCANÇADOS</h3>${newMarcos.map(m => `<p class="small gr">■ ${esc(m.req)}: ${esc(m.text)}</p>`).join('')}` : ''}
    ${notes.length ? `<h3 style="margin-top:10px">ESTE NÍVEL</h3>${notes.map(n => `<p class="small">• ${esc(n)}</p>`).join('')}` : ''}
    <hr class="sep"><div class="row"><button class="btn big grn" data-act="lv-ok" ${ready ? '' : 'disabled'}>CONFIRMAR</button><button class="btn ghost" data-act="modal-close">CANCELAR</button>
      ${!ready ? `<span class="tiny dim">Falta: ${[left > 0 && 'pontos escolhidos', !z.random.length && '2d8', z.hp === null && 'HP/MP', !perOk && 'corrigir perícias', G.aff && !z.aff && 'afinidade', !blessOk && 'bênção de Elysium'].filter(Boolean).join(', ')}</span>` : ''}</div>`);
}
ACT['lv-pick'] = el => { UI.lv.chosen.push(el.dataset.arg); renderLevelModal(); };
ACT['lv-unpick'] = () => { UI.lv.chosen.pop(); renderLevelModal(); };
ACT['lv-random'] = () => { diceGroup('Atributos aleatórios (2d8)'); UI.lv.random = rollDice(2, 8).map(i => ATTR_KEYS[i - 1]); UI.lv.hp = null; UI.lv.mp = null; renderLevelModal(); };
ACT['lv-growth'] = el => { UI.lv.growth = +el.value; UI.lv.hp = null; UI.lv.mp = null; renderLevelModal(); };
ACT['lv-per'] = el => { UI.lv.per[+el.dataset.arg] = el.value; renderLevelModal(); };
ACT['lv-aff'] = el => { UI.lv.aff = el.value; renderLevelModal(); };
ACT['lv-vant'] = el => { UI.lv.vant = el.value; renderLevelModal(); };
// trocar de arquétipo (nível 10) é o único momento em que o crescimento de HP/MP muda
ACT['lv-arch'] = el => { const c = activeChar(); UI.lv.arch = el.value; UI.lv.growth = el.value ? 0 : num(c.growth); UI.lv.hp = null; UI.lv.mp = null; renderLevelModal(); };
const lvArchOf = (c, z) => (z.arch && MT_BOOK.archetypes.find(a => a.name === z.arch)) || archetypeOf(c);
const lvBlessDue = (c, nl) => linIs(c, LIN_ELY) && ELY_BLESS_LEVELS.includes(nl) && !(c.lin?.blessings || []).some(b => b.lv === nl);
// HP/MP que a subida soma antes da bênção (dado do crescimento + 10% nos níveis 10/20/30)
function lvHpAdd(c, z, G) {
  const rt = z.hp ? lvRetroOf(c, z) : { hp: 0, mp: 0 };
  let hp = z.hp ? z.hp.total + rt.hp : 0, mp = z.mp ? z.mp.total + rt.mp : 0;
  if (G.pct) { hp += Math.round((num(c.hp.max) + hp) * 0.1); mp += Math.round((num(c.mp.max) + mp) * 0.1); }
  return { hp, mp };
}
// ficha "como vai ficar" para a tabela RESULTADO FINAL
function lvPreview(c, z, G) {
  const x = deep(c); x.level = c.level + 1; x.attrs = lvAfter(c, z); if (z.arch) x.archetype = z.arch;
  const add = lvHpAdd(c, z, G); x.hp.max += add.hp; x.mp.max += add.mp;
  z.muts.filter(m => mutReady(m, x)).forEach(m => mutApply(x, deep(m), { isChar: true }));
  const d0 = derived(c), d1 = derived(x);
  return { c: x, extra: [['HP máx.', num(c.hp.max), num(x.hp.max)], ['MP máx.', num(c.mp.max), num(x.mp.max)], ['DEF', d0.def, d1.def], ['ESQ', d0.esq, d1.esq], ['PP', d0.pp, d1.pp], ['Deslocamento', d0.move, d1.move]] };
}
ACT['lv-bless'] = () => { const c = activeChar(); UI.lv.muts = [mutRoll(c, { noSix: true })]; renderLevelModal(); };
function lvRollHp(c, z) {
  const Ag = lvArchOf(c, z); const g = Ag.growth[z.growth] || Ag.growth[0];
  // o modificador entra mesmo negativo depois do nível 1; o mínimo por nível é 1
  const sub = { attrs: lvAfter(c, z), aff: c.aff }; z.rollAttrs = { ...sub.attrs };
  z.hp = growRoll(sub, g.hp + ' + VIT', 'Crescimento de HP'); z.mp = growRoll(sub, g.mp + ' + MAG', 'Crescimento de MP');
}
ACT['lv-hp'] = () => { lvRollHp(activeChar(), UI.lv); renderLevelModal(); };
// dado de HP/MP que deu 1: rola de novo, uma única vez
ACT['lv-ones'] = () => { const z = UI.lv; growRerollOnes(z.hp); growRerollOnes(z.mp); renderLevelModal(); };
// ── sugestões do AUTOMÁTICO ──
// atributos: escolha inteligente (rules/levelai.js): base, skills/armas e uso real; o aumento escolhido no arquétipo pesa como preferência
function lvSuggestAttrs(c) {
  const b = archetypeOf(c).bonus?.[c.bonusChoice] || {};
  const out = smartAttrs(c, 2, b); while (out.length < 2) out.push(out[0] || 'VIT');
  return out;
}
// perícias: 2 pontos na perícia já treinada mais alta que ainda cabe +2, 1 na próxima; sem nenhuma, as do melhor atributo
function lvSuggestPer(c) {
  const d = derived(c); const list = periciaList(c).filter(p => p.lv < PERICIA_MAX);
  const score = p => p.lv * 10 + d.mod[p.a];
  const trained = list.filter(p => p.lv > 0).sort((a, b) => score(b) - score(a));
  const fresh = list.filter(p => !p.lv && !p.trained).sort((a, b) => d.mod[b.a] - d.mod[a.a]);
  const two = trained.find(p => p.lv + 2 <= PERICIA_MAX) || fresh[0];
  if (!two) return ['', '', ''];
  const one = [...trained, ...fresh].find(p => p.n !== two.n);
  return [two.n, two.n, one ? one.n : ''];
}
// afinidade: o elemento mais usado nas skills da ficha; empate pela afinidade atual
function lvSuggestAff(c) {
  const use = {}; c.skills.forEach(s => { const k = skillAffKey(s); if (k && AFFS.includes(k)) use[k] = (use[k] || 0) + 1; });
  const ok = AFFS.filter(a => num(c.aff[a].v) < AFF_MAX);
  ok.sort((a, b) => (use[b] || 0) - (use[a] || 0) || num(c.aff[b].v) - num(c.aff[a].v));
  return ok[0] || '';
}
const lvBlank = c => ({ chosen: [], random: [], hp: null, mp: null, growth: num(c.growth), per: ['', '', ''], aff: '', vant: '', arch: '', muts: [] });
// sugestões do AUTOMÁTICO para a próxima subida; noAsk: só vantagens que não pedem escolha (subida sem janela)
function lvAutoFill(c, z, noAsk = false) {
  const G = levelGains(c.level + 1);
  z.chosen = lvSuggestAttrs(c);
  diceGroup('Atributos aleatórios (2d8)'); z.random = rollDice(2, 8).map(i => ATTR_KEYS[i - 1]);
  lvRollHp(c, z); growRerollOnes(z.hp); growRerollOnes(z.mp);
  if (G.per) z.per = lvSuggestPer(c);
  if (G.aff) z.aff = lvSuggestAff(c);
  if (G.vant && !z.vant) {
    const A = archetypeOf(c); const ok = v => !c.vantagens.includes(v.name) && !(noAsk && vantNeedsChoice(v.name));
    z.vant = (A.vantagens.find(ok) || {}).name || '';
  }
  if (lvBlessDue(c, c.level + 1) && !z.muts.length) z.muts = [mutRoll(c, { noSix: true })];
  z.muts.forEach(m => mutAutoChoose(c, m));
}
ACT['lv-auto'] = () => { lvAutoFill(activeChar(), UI.lv); renderLevelModal(); };
// sobe a ficha até o nível pedido sem janelas, com as escolhas do AUTOMÁTICO (a EXP não muda)
function charAutoLevel(c, target) {
  const to = clamp(num(target), 1, LEVEL_CAP); let n = 0;
  diceQuiet(() => { while (c.level < to) { const z = lvBlank(c); lvAutoFill(c, z, true); lvCommit(c, z, true); n++; } });
  return n;
}
ACT['lv-ok'] = () => {
  if (diceBusy()) return; const c = activeChar(), z = UI.lv; const G = levelGains(c.level + 1);
  if (G.per && lvPerCheck(c, z.per).errs.length) return;
  const b = UI.batch ? null : lvSnap(c); const r = lvCommit(c, z); const { vantAsk } = r;
  closeModal(); saveState();
  if (b) logLine(lvLogHTML(`<span class="crit">LEVEL UP!</span> ${L_nm(c.name)} chegou ao nível ${L_n(c.level)}.`, lvCharLogRows(b, c, z, r)));
  refresh();
  if (vantAsk) { vantChooseApply(c, vantAsk); return; }
  // EXP para mais um nível: abre o próximo em seguida
  if (c.exp >= expToNext(c.level) && c.level < LEVEL_CAP) { toast(`${c.name} subiu para o nível ${c.level} e já tem EXP para o ${c.level + 1}.`, 'ok'); ACT.levelup(); }
  else toast(`${c.name} subiu para o nível ${c.level}!`, 'ok');
};
// aplica uma subida já escolhida (z) na ficha; auto: sem gastar EXP
function lvCommit(c, z, auto = false) {
  const need = expToNext(c.level); const G = levelGains(c.level + 1);
  const linBefore = lineageBeforeLevel(c); const rt = lvRetroOf(c, z);
  [...z.chosen, ...z.random].forEach(k => { c.attrs[k] = Math.min(ATTR_MAX, num(c.attrs[k]) + 1); });
  c.level += 1; if (!auto) c.exp = Math.max(0, c.exp - need);
  const hpUp = z.hp.total + rt.hp, mpUp = z.mp.total + rt.mp; const pct = { hp: 0, mp: 0 };
  c.hp.max += hpUp; c.hp.cur += hpUp; c.mp.max += mpUp; c.mp.cur += mpUp;
  if (G.pct) {
    pct.hp = Math.round(c.hp.max * 0.1); pct.mp = Math.round(c.mp.max * 0.1);
    c.hp.max += pct.hp; c.hp.cur += pct.hp; c.mp.max += pct.mp; c.mp.cur += pct.mp;
  }
  // Bênção de Elysium feita dentro da subida ("at" = nível em que o HP/MP dela entrou, para o validador)
  const blessTxt = lvBlessDue(c, c.level) ? z.muts.map(m => { const t = mutApply(c, m, { isChar: true }); c.lin.blessings.push({ lv: c.level, r: m.r, at: c.level, t: Date.now(), hp: m.hp, mp: m.mp, attrs: m.r === 2 ? m.attrs.slice() : undefined, aff: m.aff, skill: m.skillName }); return `Bênção de Elysium ${m.r}: ${t}`; }) : [];
  const mx = magnMaxOf(c); if (mx !== null) { c.magn.cur += mx - c.magn.max; c.magn.max = mx; }
  const per = G.per ? z.per.filter(Boolean) : [];
  per.forEach(n => { const p = periciaList(c).find(x => x.n === n); if (!p) return; if (p.pesq !== undefined) c.pesquisa[p.pesq].lv = Math.min(PERICIA_MAX, num(c.pesquisa[p.pesq].lv) + 1); else c.pericias[n] = Math.min(PERICIA_MAX, perLvl(c, n) + 1); });
  if (G.aff && z.aff) c.aff[z.aff].v = Math.min(AFF_MAX, num(c.aff[z.aff].v) + 1);
  // a vantagem extra entra com o efeito dela; se pedir escolha, a janela abre logo depois da subida
  const vantAsk = G.vant && z.vant && !c.vantagens.includes(z.vant) && vantNeedsChoice(z.vant) ? z.vant : '';
  if (G.vant && z.vant && !c.vantagens.includes(z.vant)) { c.vantagens.push(z.vant); if (!vantAsk) vantApply(c, z.vant); }
  // o crescimento de HP/MP é o da criação; só muda junto com o arquétipo
  const oldArch = c.archetype; if (G.arch && z.arch) { c.archetype = z.arch; c.growth = num(z.growth); c.bonusChoice = null; }
  const linNotes = lineageOnLevel(c, linBefore);
  c.history.push({ t: Date.now(), level: c.level, chosen: z.chosen, random: z.random, hp: z.hp.total, mp: z.mp.total,
    hpRetro: rt.hp || undefined, mpRetro: rt.mp || undefined, per, aff: G.aff ? z.aff : undefined, vant: G.vant ? z.vant : undefined, arch: G.arch && z.arch ? z.arch : undefined, auto: auto || undefined });
  return { G, per, blessTxt, linNotes, oldArch, vantAsk, gain: { roll: { hp: z.hp.total, mp: z.mp.total }, rt, pct } };
}

// ═══ Registro completo da subida (personagem, NPC e demônio): tudo o que mudou, antes → depois ═══
// atributos que mudaram, com o modificador quando ele muda
function lvAttrsTxt(a0, a1) {
  return ATTR_KEYS.filter(k => num(a1[k]) !== num(a0[k])).map(k => {
    const m0 = attrMod(a0[k]), m1 = attrMod(a1[k]);
    return `${k} ${num(a0[k])} → ${num(a1[k])}${m1 !== m0 ? ` (mod ${sign(m0)} → ${sign(m1)})` : ''}`;
  }).join(', ');
}
// [nome, antes, depois]: só os que mudaram
const lvPairsTxt = pairs => pairs.filter(([, a, b]) => a !== b).map(([n, a, b]) => `${n} ${fmt(num(a))} → ${fmt(num(b))}`).join(', ');
// HP ou MP máximo antes → depois e de onde veio cada parte (dado, retroativo, +10%, mutação)
function lvPoolTxt(n, a, b, parts) {
  const known = parts.reduce((t, [, v]) => t + num(v), 0); const rest = Math.round((num(b) - num(a) - known) * 100) / 100;
  const src = [...parts, ['mutação', rest]].filter(([, v]) => v).map(([t, v]) => `${t} ${sign(v)}`).join(', ');
  return `${n} máx. ${fmt(num(a))} → ${fmt(num(b))}${src ? ` (${src})` : ''}`;
}
// afinidades que mudaram (valor e relação)
function lvAffTxt(a0, a1) {
  return AFFS.filter(k => num(a1?.[k]?.v) !== num(a0?.[k]?.v) || (a1?.[k]?.rel || '') !== (a0?.[k]?.rel || ''))
    .map(k => `${affName(k)} ${a0?.[k]?.rel || ''} ${sign(num(a0?.[k]?.v))} → ${a1?.[k]?.rel || ''} ${sign(num(a1?.[k]?.v))}`.replace(/\s+/g, ' ')).join(', ');
}
// habilidades novas ou que acordaram (adormecidas que o nível liberou)
function lvSkillsTxt(s0, s1) {
  const old = new Map(s0.map(s => [s.name, s]));
  return s1.filter(s => !old.has(s.name) || (old.get(s.name).dormant && !s.dormant)).map(s => s.name).join(', ');
}
const lvLogHTML = (head, rows) => head + rows.filter(r => r && r[1]).map(([t, v]) => `<br>· <b>${esc(t)}:</b> ${esc(v)}`).join('');
// cópia leve da ficha para comparar antes → depois (sem copiar fotos e o resto que a subida não muda)
const lvSnap = o => ({ ...o, attrs: { ...o.attrs }, hp: { ...o.hp }, mp: { ...o.mp }, aff: deep(o.aff || {}), pericias: { ...(o.pericias || {}) },
  pesquisa: deep(o.pesquisa || []), skills: (o.skills || []).map(s => ({ ...s })), vantagens: [...(o.vantagens || [])], bonus: { ...(o.bonus || {}) },
  defBase: o.defBase, esqBase: o.esqBase, ppBase: o.ppBase });
// personagem e NPC: b = ficha antes da subida, c = depois, z = escolhas, r = o que lvCommit devolveu
function lvCharLogRows(b, c, z, r) {
  const d0 = derived(b), d1 = derived(c), g = r.gain;
  const p0 = periciaList(b); const per = periciaList(c).map(p => [p, num(p0.find(q => q.n === p.n)?.lv)]).filter(([p, l]) => p.lv !== l)
    .map(([p, l]) => `${p.n} Nv ${l} → ${p.lv}`).join(', ');
  const s0 = slotCount(b), s1 = slotCount(c);
  const slots = ['A', 'P', 'Au'].filter(k => s1[k] !== s0[k]).map(k => `${SLOT_NAMES[k].toLowerCase()} ${s0[k]} → ${s1[k]}`).join(', ');
  const met = new Set(marcosOf(b).filter(m => m.met).map(m => m.req));
  const marcos = marcosOf(c).filter(m => m.met && !met.has(m.req)).map(m => `${m.req}: ${m.text}`).join(' · ');
  const res = lvPairsTxt([['MAGn máx.', magnMaxOf(b), magnMaxOf(c)], ...(linIs(c, LIN_STAR) ? [['Star Power máx.', spMaxOf(b), spMaxOf(c)]] : []),
    ...(linIs(c, LIN_ELY) ? [['Él máx.', elMaxOf(b), elMaxOf(c)]] : [])].filter(([, x]) => x !== null));
  const other = [r.G.vant && z.vant && `vantagem ${z.vant}`, r.G.arch && z.arch && `arquétipo ${r.oldArch} → ${z.arch}`, ...r.blessTxt, ...r.linNotes];
  return [
    ['Atributos', `${lvAttrsTxt(b.attrs, c.attrs)} (escolhidos ${z.chosen.join(', ')}; aleatórios ${z.random.join(', ')})`],
    ['HP', lvPoolTxt('HP', b.hp.max, c.hp.max, [['dado', g.roll.hp], ['retroativo', g.rt.hp], ['+10%', g.pct.hp]])],
    ['MP', lvPoolTxt('MP', b.mp.max, c.mp.max, [['dado', g.roll.mp], ['retroativo', g.rt.mp], ['+10%', g.pct.mp]])],
    ['Perícias', per], ['Afinidade', lvAffTxt(b.aff, c.aff)],
    ['Coeficientes', lvPairsTxt([['DEF', d0.def, d1.def], ['ESQ', d0.esq, d1.esq], ['PP', d0.pp, d1.pp], ['Deslocamento', d0.move, d1.move],
      ['Iniciativa', d0.init, d1.init]])],
    ['Slots de habilidade', slots], ['Habilidades novas ou liberadas', lvSkillsTxt(b.skills, c.skills)], ['Marcos', marcos], ['Recursos', res],
    ['Também', other.filter(Boolean).join('; ')]
  ];
}

// ═══ Validador de ficha: confere a ficha com as regras, caso a caso por linhagem e arquétipo ═══
// Só roda quando o jogador clica. Compara os atributos com o que foi tirado na criação (c.creation) somado às subidas de nível (c.history).
// Cada resultado: { s: 'ok' | 'warn' | 'bad' | 'info', g: grupo, t: texto, fix? }
// fix = { id, label, fn }: o que "Corrigir rapidamente" faz com a ficha (id estável para escolher item a item)
// pontos de perícia que vêm de vantagem (Mestre das Perícias: +6)
const vantPerPts = c => ((c.vantagens || []).includes('Mestre das Perícias') ? 6 : 0);
const perExpected = c => PERICIA_START.reduce((a, b) => a + b, 0) + 3 * Math.floor(c.level / 4) + vantPerPts(c);
// personagem e demônios dele com EXP para subir (aparece no resumo de alertas)
function lvExpAlerts(c, add) {
  if (num(c.exp) >= expToNext(c.level) && c.level < LEVEL_CAP) add('info', 'Nível', `EXP ${fmt(c.exp)} já dá para subir para o nível ${c.level + 1}.`);
  (c.demons || []).filter(demonCanLevel).forEach(d => add('info', 'Nível', `${d.name} tem EXP para subir para o nível ${num(d.level) + 1} (▲ NÍVEL na ficha do demônio).`));
}
function validateChar(c) {
  const out = []; const add = (s, g, t, fix) => out.push({ s, g, t, fix });
  const fx = (id, label, fn) => ({ id, label, fn });
  const L = lineageOf(c), A = archetypeOf(c), d = derived(c);
  const base = c.creation || null; const baseLv = base ? num(base.level, 1) : 1;
  const hist = (c.history || []).filter(h => h && num(h.level) > baseLv).sort((a, b) => num(a.level) - num(b.level));

  // ── nível e experiência ──
  if (c.level < 1 || c.level > LEVEL_CAP) add('bad', 'Nível', `Nível ${c.level} fora do limite (1 a ${LEVEL_CAP}).`, fx('level', `Nível vai para ${clamp(c.level, 1, LEVEL_CAP)}`, () => { c.level = clamp(c.level, 1, LEVEL_CAP); }));
  else add('ok', 'Nível', `Nível ${c.level} de ${LEVEL_CAP}.`);
  lvExpAlerts(c, add);
  if (base && hist.length !== c.level - baseLv) add('warn', 'Nível', `O app registrou ${hist.length} subida(s) de nível desde ${base.manual ? 'a referência' : 'a criação'} (nível ${baseLv}), mas a ficha está no nível ${c.level}. O nível foi mudado à mão ou a subida foi feita fora do app.`);

  // ── atributos: criação + subidas ──
  ATTR_KEYS.forEach(k => { const v = num(c.attrs[k]); if (v < 1 || v > ATTR_MAX) add('bad', 'Atributos', `${k} = ${v}: precisa ficar entre 1 e ${ATTR_MAX}.`, fx('attr-' + k, `${k} vai para ${clamp(v, 1, ATTR_MAX)}`, () => { c.attrs[k] = clamp(num(c.attrs[k]), 1, ATTR_MAX); })); });
  if (!base) {
    add('warn', 'Atributos', 'Esta ficha não tem os valores da criação guardados (foi feita em branco ou antes desta versão): não dá para conferir ponto a ponto. Use "GUARDAR COMO REFERÊNCIA" para conferir daqui para frente.');
  } else {
    const exp = {}; ATTR_KEYS.forEach(k => { exp[k] = num(base.attrs?.[k]); });
    hist.forEach(h => [...(h.chosen || []), ...(h.random || [])].forEach(k => { if (k in exp) exp[k] = Math.min(ATTR_MAX, exp[k] + 1); }));
    (c.lin?.blessings || []).forEach(b => (b.attrs || []).forEach(k => { if (k in exp) exp[k] = Math.min(ATTR_MAX, exp[k] + 1); }));
    const diffs = ATTR_KEYS.map(k => ({ k, dv: num(c.attrs[k]) - exp[k] })).filter(x => x.dv);
    const blessings = L.n === 'Elysium Traveler' ? [5, 10, 15].filter(n => c.level >= n && !(c.lin?.blessings || []).some(b => b.lv === n)).length : 0;
    if (!diffs.length) add('ok', 'Atributos', `Batem com a ${base.manual ? 'referência' : 'criação'} + ${hist.length} subida(s) de nível (${hist.length * 4} pontos).`);
    else {
      const more = diffs.filter(x => x.dv > 0).reduce((s, x) => s + x.dv, 0);
      const txt = diffs.map(x => `${x.k} ${x.dv > 0 ? '+' : ''}${x.dv} (esperado ${exp[x.k]}, está ${num(c.attrs[x.k])})`).join(' · ');
      if (blessings && diffs.every(x => x.dv > 0) && more <= 3 * blessings) add('warn', 'Atributos', `Diferença: ${txt}. Pode ser a Bênção de Elysium (+3 pontos por mutação, até ${3 * blessings} neste nível): confirme com o mestre.`);
      else add('bad', 'Atributos', `Diferença: ${txt}.`, fx('attrs', `Atributos voltam ao esperado (${diffs.map(x => x.k + ' ' + exp[x.k]).join(', ')})`, () => { diffs.forEach(x => { c.attrs[x.k] = exp[x.k]; }); }));
    }
    // HP e MP: criação + crescimento registrado + 10% nos níveis 10, 20 e 30
    let hp = num(base.hp), mp = num(base.mp);
    const blessAt = lv => (c.lin?.blessings || []).filter(b => (b.at ?? b.lv) === lv && b.hp);
    hist.forEach(h => { hp += num(h.hp) + num(h.hpRetro); mp += num(h.mp) + num(h.mpRetro); if (LV_HPMP_LEVELS.includes(h.level)) { hp += Math.round(hp * 0.1); mp += Math.round(mp * 0.1); } blessAt(h.level).forEach(b => { hp += num(b.hp); mp += num(b.mp); }); });
    const formHp = c.atmaForm ? num(c.lin?.atmaHp) : 0, formMp = c.atmaForm ? num(c.lin?.atmaMp) : 0;
    if (hist.every(h => h.hp !== undefined)) {
      const dh = num(c.hp.max) - formHp - hp, dm = num(c.mp.max) - formMp - mp;
      if (!dh && !dm) add('ok', 'HP e MP', `HP máx. ${fmt(hp)} e MP máx. ${fmt(mp)} batem com as rolagens registradas.`);
      else add(blessings ? 'warn' : 'bad', 'HP e MP', `Esperado HP ${fmt(hp)} / MP ${fmt(mp)}; está HP ${fmt(c.hp.max)} / MP ${fmt(c.mp.max)} (${sign(dh)} / ${sign(dm)}).${blessings ? ' Uma Bênção de Elysium não rolada pelo app pode dar +15%.' : ''}${formHp ? ` (sem os +${formHp} HP / +${formMp} MP da forma Atma)` : ''}`,
        blessings ? undefined : fx('hpmp', `HP máx. ${fmt(hp)} e MP máx. ${fmt(mp)} (o atual acompanha)`, () => { const H = hp + formHp, M = mp + formMp; c.hp.cur = clamp(roundMT(num(c.hp.cur) + H - num(c.hp.max)), 0, H); c.mp.cur = clamp(roundMT(num(c.mp.cur) + M - num(c.mp.max)), 0, M); c.hp.max = H; c.mp.max = M; }));
    }
  }
  // afinidade: +1 a cada nível par subido pelo app
  if (base) {
    const expAff = affLevelPoints(c.level, baseLv), gotAff = hist.filter(h => h.aff).length, missAff = hist.filter(h => h.level % 2 === 0 && h.chosen && !h.aff && h.per !== undefined).length;
    if (missAff) add('warn', 'Afinidade', `${missAff} nível(is) par(es) sem o +1 de afinidade registrado.`);
    else if (expAff) add('ok', 'Afinidade', `${gotAff} de ${expAff} ponto(s) de afinidade por nível registrados pelo app (+1 a cada nível par).`);
  }
  if (num(c.hp.cur) > num(c.hp.max)) add('warn', 'HP e MP', `HP atual (${fmt(c.hp.cur)}) acima do máximo (${fmt(c.hp.max)}).`, fx('hp-cur', `HP atual = ${fmt(c.hp.max)}`, () => { c.hp.cur = c.hp.max; }));
  if (num(c.mp.cur) > num(c.mp.max)) add('warn', 'HP e MP', `MP atual (${fmt(c.mp.cur)}) acima do máximo (${fmt(c.mp.max)}).`, fx('mp-cur', `MP atual = ${fmt(c.mp.max)}`, () => { c.mp.cur = c.mp.max; }));

  // ── arquétipo: vantagens, aumento de atributo, crescimento, limitação de skills ──
  const own = A.vantagens.filter(v => c.vantagens.includes(v.name)); const peso = own.reduce((s, v) => s + v.peso, 0);
  const extra = c.vantagens.filter(n => !A.vantagens.some(v => v.name === n));
  const slotsV = vantSlotsAt(c.level);
  if (!slotsV) {
    if (peso !== 2 || extra.length) add('bad', 'Vantagens', `${A.name}: no nível ${c.level} o peso das vantagens deve ser 2 (está ${peso})${extra.length ? ` e não pode ter vantagens de outros arquétipos (${extra.join(', ')})` : ''}.`,
      extra.length ? fx('vant-extra', `Tirar ${extra.join(', ')} (de outro arquétipo)`, () => { c.vantagens = c.vantagens.filter(n => !extra.includes(n)); }) : undefined);
    else add('ok', 'Vantagens', `${A.name}: peso 2.`);
  } else {
    // a vantagem extra pode ser do próprio arquétipo (soma peso) ou de outro (conta em "extra")
    const extraN = extra.length + (peso > 2 ? Math.max(0, Math.min(slotsV - extra.length, own.length - 1)) : 0);
    if (extra.length > slotsV) add('bad', 'Vantagens', `No nível ${c.level} são ${slotsV} vantagem(ns) extra(s) (níveis ${LV_VANT_LEVELS.join(' e ')}); tem ${extra.length} de outros arquétipos: ${extra.join(', ')}.`,
      fx('vant-extra', `Tirar ${extra.slice(slotsV).join(', ')} (fica com as ${slotsV} primeiras)`, () => { const drop = extra.slice(slotsV); c.vantagens = c.vantagens.filter(n => !drop.includes(n)); }));
    else if (peso < 2) add('warn', 'Vantagens', `Peso das vantagens do ${A.name}: ${peso} (deveria ser ao menos 2).`);
    else if (extraN < slotsV) add('warn', 'Vantagens', `Nível ${c.level}: ${slotsV - extraN} vantagem(ns) extra(s) ainda por escolher (de qualquer arquétipo).`);
    else add('ok', 'Vantagens', `Peso ${peso} do ${A.name}${extra.length ? ' + ' + extra.join(', ') : ''} (${slotsV} vantagem(ns) extra(s) pelo nível).`);
  }
  if (c.bonusChoice !== undefined && !A.bonus[c.bonusChoice]) add('warn', 'Arquétipo', 'O aumento de atributos escolhido não existe neste arquétipo (o arquétipo foi trocado?).', fx('bonus', 'Limpar a escolha de aumento de atributos', () => { c.bonusChoice = null; }));
  if (base && base.archetype && base.archetype !== c.archetype) add(c.level >= 10 ? 'info' : 'bad', 'Arquétipo', `Criado como ${base.archetype}, agora ${c.archetype}${c.level >= 10 ? ' (troca permitida a partir do nível 10)' : ': a troca de arquétipo só vale a partir do nível 10'}.`);
  if (!A.growth[num(c.growth)]) add('warn', 'Arquétipo', 'Opção de crescimento de HP/MP inválida para este arquétipo.', fx('growth', 'Usar o 1º crescimento de HP/MP do arquétipo', () => { c.growth = 0; }));
  const { lim: LIM, src: limSrc } = archLimits(A);
  if (LIM) {
    const bad = c.skills.filter(s => s.tier && LIM[s.category] && !s.vant && !s.dormant).map(s => ({ s, need: LIM[s.category][skillLimTier(c, s) - 1] })).filter(x => x.need === null || x.need === undefined ? true : c.level < x.need);
    const src = limSrc === 'mestre' ? ' (tabela do mestre)' : '';
    if (bad.length) add('bad', 'Habilidades', `Limitação do ${A.name}${src}: ${bad.map(x => `${x.s.name} (${x.s.category} T${x.s.tier}${x.need ? ', só no Nv ' + x.need : ', proibida'})`).join(' · ')}.`,
      fx('skill-tier', `Guardar no depósito: ${bad.map(x => x.s.name).join(', ')}`, () => { bad.forEach(x => { x.s.reserve = true; }); }));
    else add('ok', 'Habilidades', `Tiers dentro da limitação do ${A.name} no nível ${c.level}${src}.`);
  } else add('info', 'Habilidades', `${A.name}: sem tabela de limitação de tiers; confira com o mestre.`);

  // ── linhagem: slots e regras próprias ──
  ['A', 'P', 'Au'].forEach(k => { const n = c.skills.filter(s => (s.slot || slotOfSkill(s)) === k && inSlot(s)).length; if (n > d.slots[k]) { const over = c.skills.filter(s => (s.slot || slotOfSkill(s)) === k && inSlot(s)).slice(d.slots[k]); add('bad', 'Habilidades', `${SLOT_NAMES[k]}: ${n} de ${d.slots[k]} slots (${L.n}, nível ${c.level}).`, fx('slots-' + k, `Guardar no depósito as que sobram: ${over.map(s => s.name).join(', ')}`, () => { over.forEach(s => { s.reserve = true; }); })); } });
  if (['A', 'P', 'Au'].every(k => c.skills.filter(s => (s.slot || slotOfSkill(s)) === k && inSlot(s)).length <= d.slots[k])) add('ok', 'Habilidades', `Slots: ativas ${d.slots.A}, passivas ${d.slots.P}, automáticas ${d.slots.Au}.`);
  const mx = magnMaxOf(c);
  if (mx !== null) {
    if (num(c.magn.max) !== mx) add('bad', 'Linhagem', `${L.n}: MAGn máxima no nível ${c.level} é ${fmt(mx)} (${L.magn[0]} + ${L.magn[1]} por nível); a ficha diz ${fmt(c.magn.max)}.`, fx('magn', `MAGn máxima = ${fmt(mx)}`, () => { c.magn.max = mx; }));
    else add('ok', 'Linhagem', `MAGn máxima ${fmt(mx)}.`);
  }
  if (L.n === 'Star Summoner') { const sp = spMaxOf(c); if (num(c.res.SP) > sp) add('bad', 'Linhagem', `Star Power ${c.res.SP} acima do máximo ${sp}.`, fx('sp', `Star Power = ${sp}`, () => { c.res.SP = sp; })); else add('ok', 'Linhagem', `Star Power ${c.res.SP}/${sp}.`); }
  if (L.n === 'Elysium Traveler') { const el = elMaxOf(c); if (num(c.res.EL) > el) add('bad', 'Linhagem', `Él ${c.res.EL} acima do máximo ${el} (6 + 1 por nível).`, fx('el', `Él = ${el}`, () => { c.res.EL = el; })); else add('ok', 'Linhagem', `Él ${c.res.EL}/${el}.`); }
  if (L.atma) {
    if (num(c.res.SAN) < 0 || num(c.res.SAN) > 100) add('bad', 'Linhagem', `Sanidade ${c.res.SAN} fora de 0–100.`, fx('san', `Sanidade = ${clamp(num(c.res.SAN), 0, 100)}`, () => { c.res.SAN = clamp(num(c.res.SAN), 0, 100); }));
    const dl = c.atmaDelta || {}; const pos = ATTR_KEYS.reduce((s, k) => s + Math.max(0, num(dl[k])), 0), neg = ATTR_KEYS.reduce((s, k) => s + Math.min(0, num(dl[k])), 0);
    const oddUps = Math.floor((c.level - 1) / 2); // níveis ímpares depois do 1º (3, 5, 7…)
    if (pos || neg) {
      const expPos = 4 + oddUps; const expNeg = c.level < 10 ? -4 : 0;
      if (pos !== expPos || neg !== expNeg) add('warn', 'Linhagem', `Forma Atma: +${pos} / ${neg} nos atributos; esperado +${expPos} (+2, +1, +1 e 1 por nível ímpar) e ${expNeg} ${c.level < 10 ? '(quatro −1 até o nível 10)' : '(as reduções somem no nível 10)'}.`);
      else add('ok', 'Linhagem', `Forma Atma: +${pos} / ${neg}, como manda o nível ${c.level}.`);
    } else add('warn', 'Linhagem', 'Atma Avatar sem a forma Atma sorteada (aba LINHAGEM).');
  }
  if (L.keys) { const n = c.keys.length; const max = keySlots(c); add(n > max ? 'bad' : n ? 'ok' : 'warn', 'Linhagem', `Demon Keys: ${n} de ${max} slots (6, +1 a cada nível múltiplo de 8).${n ? '' : ' Todo Gazer nasce com uma: adicione na aba LINHAGEM.'}`);
    if (c.lin.keyOn && !c.keys.some(k => k.id === c.lin.keyOn)) add('warn', 'Linhagem', 'A Demon Key equipada não existe mais.', fx('key-on', 'Desequipar a chave que sumiu', () => { c.lin.keyOn = ''; })); }
  if (L.traits) { const n = c.dtraits.length; if (n > L.traits) add('bad', 'Linhagem', `Thenian: ${n} características de demônios em ${L.traits} slots.`); else add('ok', 'Linhagem', `Thenian: ${n}/${L.traits} características de demônios${c.thenRace ? ' · raça ' + c.thenRace : ''}.`); }
  if (L.n === 'Elysium Traveler') { const p = [5, 10, 15].filter(n => c.level >= n && !c.lin.blessings.some(b => b.lv === n)); if (p.length) add('warn', 'Linhagem', `Bênção de Elysium do nível ${p.join(', ')} ainda não rolada (resumo ou aba LINHAGEM).`); }
  if (c.skills.some(s => s.dormant)) add('info', 'Habilidades', `Adormecidas até o nível permitir: ${c.skills.filter(s => s.dormant).map(s => s.name).join(', ')}.`);
  if (L.extraAttr && base && !base.manual) { const s = ATTR_KEYS.reduce((t, k) => t + num(base.demi?.[k]), 0); if (s !== L.extraAttr) add('bad', 'Linhagem', `Demi-Fiend: os pontos aleatórios da criação somam ${s} (deveriam ser ${L.extraAttr}).`); else add('ok', 'Linhagem', `Demi-Fiend: +${L.extraAttr} pontos aleatórios na criação.`); }
  if (L.demons) {
    const lim = demonLimits(c); const sum = c.demons.filter(x => x.summoned).length;
    if (c.demons.length > lim.stock || sum > lim.summoned) add('bad', 'Demônios', `${L.n}: ${sum}/${lim.summoned} invocados e ${c.demons.length}/${lim.stock} no estoque.`,
      sum > lim.summoned ? fx('summoned', `Retornar ao COMP: ${c.demons.filter(x => x.summoned).slice(lim.summoned).map(x => x.name).join(', ')}`, () => { c.demons.filter(x => x.summoned).slice(lim.summoned).forEach(x => { x.summoned = false; }); }) : undefined);
    else add('ok', 'Demônios', `${sum}/${lim.summoned} invocados · ${c.demons.length}/${lim.stock} no estoque.`);
    if (['Devil Summoner', 'Demi-Fiend'].includes(L.n)) {
      // nível do demônio no contrato: guardado pelo app; nas fichas antigas, o nível atual menos as subidas registradas
      const atContract = x => x.contractAt != null ? [num(x.lvAtContract ?? x.lvInit), num(x.contractAt)] : [num(x.level) - (x.history || []).length, c.level];
      const bad = c.demons.filter(x => !x.gmOk && demonOverLevel(c, x)); const gm = c.demons.filter(x => x.gmOk && demonOverLevel(c, x));
      if (gm.length) add('info', 'Demônios', `Acima do nível, liberado pelo mestre: ${gm.map(x => x.name).join(', ')}.`);
      const grew = c.demons.filter(x => !bad.includes(x) && !gm.includes(x) && num(x.level) > c.level);
      if (bad.length) add('bad', 'Demônios', `${L.n} não contrata demônio de nível maior que o seu: ${bad.map(x => `${x.name} (Nv ${atContract(x)[0]} no contrato)`).join(', ')}. Se foi por meio especial, o mestre marca "mestre deixou" na aba DEMÔNIOS.`);
      if (grew.length) add('info', 'Demônios', `Passaram do seu nível depois do contrato (permitido): ${grew.map(x => `${x.name} (Nv ${x.level})`).join(', ')}.`);
    }
  }
  // cada demônio contratado contra o registro do compêndio (detalhes no botão VALIDAR da ficha do demônio)
  if (typeof validateDemon === 'function') { const off = c.demons.filter(x => validateDemon(x).some(r => r.s === 'bad')); if (off.length) add('warn', 'Demônios', `Diferente do registro do compêndio: ${off.map(x => x.name).join(', ')} (botão VALIDAR na ficha do demônio).`); }
  if (!L.demons && c.demons.length && !['Thenian'].includes(L.n)) add('info', 'Demônios', `${L.n} tem ${c.demons.length} demônio(s) na ficha; o livro não dá limite para esta linhagem.`);
  if (L.wip) add('info', 'Linhagem', `${L.n} está em atualização no livro: os números são provisórios.`);

  // ── perícias, pesquisa e proficiências ──
  const perLv = PERICIAS.map(p => perLvl(c, p.n)).concat((c.pesquisa || []).map(p => num(p.lv)));
  const tot = perLv.reduce((a, b) => a + b, 0); const expPer = perExpected(c);
  if (perLv.some(v => v > PERICIA_MAX)) add('bad', 'Perícias', `Nível de perícia acima de ${PERICIA_MAX}.`, fx('per-max', `Perícias acima de ${PERICIA_MAX} voltam para ${PERICIA_MAX}`, () => { Object.keys(c.pericias).forEach(n => { c.pericias[n] = Math.min(PERICIA_MAX, num(c.pericias[n])); }); c.pesquisa.forEach(p => { p.lv = Math.min(PERICIA_MAX, num(p.lv)); }); }));
  if (tot > expPer) add('bad', 'Perícias', `${tot} pontos de perícia; no nível ${c.level} são ${expPer} (12 da criação + 3 a cada nível múltiplo de 4).`);
  else if (tot < expPer) add('warn', 'Perícias', `${tot} de ${expPer} pontos de perícia distribuídos: faltam ${expPer - tot}.`);
  else add('ok', 'Perícias', `${tot} pontos de perícia, como manda o nível ${c.level}.`);
  if (c.proficiencias.length < 5 || !c.proficiencias.some(n => PROFICIENCIAS.find(x => x.n === n)?.w)) add('warn', 'Perícias', `Proficiências: ${c.proficiencias.length} (na criação são 5, ao menos uma de arma).`);

  // ── inventário ──
  if (c.comp && d.memUsed > compMem(c)) add('bad', 'COMP', `Memória do COMP ${d.memUsed}/${compMem(c)}.`);
  const eqc = equipCount(c); Object.keys(EQUIP_LIMITS).forEach(k => { if (eqc[k] > EQUIP_LIMITS[k]) { const extraEq = c.equip.filter(e => e.equipped && equipSlot(e) === k).slice(EQUIP_LIMITS[k]); add('bad', 'COMP', `${EQUIP_SLOT_NAMES[k]} equipados: ${eqc[k]} de ${EQUIP_LIMITS[k]}.`, fx('equip-' + k, `Desequipar ${extraEq.map(e => e.n).join(', ')}`, () => { extraEq.forEach(e => { e.equipped = false; }); })); } });
  return out;
}
const VAL_ICON = { ok: '<span class="gr">■</span>', warn: '<span class="or">▲</span>', bad: '<span class="rd">✖</span>', info: '<span class="cy">●</span>' };
ACT['validate'] = () => {
  const c = activeChar(); if (!c) return; const r = validateChar(c);
  const n = s => r.filter(x => x.s === s).length; const groups = [...new Set(r.map(x => x.g))]; const fixes = valFixes(r);
  openModal(`<h2>VALIDADOR · ${esc(c.name.toUpperCase())}</h2>
    <p class="small">${esc(c.lineage)} · ${esc(c.archetype)} · nível ${c.level} — <b class="gr">${n('ok')} certo(s)</b> · <b class="or">${n('warn')} aviso(s)</b> · <b class="rd">${n('bad')} erro(s)</b></p>
    <div class="valbox">${groups.map(g => `<h3>${esc(g.toUpperCase())}</h3>${r.filter(x => x.g === g).map(x => `<p class="small vrow ${x.s}">${VAL_ICON[x.s]} ${esc(x.t)}${x.fix ? ' <span class="tag cy" title="' + esc(x.fix.label) + '">CORRIGÍVEL</span>' : ''}</p>`).join('')}`).join('')}</div>
    ${fixes.length ? `<div class="win slate vfix"><h3>⚡ CORRIGIR RAPIDAMENTE <span class="tiny dim">${fixes.length} item(ns)</span></h3>
      <div class="row"><button class="btn ylw" data-act="vfix-all" title="${esc(fixes.map(f => f.label).join(' · '))}">CORRIGIR TUDO</button><button class="btn" data-act="vfix-pick">ESCOLHER O QUE CORRIGIR</button></div></div>` : ''}
    <p class="tiny dim">${c.creation ? `Referência: ${c.creation.manual ? 'guardada à mão no nível ' + c.creation.level : 'valores tirados na criação'} (${new Date(c.creation.t).toLocaleDateString('pt-BR')}).` : 'Sem valores da criação guardados.'} Nada muda na ficha sem você mandar corrigir.</p>
    <div class="row"><button class="btn ghost" data-act="validate-ref" title="Usa os atributos, HP e MP atuais como ponto de partida das próximas conferências">GUARDAR COMO REFERÊNCIA</button><span class="grow"></span><button class="btn grn" data-act="modal-close">FECHAR</button></div>`);
};
// correções disponíveis (uma por id)
function valFixes(r) { const seen = new Set(); return r.filter(x => x.fix && !seen.has(x.fix.id) && seen.add(x.fix.id)).map(x => x.fix); }
function applyFixes(c, ids) {
  const done = []; valFixes(validateChar(c)).filter(f => !ids || ids.includes(f.id)).forEach(f => { f.fn(); done.push(f.label); });
  if (!done.length) return 0;
  saveState(); logLine(`${L_ok('Ficha corrigida')} (${L_nm(c.name)}): ${esc(done.join(' · '))}.`); toast(`${done.length} correção(ões) aplicada(s).`, 'ok');
  return done.length;
}
ACT['vfix-all'] = () => { const c = activeChar(); if (!c) return; applyFixes(c, null); refresh(); ACT.validate(); };
ACT['vfix-pick'] = () => {
  const c = activeChar(); if (!c) return; const r = validateChar(c);
  const items = r.filter(x => x.fix).filter((x, i, a) => a.findIndex(y => y.fix.id === x.fix.id) === i);
  openModal(`<h2>CORRIGIR · ESCOLHA</h2><p class="small dim">Marque o que corrigir. O resto da ficha não muda.</p>
    <div class="vpick">${items.map(x => `<label class="row vprow ${x.s}"><input type="checkbox" class="vfix-cb" value="${esc(x.fix.id)}" checked><span><b>${esc(x.fix.label)}</b><br><span class="tiny dim">${VAL_ICON[x.s]} ${esc(x.t)}</span></span></label>`).join('')}</div>
    <div class="row" style="margin-top:8px"><button class="btn ghost" data-act="vfix-none">DESMARCAR TODOS</button><span class="grow"></span><button class="btn grn" data-act="vfix-go">CORRIGIR SELECIONADOS</button><button class="btn ghost" data-act="validate">VOLTAR</button></div>`);
};
ACT['vfix-none'] = () => { document.querySelectorAll('.vfix-cb').forEach(b => { b.checked = false; }); };
ACT['vfix-go'] = () => {
  const c = activeChar(); const ids = [...document.querySelectorAll('.vfix-cb:checked')].map(b => b.value);
  if (!ids.length) { toast('Nada marcado.', 'info'); return; }
  applyFixes(c, ids); refresh(); ACT.validate();
};
ACT['validate-ref'] = () => {
  const c = activeChar(); if (!c) return;
  askConfirm(`Guardar os atributos, HP e MP atuais de ${c.name} (nível ${c.level}) como referência? As próximas validações vão conferir a partir daqui.${c.creation && !c.creation.manual ? ' Os valores da criação deixam de ser usados.' : ''}`, 'GUARDAR', () => {
    c.creation = { t: Date.now(), manual: true, level: c.level, attrs: { ...c.attrs }, hp: num(c.hp.max), mp: num(c.mp.max), archetype: c.archetype, lineage: c.lineage };
    saveState(); toast('Referência guardada.', 'ok'); ACT.validate();
  }, false);
};

