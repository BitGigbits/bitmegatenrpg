// ═══ LINHAGENS: as regras próprias de cada linhagem viram botões ═══
// Resumo (cartões de recurso), aba LINHAGEM (painel completo), tela de demônios (painel do invocador),
// rodada de combate (recargas e custos por rodada) e subida de nível (recursos e bênçãos).
// Estado em c.lin (ver normalizeChar), Demon Keys em c.keys, características de demônio do Thenian em c.dtraits, mantras em c.mantras.

const LIN_STAR = 'Star Summoner', LIN_DEVIL = 'Devil Summoner', LIN_GAZER = 'Demon Gazer', LIN_ELY = 'Elysium Traveler', LIN_ATMA = 'Atma Avatar', LIN_DEMI = 'Demi-Fiend', LIN_THEN = 'Thenian';
const linIs = (c, n) => lineageOf(c).n === n;
const DMG_AFFS = [...AFF_GROUPS[0].list, ...AFF_GROUPS[1].list];
const ELY_BLESS_LEVELS = [5, 10, 15];
// Alvos Preferidos do Atma (Sanidade recuperada ao devorar)
const ATMA_PREY = [['Demi-Fiend', 20], ['Atma Avatar', 20], ['Demon Gazer', 10], ['Demônio', 8], ['Persona User', 8], ['Devil Summoner', 8], ['Star Summoner', 5], ['Elysium Traveler', 1]];

// ── utilidades de habilidade ──
// nível exigido pela limitação do arquétipo (0 = livre, Infinity = proibida)
function skillTierNeed(c, s) {
  const { lim } = archLimits(archetypeOf(c)); if (!lim || !s.tier || !lim[s.category]) return 0;
  const n = lim[s.category][skillLimTier(c, s) - 1]; return n === null || n === undefined ? Infinity : n;
}
// tier que conta para a limitação do arquétipo: o Star Summoner ignora os tiers que a melhoria somou (até o tier 7)
const skillLimTier = (c, s) => (linIs(c, LIN_STAR) && num(s.up) ? num(s.baseTier ?? s.tier) : num(s.tier));
const skillCanLearn = (c, s) => c.level >= skillTierNeed(c, s);
function slotIsFull(c, s) { const k = s.slot || slotOfSkill(s); return c.skills.filter(x => (x.slot || slotOfSkill(x)) === k && inSlot(x)).length >= derived(c).slots[k]; }
function skillFromName(name) { const b = findSkill(name); return b ? { ...deep(b), slot: slotOfSkill(b) } : { name, category: '', element: '', desc: '', missing: true, slot: 'A' }; }
// entrega uma habilidade à ficha: slot cheio → depósito; tier travado → adormecida (Atma) ou recusada
function giveSkill(c, name, from, { dormant = false } = {}) {
  if (c.skills.some(x => fold(x.baseName || x.name) === fold(name))) return { dup: true };
  const s = skillFromName(name); s.from = from;
  if (!skillCanLearn(c, s)) { if (!dormant) return { blocked: true, s }; s.dormant = true; }
  if (slotIsFull(c, s)) s.reserve = true;
  c.skills.push(s); return { s };
}
const giveSkillMsg = (r, name) => r.dup ? `${name}: já está na ficha.` : r.blocked ? `${name}: o tier passa da limitação do arquétipo neste nível.` : `${name}${r.s.dormant ? ' (adormecida até o nível permitir)' : ''}${r.s.reserve ? ' foi para o depósito (slots cheios)' : ' aprendida'}.`;

// demônios para escolher: compêndio + demônios da ficha
function demonOptions(c, filter = () => true) {
  const mine = (c?.demons || []).filter(filter).map(d => opt(d.id, '', `★ ${d.name} · Nv ${d.level} (seu)`)).join('');
  const comp = compVisible().filter(filter).slice().sort((a, b) => a.sub.localeCompare(b.sub) || a.level - b.level).map(d => opt(d.id, '', `${d.sub} · ${d.name} · Nv ${d.level}`)).join('');
  return (mine ? `<optgroup label="Da ficha">${mine}</optgroup>` : '') + `<optgroup label="Compêndio">${comp}</optgroup>`;
}
const pickedDemon = id => findDemon(document.getElementById(id)?.value || '');

// ═══ CARTÕES DO RESUMO ═══
function lineageResHTML(c, d, vt) {
  const L = lineageOf(c); let h = ''; const lin = c.lin;
  if (L.n === LIN_STAR) {
    const b = Math.floor(c.level / 4);
    h += vt('sp', '✦ STAR POWER', `<input type="number" min="0" data-bind="res.SP" value="${c.res.SP}" aria-label="Star Power"> <span class="tiny dim">/ ${d.spMax}</span>`,
      `<div class="bar sp"><b style="width:${barPct(c.res.SP, d.spMax)}%"></b></div><div class="row vtb"><button class="btn ghost" data-act="sp-gain" data-arg="kill" title="Matou um demônio">+${2 + b} ABATE</button><button class="btn ghost" data-act="sp-gain" data-arg="assist" title="Ajudou a matar">+${1 + b} APOIO</button></div>`);
  }
  if (L.res.some(r => r.k === 'EL')) {
    const cd = num(lin.elCd);
    h += vt('el', '✧ ÉL', `<input type="number" min="0" data-bind="res.EL" value="${c.res.EL}" aria-label="Él"> <span class="tiny dim">/ ${d.elMax}</span>${cd ? ` <span class="tag or" title="Recarga 2: usou na rodada 1, volta na rodada 3 (rodadas alternadas)">recarga ${cd}</span>` : ''}`,
      `<div class="bar el"><b style="width:${barPct(c.res.EL, d.elMax)}%"></b></div><div class="row vtb"><button class="btn ghost" data-act="el-use" data-arg="1" title="Revigorar: 15% do HP e MP máximos por Él">REVIGORAR 1</button><button class="btn ghost" data-act="el-menu" title="Fortalecer, Ação Extra, recuperar e dar Él">PODERES</button><button class="btn ghost" data-act="el-rest" title="Descanso longo">+${3 + Math.floor(c.level / 3)} DESCANSO</button></div>`);
  }
  if (L.atma) {
    h += vt('san', '☾ SANIDADE', `<input type="number" min="0" max="100" data-bind="res.SAN" value="${c.res.SAN}" aria-label="Sanidade"> <span class="tiny dim">/ 100</span>${c.res.SAN <= 0 ? ' <span class="tag rd">DESCONTROLADO</span>' : c.res.SAN <= 15 ? ' <span class="tag or">FÚRIA</span>' : ''}`,
      `<div class="bar san ${c.res.SAN <= 15 ? 'low' : ''}"><b style="width:${barPct(c.res.SAN, 100)}%"></b></div><div class="row vtb"><button class="btn ghost" data-act="atma-devour" title="Devorar: Sanidade, MAGn e AP">DEVORAR</button>${c.res.SAN <= 15 ? `<button class="btn red" data-act="atma-fury" title="INT dificuldade 40 para não perder o controle">FÚRIA INT 40</button>` : ''}</div>`);
    const ap = atmaApCard(c);
    h += vt('ap', '◆ AP · ATMA', `${ap.val}${c.atmaForm ? ` <span class="tag pk" title="Rodadas transformado neste combate">rod. ${num(lin.atmaRounds)}</span>${num(lin.atmaImmune) ? ' <span class="tag gr">imune</span>' : ''}` : ''}`,
      `${ap.bar}<div class="row vtb"><button class="btn ${c.atmaForm ? 'red' : 'ylw'}" data-act="atma-toggle" title="${c.atmaForm ? 'Voltar à forma humana' : `Custa ${35 + 7 * c.level} MAGn e 5 SAN; dá +${atmaExtra(c).hp} HP e +${atmaExtra(c).mp} MP`}">${c.atmaForm ? 'DESTRANSFORMAR' : 'TRANSFORMAR'}</button>${c.atmaForm ? `<button class="btn ghost" data-act="atma-round" title="Início de rodada (ou 5 minutos fora de combate): −${5 + 3 * c.level} MAGn, −2 SAN">RODADA</button><button class="btn ghost" data-act="atma-kill" title="Derrotou um inimigo: 1 rodada sem custo">ABATE</button>` : ''}</div>`);
  }
  if (L.keys) {
    const on = c.keys.find(k => k.id === lin.keyOn);
    h += vt('kg', '⚿ DEMON KEY', `<select data-act-change="key-equip" aria-label="Demon Key equipada"><option value="">— nenhuma —</option>${c.keys.map(k => opt(k.id, lin.keyOn, `${k.name} Lv ${k.lv}`)).join('')}</select> <span class="tiny dim">${c.keys.length}/${keySlots(c)}</span>`,
      `${on && on.traits.length ? `<p class="tiny dim ktr" title="${esc(on.traits.join(' · '))}">${esc(on.traits.join(' · '))}</p>` : ''}<div class="row vtb">${lin.gaze ? `<button class="btn ylw" data-act="gaze-absorb" title="Golpe final ou negociação: a chave entra">ABSORVER ${esc(lin.gaze.name)} (${lin.gaze.rounds})</button>` : `<button class="btn ghost" data-act="gaze" ${num(lin.gazeCd) ? `disabled title="Recarga: ${lin.gazeCd === -1 ? '1 hora' : lin.gazeCd + ' rodadas'}"` : 'title="Ver o valor em MAGn de um demônio e abrir um slot de chave"'}>GAZE${num(lin.gazeCd) ? ` (${lin.gazeCd === -1 ? '1h' : lin.gazeCd})` : ''}</button>`}
        <button class="btn ghost" data-act="bolt" ${num(lin.boltCd) ? `disabled title="Recarga ${lin.boltCd} rodadas"` : `title="${4 + Math.floor(c.level / 4)}d6 · ${30 + 5 * c.level} MAGn + dano"`}>BOLT ${num(lin.boltCd) ? '(' + lin.boltCd + ')' : (4 + Math.floor(c.level / 4)) + 'd6'}</button></div>`);
  }
  if (L.demons) {
    const dl = demonLimits(c); const summ = c.demons.filter(x => x.summoned);
    h += vt('dm', '☗ DEMÔNIOS', `<b class="lg">${summ.length}</b>/<span>${dl.summoned}</span> <span class="tiny dim">invocados · ${c.demons.length}/${dl.stock} estoque</span>`,
      `${summ.length ? `<p class="tiny dim" style="margin:2px 0 0">${summ.map(x => `${esc(x.name)} <span class="hp-mini">${fmt(x.hp.cur)}/${fmt(x.hp.max)}</span>`).join(' · ')}</p>` : ''}<div class="row vtb"><button class="btn ghost" data-act="sheet-tab" data-arg="dm">PAINEL</button><button class="btn ghost" data-act="exp-split" title="Divide o EXP do combate entre você e os demônios">EXP DO COMBATE</button></div>`);
  }
  if (L.traits) {
    const t = lin.temp;
    h += vt('th', '✿ CARACTERÍSTICAS', `<b class="lg">${c.dtraits.length}</b><span class="tiny dim">/${L.traits} de demônios</span>${t ? ` <span class="tag gr">${esc(t.name)} Nv ${t.lv} · ${t.rounds} rod.</span>` : ''}`,
      `<div class="row vtb"><button class="btn ghost" data-act="sheet-tab" data-arg="lin">GERENCIAR</button>${c.dtraits.length && !t ? `<button class="btn ghost" data-act="then-temp-menu" title="Invocação temporária: 3 rodadas">INVOCAR 3 ROD.</button>` : ''}</div>`);
  }
  if (L.n === LIN_DEMI) h += vt('dc', '⛧ CONTRATO', '<span class="tiny dim">troca HP, MP ou MAGn</span>', '<div class="row vtb"><button class="btn ghost" data-act="demi-contract">CONTRATO DEMONÍACO</button></div>');
  if (L.n === LIN_ELY) { const p = elyBlessPending(c); if (p.length) h += vt('bl', '✶ BÊNÇÃO', `<span class="tiny or">nível ${p[0]} pendente</span>`, `<div class="row vtb"><button class="btn ylw" data-act="ely-bless">ROLAR BÊNÇÃO</button></div>`); }
  return h;
}
ACT['go-dm-panel'] = () => go('status', 'dm');

// ═══ STAR SUMMONER ═══
function spGain(c, n, why) { const before = num(c.res.SP); c.res.SP = Math.min(spMaxOf(c), before + n); logLine(`${L_nm(c.name)} ${L_ok('+' + (c.res.SP - before) + ' SP')} (${why})${c.res.SP - before < n ? ' · Star Power cheio' : ''}.`); }
ACT['sp-gain'] = el => {
  const c = activeChar(); const b = Math.floor(c.level / 4);
  if (el.dataset.arg === 'kill') spGain(c, 2 + b, 'matou um demônio'); else spGain(c, 1 + b, 'apoio no abate');
  saveState(); refresh();
};
const skUpMax = s => { const b = num(s.baseTier ?? s.tier); return b >= 6 ? 1 : b === 5 ? 2 : 3; };
const skUpCost = s => 5 * num(s.tier);
ACT['sk-up'] = el => {
  const c = activeChar(); const s = c.skills[+el.dataset.arg]; if (!s) return;
  if (!s.tier) { toast('Esta habilidade não tem tier: defina o tier antes de melhorar.', 'bad'); return; }
  if (num(s.up) >= skUpMax(s)) { toast(`${s.name} já está no máximo de melhorias.`, 'info'); return; }
  const cost = skUpCost(s); if (num(c.res.SP) < cost) { toast(`Star Power insuficiente (${cost}).`, 'bad'); return; }
  c.res.SP -= cost; s.baseTier = s.baseTier ?? num(s.tier); s.baseName = s.baseName || s.name; s.up = num(s.up) + 1; s.tier = s.baseTier + s.up; s.name = `${s.baseName} +${s.up}`;
  logLine(`${L_nm(c.name)} ${L_ok('melhorou')} ${L_c(s.baseName)} para ${L_c(s.name)} (T${s.tier}): −${cost} SP.`); saveState(); refresh();
};
// depósito: guardar é livre; retomar custa 2 × tier de SP para o Star Summoner
ACT['sk-reserve'] = el => {
  const c = activeChar(); const s = c.skills[+el.dataset.arg]; if (!s) return;
  if (!s.reserve) { s.reserve = true; logLine(`${L_nm(c.name)} guardou ${L_c(s.name)} no depósito.`); saveState(); refresh(); return; }
  const k = s.slot || slotOfSkill(s); if (c.skills.filter(x => (x.slot || slotOfSkill(x)) === k && inSlot(x)).length >= derived(c).slots[k]) { toast(`Slots de ${SLOT_NAMES[k].toLowerCase()} cheios: guarde outra primeiro.`, 'bad'); return; }
  if (linIs(c, LIN_STAR)) { const cost = 2 * num(s.tier || 1); if (num(c.res.SP) < cost) { toast(`Retomar custa ${cost} SP.`, 'bad'); return; } c.res.SP -= cost; logLine(`${L_nm(c.name)} retomou ${L_c(s.name)} do depósito: −${cost} SP.`); }
  else logLine(`${L_nm(c.name)} retomou ${L_c(s.name)} do depósito.`);
  s.reserve = false; saveState(); refresh();
};
// botões da linhagem no cartão de habilidade (ficha)
function lineageSkillBtns(c, s, i) {
  let h = `<button class="btn ghost" data-act="sk-reserve" data-arg="${i}" title="${s.reserve ? (linIs(c, LIN_STAR) ? `Retomar: ${2 * num(s.tier || 1)} SP` : 'Volta a ocupar o slot') : 'Guarda no depósito (libera o slot)'}">${s.reserve ? 'RETOMAR' : 'GUARDAR'}</button>`;
  if (linIs(c, LIN_STAR) && s.tier && num(s.up) < skUpMax(s)) h += `<button class="btn ylw" data-act="sk-up" data-arg="${i}" title="Melhorar (${num(s.up)}/${skUpMax(s)}): o tier sobe 1">+1 · ${skUpCost(s)} SP</button>`;
  return h;
}
// o que a melhoria mudou: o mestre escreve; o jogador lê
const upNoteHTML = (s, i) => isMaster() ? `<label class="f"><span>MELHORIA ${esc(s.name)} (o mestre decide)</span><input type="text" class="full" data-bind="skills.${i}.upNote" value="${esc(s.upNote || '')}" placeholder="Ex.: dano 2d8 + MAG, custo 8 MP"></label>` : `<span class="cy">${esc(s.name)}:</span> ${s.upNote ? hl(s.upNote) : '<span class="mut">o mestre ainda não anotou o que mudou</span>'}`;
// demônio chegou ao nível da última skill: Star (SP + Demon Whisper) e Demi-Fiend (Sussurro)
function lineageDemonLevel(d) {
  const c = S.chars.find(x => x.demons.includes(d)); if (!c || num(d.level) !== num(d.lvMax)) return;
  if (linIs(c, LIN_STAR)) { spGain(c, d.level + 2 + Math.floor(c.level / 4), `${d.name} chegou ao nível máximo de habilidades`); saveState(); }
  if ((linIs(c, LIN_STAR) || linIs(c, LIN_DEMI)) && !d.whispered) setTimeout(() => runAct(() => openWhisper(c, d)), 0);
}
function openWhisper(c, d) {
  const star = linIs(c, LIN_STAR);
  const rows = d.skills.map((s, i) => { const known = c.skills.some(x => fold(x.baseName || x.name) === fold(s.name)); const ok = !known && skillCanLearn(c, s);
    return `<label class="row wrow"><input type="${star ? 'checkbox' : 'radio'}" name="wh" value="${i}" ${ok ? (star ? 'checked' : '') : 'disabled'}><span>${skillIcon(s, 'sm')} <b>${esc(s.name)}</b> <span class="tiny dim">${esc(s.category || '')} ${s.tier ? 'T' + s.tier : ''}</span> ${known ? '<span class="tag mut">já tem</span>' : ok ? '' : `<span class="tag rd">tier acima do ${esc(c.archetype)}</span>`}</span></label>`; }).join('');
  openModal(`<h2>${star ? 'DEMON WHISPER' : 'SUSSURRO DEMONÍACO'} · ${esc(d.name)}</h2>
    <p class="small dim">${star ? 'Só agora, quando o demônio chega ao nível máximo de habilidades: aprenda todas as que o arquétipo permite. Depois a chance passa.' : 'Escolha UMA habilidade. Depois disso este demônio nunca mais ensina nada a você.'}</p>
    <div class="vpick">${rows || '<p class="mut">Sem habilidades.</p>'}</div>
    <div class="row" style="margin-top:8px"><button class="btn grn" data-act="whisper-ok" data-arg="${esc(d.id)}">APRENDER</button><button class="btn ghost" data-act="whisper-skip" data-arg="${esc(d.id)}">DISPENSAR</button></div>`);
}
ACT['whisper'] = el => { const c = activeChar(); const d = findDemon(el.dataset.arg); if (d) openWhisper(c, d); };
ACT['whisper-ok'] = el => {
  const c = activeChar(); const d = findDemon(el.dataset.arg); const picks = [...document.querySelectorAll('input[name=wh]:checked')].map(b => d.skills[+b.value]).filter(Boolean);
  if (!picks.length) { toast('Nada marcado.', 'info'); return; }
  const msgs = picks.map(s => giveSkillMsg(giveSkill(c, s.name, d.name), s.name)); d.whispered = true; closeModal();
  logLine(`${L_c(linIs(c, LIN_STAR) ? 'Demon Whisper' : 'Sussurro')} de ${L_nm(d.name)} para ${L_nm(c.name)}: ${esc(msgs.join(' '))}`); saveState(); refresh();
};
ACT['whisper-skip'] = el => { const d = findDemon(el.dataset.arg); if (d && linIs(activeChar(), LIN_STAR)) d.whispered = true; closeModal(); saveState(); refresh(); };

// ═══ INVOCADORES (Star, Devil, Demi-Fiend): manutenção, EXP, ceifa, contratos ═══
function upkeepOf(c, d) {
  const n = lineageOf(c).n;
  if (n === LIN_STAR) return { sp: Math.ceil(num(d.level) / 2) + 1, every: '4 horas' };
  if (n === LIN_DEVIL) return { magn: num(d.magnCost), every: '1 hora' };
  if (n === LIN_DEMI) return { magn: num(d.magnCost), macca: num(d.maccaCost), every: '3 horas' };
  return null;
}
const upkeepTxt = u => [u.sp && `${u.sp} SP`, u.magn && `${fmt(u.magn)} MAGn`, u.macca && `${fmt(u.macca)} ћ`].filter(Boolean).join(' + ') || 'grátis';
ACT['dm-upkeep'] = el => {
  const c = activeChar(); const d = findDemon(el.dataset.arg); const u = upkeepOf(c, d); if (!u || !d.summoned) return;
  if (u.sp) { if (num(c.res.SP) < u.sp) { toast(`SP insuficiente (${u.sp}).`, 'bad'); return; } c.res.SP -= u.sp; logLine(`${L_nm(c.name)} manteve ${L_nm(d.name)} por mais ${u.every}: −${u.sp} SP.`); }
  else {
    const fromD = Math.min(num(d.alloc), u.magn), rest = u.magn - fromD;
    if (num(c.magn.cur) < rest) { toast(`MAGn insuficiente (${fmt(rest)}). ${d.name} vai cobrar.`, 'bad'); return; }
    if (u.macca && num(c.macca) < u.macca) { toast(`Macca insuficiente (${fmt(u.macca)} ћ). ${d.name} vai cobrar.`, 'bad'); return; }
    d.alloc = num(d.alloc) - fromD; c.magn.cur -= rest; if (u.macca) c.macca = Math.max(0, num(c.macca) - u.macca);
    logLine(`${L_nm(c.name)} pagou ${L_nm(d.name)} por mais ${u.every}: −${fmt(u.magn)} MAGn${fromD ? ` (${fmt(fromD)} da MAGn alocada)` : ''}${u.macca ? `, −${fmt(u.macca)} ћ` : ''}.`);
  }
  saveState(); refresh();
};
ACT['dm-alloc'] = el => {
  const c = activeChar(); const d = findDemon(el.dataset.arg); const v = Math.max(0, num(document.getElementById('alloc-' + d.id)?.value));
  if (!v) return; if (num(c.magn.cur) < v) { toast('MAGn insuficiente.', 'bad'); return; }
  c.magn.cur -= v; d.alloc = num(d.alloc) + v; logLine(`${L_nm(c.name)} alocou ${fmt(v)} MAGn em ${L_nm(d.name)} (pagamento adiantado).`); saveState(); refresh();
};
// porcentagem de EXP de cada demônio
function expShare(c, total) {
  const n = lineageOf(c).n; const summ = c.demons.filter(d => d.summoned); const cmp = d => num(d.level) < c.level ? 'menor' : num(d.level) > c.level ? 'maior' : 'igual';
  if (n === LIN_STAR) return { char: total, demons: c.demons.map(d => { const p = !d.summoned ? 0.5 : num(d.level) < num(d.lvMax) ? 1.5 : 1; return { d, p, why: !d.summoned ? 'no espectro' : p > 1 ? 'invocado, aprendendo' : 'invocado' }; }) };
  if (n === LIN_DEVIL) {
    if (!summ.length) return { char: total, demons: [], note: 'Nenhum demônio invocado: o EXP é todo seu.' };
    const half = Math.round(total / 2);
    return { char: total - half, base: half, demons: summ.map(d => { const k = cmp(d); return { d, p: k === 'menor' ? 1.5 : k === 'maior' ? 0.5 : 1, why: `nível ${k} que o seu` }; }), note: 'Metade para você; a outra metade vai para cada demônio invocado (o mesmo valor), com o ajuste de nível.' };
  }
  if (n === LIN_DEMI) return { char: total, demons: summ.map(d => { const k = cmp(d); return { d, p: k === 'menor' ? 1.75 : k === 'maior' ? 0.75 : 1.25, why: `nível ${k} que o seu` }; }) };
  return { char: total, demons: [] };
}
ACT['exp-split'] = () => { UI.expIn = UI.expIn || 100; renderExpSplit(); };
function renderExpSplit() {
  const c = activeChar(); const total = Math.max(0, num(UI.expIn)); const r = expShare(c, total); const base = r.base ?? total;
  openModal(`<h2>EXP DO COMBATE · ${esc(c.lineage.toUpperCase())}</h2>
    <label class="f"><span>EXP DO COMBATE</span><input type="number" id="exp-in" min="0" value="${total}" data-act-change="exp-in"></label>
    <table class="t"><thead><tr><th>Quem</th><th>Regra</th><th class="num">EXP</th></tr></thead><tbody>
      <tr><td><b>${esc(c.name)}</b></td><td class="tiny dim">${r.base !== undefined ? 'metade' : 'todo o EXP'}</td><td class="num ye">${fmt(r.char)}</td></tr>
      ${r.demons.map(x => `<tr><td>${esc(x.d.name)} <span class="tiny dim">Nv ${x.d.level}</span></td><td class="tiny dim">${Math.round(x.p * 100)}% · ${esc(x.why)}</td><td class="num ye">${fmt(Math.round(base * x.p))}</td></tr>`).join('')}</tbody></table>
    ${r.note ? `<p class="tiny dim">${esc(r.note)}</p>` : ''}
    <div class="row" style="margin-top:8px"><button class="btn grn" data-act="exp-split-ok">APLICAR</button><button class="btn ghost" data-act="modal-close">CANCELAR</button></div>`);
}
ACT['exp-in'] = el => { UI.expIn = num(el.value); renderExpSplit(); };
ACT['exp-split-ok'] = () => {
  const c = activeChar(); const total = Math.max(0, num(document.getElementById('exp-in').value)); const r = expShare(c, total); const base = r.base ?? total;
  c.exp = num(c.exp) + r.char; const parts = r.demons.map(x => { const v = Math.round(base * x.p); x.d.exp = num(x.d.exp) + v; return `${x.d.name} +${fmt(v)}`; });
  closeModal(); logLine(`${L_c('EXP do combate')} (${fmt(total)}): ${L_nm(c.name)} +${fmt(r.char)}${parts.length ? ' · ' + esc(parts.join(' · ')) : ''}.`);
  const up = r.demons.filter(x => demonCanLevel(x.d)).map(x => x.d.name); if (up.length) toast(`Pode subir de nível: ${up.join(', ')}.`, 'ok');
  saveState(); refresh(); if (c.exp >= expToNext(c.level) && c.level < LEVEL_CAP) toast(`${c.name} já tem EXP para o nível ${c.level + 1}.`, 'ok');
};
// Devil Summoner: ceifar um demônio derrotado (50% do custo de MAGn dele)
ACT['reap'] = () => {
  const c = activeChar();
  openModal(`<h2>CEIFAR MAGNETITA</h2><p class="small dim">Um demônio seu ceifa um demônio derrotado: 50% do custo de MAGn dele, para você ou para o demônio. Os restos não rendem mais nada para você.</p>
    <label class="f"><span>DEMÔNIO DERROTADO</span><select id="reap-d" class="full">${demonOptions(null)}</select></label>
    <label class="f"><span>QUEM FICA COM A MAGn</span><select id="reap-to"><option value="">${esc(c.name)}</option>${c.demons.filter(d => d.summoned).map(d => opt(d.id, '', d.name)).join('')}</select></label>
    <div class="row" style="margin-top:8px"><button class="btn grn" data-act="reap-ok">CEIFAR</button><button class="btn ghost" data-act="modal-close">CANCELAR</button></div>`);
};
ACT['reap-ok'] = () => {
  const c = activeChar(); const v = pickedDemon('reap-d'); if (!v) return; const gain = Math.round(num(v.magnCost) * 0.5); const to = document.getElementById('reap-to').value;
  if (to) { const d = findDemon(to); d.magnHeld = num(d.magnHeld) + gain; logLine(`${L_nm(d.name)} ceifou ${L_nm(v.name)}: +${fmt(gain)} MAGn para si.`); }
  else { c.magn.cur += gain; logLine(`${L_nm(c.name)} ceifou ${L_nm(v.name)}: ${L_ok('+' + fmt(gain) + ' MAGn')}.`); }
  closeModal(); saveState(); refresh();
};
// ═══ ABA DEMÔNIOS DA FICHA (linhagens que invocam) ═══
// invocados com barras e botões de manutenção; estoque com INVOCAR; EXP, ceifa e sussurro
const DM_RULES = {
  [LIN_STAR]: 'Invocar: ⌈nível/2⌉ + 1 de SP, dura 4 horas (depois paga de novo). Até 4 m de distância. EXP: 50% no espectro, 100% invocado, 150% invocado e ainda aprendendo habilidades. Sem limite de nível no contrato.',
  [LIN_DEVIL]: 'Só contrata demônio de nível até o seu (o mestre pode liberar). MAGn a cada 1 hora invocado; a MAGn alocada paga primeiro. Invocar: ação bônus, até 2 m (ação bônus + padrão: dois na mesma rodada). Desinvocar só a até 12 m. EXP: metade para você, a outra metade para cada invocado: 150% se o nível dele for menor que o seu, igual se for igual, 50% se for maior.',
  [LIN_DEMI]: 'Só contrata demônio de nível até o seu (o mestre pode liberar). Custos de MAGn e Macca a cada 3 horas. EXP do invocado: 175% (nível menor), 125% (igual), 75% (maior).'
};
function sheetDemons(c) {
  const L = lineageOf(c); const dl = demonLimits(c); const summ = c.demons.filter(d => d.summoned), rest = c.demons.filter(d => !d.summoned);
  const whisper = [LIN_STAR, LIN_DEMI].includes(L.n) ? c.demons.filter(d => num(d.level) >= num(d.lvMax) && !d.whispered) : [];
  const over = d => [LIN_DEVIL, LIN_DEMI].includes(L.n) && demonOverLevel(c, d);
  const card = d => { const u = upkeepOf(c, d); const sc = `demon:${d.id}`;
    return `<div class="win rivet dmcard ${d.summoned ? 'on' : ''}" data-scope="${esc(sc)}"><div class="row sb">
      <span class="row">${demonImg(d) ? `<img class="thumb" src="${demonImg(d)}" alt="">` : ''}<b class="px dnm">${esc(d.name)}</b><span class="tiny dim">${esc(d.sub)} · Nv ${d.level}${num(d.lvMax) > d.level ? ` (última skill no ${d.lvMax})` : ''}</span>
        ${demonCanLevel(d) ? `<span class="tag ye" title="EXP ${fmt(num(d.exp))}/${fmt(expToNext(num(d.level)))}">PODE SUBIR</span>` : ''}
        ${over(d) ? (d.gmOk ? '<span class="tag cy" title="Acima do seu nível, liberado pelo mestre">MESTRE DEIXOU</span>' : '<span class="tag rd" title="Acima do seu nível no contrato">ACIMA DO NÍVEL</span>') : ''}</span>
      <span class="row"><button class="btn ${d.summoned ? 'red' : 'grn'}" data-act="dm-summon" data-arg="${esc(d.id)}">${d.summoned ? 'RETORNAR' : `INVOCAR${u ? ' · ' + upkeepTxt(u) : ''}`}</button>${demonCanLevel(d) ? demonLvBtn(d) : ''}<button class="btn ghost" data-act="open-demon" data-arg="${esc(d.id)}">FICHA</button></span></div>
      ${d.summoned ? `<div class="grid g2 dmvit"><div><span class="tiny dim">HP</span> <input type="number" class="w60" data-bind="hp.cur" value="${d.hp.cur}" aria-label="HP de ${esc(d.name)}"> / ${fmt(d.hp.max)}${hpBar(d.hp.cur, d.hp.max)}</div>
        <div><span class="tiny dim">MP</span> <input type="number" class="w60" data-bind="mp.cur" value="${d.mp.cur}" aria-label="MP de ${esc(d.name)}"> / ${fmt(d.mp.max)}<div class="bar mp"><b style="width:${barPct(d.mp.cur, d.mp.max)}%"></b></div></div></div>
        <div class="row" style="margin-top:6px"><span class="tiny dim">EXP ${fmt(num(d.exp))}/${fmt(expToNext(num(d.level)))} · MAGn ${fmt(num(d.magnHeld))} · ћ ${fmt(num(d.macca))}</span><span class="grow"></span>
          ${L.n === LIN_DEVIL ? `<span class="tiny dim" title="MAGn alocada: paga a manutenção primeiro">alocada ${fmt(num(d.alloc))}</span><input type="number" class="w60" id="alloc-${esc(d.id)}" min="0" placeholder="MAGn" aria-label="Alocar MAGn em ${esc(d.name)}"><button class="btn ghost" data-act="dm-alloc" data-arg="${esc(d.id)}">ALOCAR</button>` : ''}
          ${u ? `<button class="btn" data-act="dm-upkeep" data-arg="${esc(d.id)}" title="Manutenção a cada ${u.every}">PAGAR ${u.every.toUpperCase()} · ${upkeepTxt(u)}</button>` : ''}</div>` : ''}
      ${restBtnsHTML('demon', d.id, '')}
      ${over(d) && isMaster() ? `<label class="row tiny" style="margin-top:4px"><input type="checkbox" ${d.gmOk ? 'checked' : ''} data-act-change="dm-gmok" data-arg="${esc(d.id)}"> Mestre deixou (história especial ou o demônio subiu antes)</label>` : ''}</div>`; };
  return `<div class="win rivet"><div class="row sb"><h2 style="margin:0">DEMÔNIOS · ${esc(L.n.toUpperCase())}</h2>
      <span class="row"><span>Invocados <b class="${summ.length > dl.summoned ? 'rd' : 'ye'}">${summ.length}/${dl.summoned}</b> · ${L.n === LIN_STAR ? 'Espectro' : 'Corpo'} <b class="${c.demons.length > dl.stock ? 'rd' : 'ye'}">${c.demons.length}/${dl.stock}</b></span>
      <button class="btn ghost" data-act="exp-split">EXP DO COMBATE</button>${L.n === LIN_DEVIL ? '<button class="btn ghost" data-act="reap">CEIFAR</button>' : ''}<button class="btn grn" data-act="dm-from-comp">+ CONTRATO</button></span></div>
      ${whisper.length ? `<div class="row" style="margin-top:6px">${whisper.map(d => `<button class="btn ylw" data-act="whisper" data-arg="${esc(d.id)}">${L.n === LIN_STAR ? 'DEMON WHISPER' : 'SUSSURRO'}: ${esc(d.name)}</button>`).join('')}</div>` : ''}
      <p class="tiny dim" style="margin:6px 0 0">${esc(DM_RULES[L.n] || '')}</p></div>
    ${summ.length ? `<h3>INVOCADOS</h3><div class="grid g2">${summ.map(card).join('')}</div>` : '<p class="mut small">Nenhum demônio invocado.</p>'}
    ${rest.length ? `<h3>${L.n === LIN_STAR ? 'NO ESPECTRO' : 'NO CORPO / COMP'}</h3><div class="grid g2">${rest.map(card).join('')}</div>` : ''}
    <div class="win rivet"><h2>HISTÓRICO DE FUSÕES</h2>${fuseLogHTML(c)}</div>`;
}
// demônio acima do nível do personagem no momento do contrato (fichas antigas: nível atual menos as subidas registradas)
function demonOverLevel(c, d) {
  const [dl, cl] = d.contractAt != null ? [num(d.lvAtContract ?? d.lvInit), num(d.contractAt)] : [num(d.level) - (d.history || []).length, c.level];
  return dl > cl;
}
ACT['dm-gmok'] = el => { if (!isMaster()) { toast('Só o mestre libera.', 'bad'); return; } const d = findDemon(el.dataset.arg); d.gmOk = el.checked; logLine(`${L_c('Mestre')} ${d.gmOk ? 'liberou' : 'retirou a liberação de'} ${L_nm(d.name)} acima do nível.`); saveState(); refresh(); };

// ═══ DEMON GAZER ═══
function keyFromDemon(d) {
  const k = d.key;
  return { id: uid(), name: k?.name || d.name, lv: num(d.level, 1), traits: k?.traits?.length ? k.traits.slice() : d.traits.map(t => t.n + (t.d ? ': ' + t.d : '')),
    skills: (k?.skills?.length ? k.skills : d.skills.map(s => ({ name: s.name, magn: 0 }))).map(s => ({ name: s.name, magn: num(s.magn), learned: false })), dupes: 0, from: d.seedName || d.name };
}
function addKey(c, key) {
  const same = c.keys.find(k => fold(k.name) === fold(key.name));
  if (same) { same.dupes = num(same.dupes) + 1; logLine(`${L_nm(c.name)} conseguiu outra chave ${L_c(same.name)}: ${same.dupes} repetida(s), ${Math.min(100, 25 * same.dupes)}% de desconto nas habilidades.`); return same; }
  c.keys.push(key); if (!c.lin.keyOn) c.lin.keyOn = key.id;
  logLine(`${L_nm(c.name)} ${L_ok('obteve a Demon Key')} ${L_c(key.name)} (Lv ${key.lv}).${c.keys.length > keySlots(c) ? ' ' + L_no(`Slots cheios (${c.keys.length}/${keySlots(c)}): descarte uma depois.`) : ''}`);
  return key;
}
const keySkillCost = (k, s) => Math.round(num(s.magn) * Math.max(0, 1 - 0.25 * num(k.dupes)));
ACT['key-equip'] = el => { const c = activeChar(); c.lin.keyOn = el.value; const k = c.keys.find(x => x.id === el.value); logLine(`${L_nm(c.name)} equipou a Demon Key ${L_c(k ? k.name : '—')}.`); saveState(); refresh(); };
ACT['key-add'] = () => {
  openModal(`<h2>NOVA DEMON KEY</h2><label class="f"><span>DO DEMÔNIO</span><select id="key-d" class="full">${demonOptions(activeChar())}</select></label>
    <p class="tiny dim">Usa a Demon Key cadastrada no demônio; sem ela, os traços e skills da ficha (custo em MAGn a preencher). Mesma chave de novo = chave repetida (−25% no custo das skills).</p>
    <div class="row" style="margin-top:8px"><button class="btn grn" data-act="key-add-ok">ADICIONAR</button><button class="btn ghost" data-act="key-blank">CHAVE EM BRANCO</button><button class="btn ghost" data-act="modal-close">CANCELAR</button></div>`);
};
ACT['key-add-ok'] = () => { const c = activeChar(); const d = pickedDemon('key-d'); if (!d) return; addKey(c, keyFromDemon(d)); closeModal(); saveState(); refresh(); };
ACT['key-blank'] = () => { const c = activeChar(); addKey(c, { id: uid(), name: 'Nova chave', lv: 1, traits: [], skills: [], dupes: 0 }); closeModal(); saveState(); refresh(); };
ACT['key-del'] = el => { const c = activeChar(); const k = c.keys.find(x => x.id === el.dataset.arg); askConfirm(`Descartar a Demon Key ${k.name}?`, 'DESCARTAR', () => { c.keys = c.keys.filter(x => x !== k); if (c.lin.keyOn === k.id) c.lin.keyOn = ''; saveState(); refresh(); }); };
ACT['key-dupe'] = el => { const c = activeChar(); const k = c.keys.find(x => x.id === el.dataset.arg); k.dupes = clamp(num(k.dupes) + num(el.dataset.d || 1), 0, 4); saveState(); refresh(); };
ACT['key-edit'] = el => {
  const c = activeChar(); const [id, f] = el.dataset.arg.split('|'); const k = c.keys.find(x => x.id === id); if (!k) return;
  if (f === 'name') k.name = el.value.trim() || k.name; else if (f === 'lv') k.lv = Math.max(1, num(el.value, 1));
  else if (f === 'traits') k.traits = el.value.split('\n').map(s => s.trim()).filter(Boolean);
  else if (f === 'skills') { const old = k.skills; k.skills = el.value.split('\n').map(s => s.trim()).filter(Boolean).map(l => { const m = l.match(/^(.+?)\s*\((\d+)\s*MAGn\)/i); const name = (m ? m[1] : l).trim(); return { name, magn: m ? +m[2] : 0, learned: !!old.find(o => o.name === name)?.learned }; }); }
  saveState(); refresh();
};
ACT['key-learn'] = el => {
  const c = activeChar(); const [id, j] = el.dataset.arg.split('|'); const k = c.keys.find(x => x.id === id); const s = k.skills[+j]; const cost = keySkillCost(k, s);
  if (num(c.magn.cur) < cost) { toast(`MAGn insuficiente (${fmt(cost)}).`, 'bad'); return; }
  const r = giveSkill(c, s.name, 'Demon Key ' + k.name); if (r.dup || r.blocked) { toast(giveSkillMsg(r, s.name), 'bad'); return; }
  c.magn.cur -= cost; s.learned = true; logLine(`${L_nm(c.name)} aprendeu ${L_c(s.name)} da chave ${esc(k.name)}: −${fmt(cost)} MAGn. ${esc(giveSkillMsg(r, s.name))}`); saveState(); refresh();
};
ACT['gaze'] = () => {
  const c = activeChar(); if (num(c.lin.gazeCd)) { toast('Gaze em recarga.', 'bad'); return; }
  openModal(`<h2>GAZE</h2><p class="small dim">Ação bônus. Sua visão diz quanto o demônio vale em MAGn. Pagando exatamente isso, um slot de chave fica aberto por 3 rodadas: dê o golpe final ou negocie para absorvê-lo. Não pagar: 1 hora de recarga.</p>
    <label class="f"><span>DEMÔNIO ALVO</span><select id="gaze-d" class="full" data-act-change="gaze-preview">${demonOptions(null)}</select></label><p id="gaze-v" class="ye"></p>
    <label class="row tiny"><input type="checkbox" id="gaze-rev"> Foi revivido nas últimas 24 horas (o Gaze se desfaz, sem recarga)</label>
    <div class="row" style="margin-top:8px"><button class="btn grn" data-act="gaze-pay">PAGAR E ABRIR</button><button class="btn ghost" data-act="gaze-no">NÃO PAGAR</button><button class="btn ghost" data-act="modal-close">CANCELAR</button></div>`);
  ACT['gaze-preview']();
};
ACT['gaze-preview'] = () => { const d = pickedDemon('gaze-d'); const p = document.getElementById('gaze-v'); if (p) p.textContent = d ? `${d.name} vale ${fmt(num(d.magnCost))} MAGn.` : ''; };
ACT['gaze-pay'] = () => {
  const c = activeChar(); const d = pickedDemon('gaze-d'); if (!d) return;
  if (document.getElementById('gaze-rev').checked) { closeModal(); logLine(`${L_nm(c.name)} usou o Gaze em ${L_nm(d.name)}: revivido há pouco, o Gaze se desfez (sem recarga).`); return; }
  const v = num(d.magnCost); if (num(c.magn.cur) < v) { toast(`MAGn insuficiente (${fmt(v)}).`, 'bad'); return; }
  c.magn.cur -= v; c.lin.gaze = { id: d.id, name: d.name, rounds: 3 }; closeModal();
  logLine(`${L_nm(c.name)} ${L_ok('Gaze')} em ${L_nm(d.name)}: −${fmt(v)} MAGn, slot de chave aberto por 3 rodadas.`); saveState(); refresh();
};
ACT['gaze-no'] = () => { const c = activeChar(); c.lin.gazeCd = -1; closeModal(); logLine(`${L_nm(c.name)} não pagou o Gaze: 1 hora de recarga.`); saveState(); refresh(); };
ACT['gaze-ready'] = () => { const c = activeChar(); c.lin.gazeCd = 0; saveState(); refresh(); };
ACT['gaze-absorb'] = () => {
  const c = activeChar(); const g = c.lin.gaze; if (!g) return; const d = findDemon(g.id);
  addKey(c, d ? keyFromDemon(d) : { id: uid(), name: g.name, lv: 1, traits: [], skills: [], dupes: 0 }); c.lin.gaze = null; saveState(); refresh();
};
ACT['gaze-cancel'] = () => { const c = activeChar(); c.lin.gaze = null; c.lin.gazeCd = 4; logLine(`${L_nm(c.name)}: o Gaze fechou sem absorver (4 rodadas de recarga).`); saveState(); refresh(); };
// elementos do Gazer Bolt: os que a ficha resiste + os da chave equipada (ficha e combate: cmblin.js)
function boltEls(c) {
  const els = DMG_AFFS.filter(a => num(c.aff[a]?.v) > 0 || /Res|Nul|Abs|Ref/i.test(c.aff[a]?.rel || ''));
  const key = c.keys.find(k => k.id === c.lin.keyOn); const keyEls = key ? DMG_AFFS.filter(a => key.traits.some(t => new RegExp(`(Res|Nul|Abs|Ref)\\w*\\s+${a}`, 'i').test(t))) : [];
  return [...new Set([...els, ...keyEls])];
}
ACT['bolt'] = () => {
  const c = activeChar(); if (num(c.lin.boltCd)) { toast(`Gazer Bolt em recarga (${c.lin.boltCd}).`, 'bad'); return; }
  const all = boltEls(c); if (!all.length) { toast('O Gazer Bolt usa um elemento que você resiste: nenhuma resistência na ficha.', 'bad'); return; }
  const n = 4 + Math.floor(c.level / 4), base = 30 + 5 * c.level;
  openModal(`<h2>GAZER BOLT</h2><p class="small dim">Reta de 5 m. Acerto: d50 + ${num(derived(c).mod.TEC) >= num(derived(c).mod.INT) ? 'TEC' : 'INT'} (o maior). Dano ${n}d6. Custo ${base} MAGn + o dano causado. Ao acertar um demônio, descubra as skills ou as afinidades dele.</p>
    <div class="grid g2"><label class="f"><span>ELEMENTO (que você resiste)</span><select id="bolt-el">${all.map(a => opt(a, '')).join('')}</select></label>
    <label class="f"><span>ALVOS ATINGIDOS</span><input type="number" id="bolt-n" min="0" value="1"></label></div>
    <div class="row" style="margin-top:8px"><button class="btn ylw" data-act="bolt-go">DISPARAR</button><button class="btn ghost" data-act="modal-close">CANCELAR</button></div>`);
};
ACT['bolt-go'] = () => {
  const c = activeChar(); const d = derived(c); const el = document.getElementById('bolt-el').value; const tg = Math.max(0, num(document.getElementById('bolt-n').value));
  const base = 30 + 5 * c.level; if (num(c.magn.cur) < base) { toast(`MAGn insuficiente (${base} + dano).`, 'bad'); return; }
  closeModal(); const attr = d.mod.TEC >= d.mod.INT ? 'TEC' : 'INT';
  rollTest(c, { label: `Gazer Bolt · acerto (${attr})`, mod: d.mod[attr] + num(d.hit) });
  const dmg = rollDamage(c, `${4 + Math.floor(c.level / 4)}d6`, `Gazer Bolt (${el})`).total;
  const cost = base + dmg * tg; const paid = Math.min(num(c.magn.cur), cost); c.magn.cur -= paid; c.lin.boltCd = 3;
  logLine(`${L_nm(c.name)} pagou ${fmt(paid)} MAGn pelo Gazer Bolt (${base} + ${dmg} × ${tg} alvo(s))${paid < cost ? ' ' + L_no(`faltaram ${fmt(cost - paid)}`) : ''}. 3 rodadas de recarga.`); saveState(); refresh();
};
function gazerPanelHTML(c) {
  const keys = c.keys.map(k => `<div class="lkey ${c.lin.keyOn === k.id ? 'on' : ''}"><div class="row sb"><span><input type="text" class="w160 px" value="${esc(k.name)}" data-act-change="key-edit" data-arg="${k.id}|name" aria-label="Nome da chave"> Lv <input type="number" class="w40" min="1" value="${k.lv}" data-act-change="key-edit" data-arg="${k.id}|lv" aria-label="Nível da chave"></span>
      <span class="row"><span class="tiny dim" title="Cada chave repetida: −25% no custo das skills">repetidas ${num(k.dupes)}</span><button class="btn ghost ico" data-act="key-dupe" data-arg="${k.id}" data-d="-1" aria-label="Menos uma repetida">−</button><button class="btn ghost ico" data-act="key-dupe" data-arg="${k.id}" data-d="1" aria-label="Mais uma repetida">+</button>
      ${c.lin.keyOn === k.id ? '<span class="tag gr">EQUIPADA</span>' : `<button class="btn ghost" data-act="key-equip" value="${k.id}">EQUIPAR</button>`}<button class="btn ghost ico" data-act="key-del" data-arg="${k.id}" aria-label="Descartar">×</button></span></div>
    <div class="grid g2"><label class="f"><span>TRAÇOS (um por linha)</span><textarea rows="3" data-act-change="key-edit" data-arg="${k.id}|traits">${esc(k.traits.join('\n'))}</textarea></label>
      <div><span class="tiny dim">SKILLS · custo em MAGn${num(k.dupes) ? ` (−${Math.min(100, 25 * num(k.dupes))}%)` : ''}</span>${k.skills.map((s, j) => `<div class="row"><span class="grow1">${esc(s.name)}</span><span class="tiny ye">${fmt(keySkillCost(k, s))}</span>${s.learned ? '<span class="tag gr">APRENDIDA</span>' : `<button class="btn ghost" data-act="key-learn" data-arg="${k.id}|${j}">APRENDER</button>`}</div>`).join('') || '<p class="mut tiny">Sem skills.</p>'}
      <details><summary class="tiny dim">editar skills</summary><textarea rows="3" data-act-change="key-edit" data-arg="${k.id}|skills" placeholder="Medi (500 MAGn)">${esc(k.skills.map(s => `${s.name} (${s.magn} MAGn)`).join('\n'))}</textarea></details></div></div></div>`).join('');
  return `<h3>DEMON KEYS <span class="tiny ${c.keys.length > keySlots(c) ? 'rd' : 'dim'}">${c.keys.length}/${keySlots(c)} slots</span></h3>${keys || '<p class="mut small">Nenhuma chave. A de nascença entra aqui.</p>'}
    <div class="row"><button class="btn grn" data-act="key-add">+ DEMON KEY</button>${c.lin.gazeCd === -1 ? '<button class="btn ghost" data-act="gaze-ready">GAZE: 1 HORA PASSOU</button>' : ''}${c.lin.gaze ? '<button class="btn ghost" data-act="gaze-cancel">FECHAR GAZE</button>' : ''}</div>
    ${c.keysText ? `<details><summary class="tiny dim">anotações antigas das chaves</summary><textarea data-bind="keysText" data-norender rows="4">${esc(c.keysText)}</textarea></details>` : ''}`;
}

// ═══ ELYSIUM TRAVELER ═══
function elSpend(c, n, what, { cd = true } = {}) {
  if (cd && num(c.lin.elCd)) { toast(`Él em recarga: ${c.lin.elCd} rodada(s).`, 'bad'); return false; }
  if (num(c.res.EL) < n) { toast('Él insuficiente.', 'bad'); return false; }
  c.res.EL -= n; if (cd) c.lin.elCd = 2; logLine(`${L_nm(c.name)} gastou ${n} ${L_c('Él')}: ${what}.`); return true;
}
ACT['el-use'] = el => {
  const c = activeChar(); const n = +el.dataset.arg; const hp = Math.round(c.hp.max * 0.15 * n), mp = Math.round(c.mp.max * 0.15 * n);
  if (!elSpend(c, n, `Revigorar, +${hp} HP e +${mp} MP`)) return;
  c.hp.cur = Math.min(c.hp.max, c.hp.cur + hp); c.mp.cur = Math.min(c.mp.max, c.mp.cur + mp); applyHpState(c); closeModal(); saveState(); refresh();
};
ACT['el-rest'] = () => { const c = activeChar(); const g = 3 + Math.floor(c.level / 3); c.res.EL = Math.min(elMaxOf(c), c.res.EL + g); c.lin.elCd = 0; logLine(`${L_nm(c.name)} descansou: +${g} Él.`); saveState(); refresh(); };
ACT['el-power'] = el => {
  const c = activeChar(); const k = el.dataset.arg;
  const P = { adv: [1, 'Fortalecer, vantagem no ataque'], dmg: [1, 'Fortalecer, +25% de dano'], both: [2, 'Fortalecer, vantagem e +25% de dano'], act: [2, 'Ação Extra, uma ação padrão a mais neste turno'], atma: [2, 'Él num Atma Avatar: +25% de HP máximo por 5 minutos (depois, 10 minutos de Lentidão)'], star: [1, 'Él num Star Summoner: empresta uma habilidade do depósito dele (uso único)'] }[k];
  if (P && elSpend(c, P[0], P[1])) { closeModal(); saveState(); refresh(); }
};
ACT['el-menu'] = () => {
  const c = activeChar(); const cd = num(c.lin.elCd); const others = S.chars.filter(x => x !== c && linIs(x, LIN_ELY));
  const b = (k, n, t, tip) => `<button class="btn ${n > c.res.EL || cd ? 'ghost' : ''}" data-act="el-power" data-arg="${k}" title="${esc(tip)}" ${n > c.res.EL || cd ? 'disabled' : ''}>${t} · ${n}</button>`;
  openModal(`<h2>PODERES DO ÉL <span class="tiny dim">${c.res.EL}/${elMaxOf(c)}${cd ? ` · recarga ${cd} rodada(s)` : ''}</span></h2>
    <p class="tiny dim">Cada poder gasta a ação bônus e deixa 2 rodadas (ou 5 minutos) sem usar o Él. Vale também em outras pessoas e demônios.</p>
    <div class="row"><button class="btn" data-act="el-use" data-arg="1" ${cd || c.res.EL < 1 ? 'disabled' : ''}>REVIGORAR · 1</button><button class="btn" data-act="el-use" data-arg="2" ${cd || c.res.EL < 2 ? 'disabled' : ''}>REVIGORAR · 2</button>
      ${b('adv', 1, 'VANTAGEM', 'Fortalecer: vantagem em um ataque')}${b('dmg', 1, '+25% DANO', 'Fortalecer: +25% de dano')}${b('both', 2, 'OS DOIS', 'Vantagem e +25% de dano')}${b('act', 2, 'AÇÃO EXTRA', 'Uma ação padrão a mais')}</div>
    <div class="row" style="margin-top:6px">${b('atma', 2, 'NUM ATMA', 'HP máx. +25% por 5 min; 1 vez ao dia por Atma')}${b('star', 1, 'NUM STAR', 'Empresta uma skill do depósito (máx. 2 guardadas)')}${cd ? '<button class="btn ghost" data-act="el-cd-clear">FIM DA RECARGA</button>' : ''}</div>
    <h3 style="margin-top:10px">RECUPERAR ÉL</h3>
    <div class="row"><label class="tiny">Nível <input type="number" id="el-lv" class="w40" min="1" value="${c.level}"></label><button class="btn ghost" data-act="el-absorb" data-arg="guard" title="Essência de um Guardião: metade do nível">GUARDIÃO (½ nível)</button><button class="btn ghost" data-act="el-absorb" data-arg="ely" title="Essência de um Elysium morto: o nível inteiro">ELYSIUM MORTO (nível)</button></div>
    ${others.length ? `<h3 style="margin-top:10px">DAR ÉL (até 5, Ação Padrão, ao toque)</h3><div class="row"><select id="el-to">${others.map(x => opt(x.id, '', x.name)).join('')}</select><input type="number" id="el-n" class="w40" min="1" max="5" value="1"><button class="btn ghost" data-act="el-give">DAR</button></div>` : ''}
    <h3 style="margin-top:10px">CONHECIMENTO DOS QUE SE FORAM · 2 Él</h3><div class="row"><select id="el-dead" class="grow1">${demonOptions(c)}</select><button class="btn ghost" data-act="el-learn" ${c.res.EL < 2 ? 'disabled' : ''}>TOCAR (d${'N'})</button></div>
    <p class="tiny dim">Morto há menos de 24 horas. Rola um dado com o número de habilidades dele. Tier acima do permitido: devolve os 2 Él. Slots cheios e não quer trocar: devolve 1. Habilidades exclusivas de demônios só no nível 15.</p>`);
};
ACT['el-cd-clear'] = () => { const c = activeChar(); c.lin.elCd = 0; saveState(); closeModal(); refresh(); };
ACT['el-absorb'] = el => {
  const c = activeChar(); const lv = Math.max(1, num(document.getElementById('el-lv').value)); const g = el.dataset.arg === 'guard' ? Math.floor(lv / 2) : lv;
  const before = c.res.EL; c.res.EL = Math.min(elMaxOf(c), c.res.EL + g); closeModal();
  logLine(`${L_nm(c.name)} absorveu a essência ${el.dataset.arg === 'guard' ? 'de um Guardião' : 'de um Elysium'} (Nv ${lv}): ${L_ok('+' + (c.res.EL - before) + ' Él')}.`); saveState(); refresh();
};
ACT['el-give'] = () => {
  const c = activeChar(); const to = S.chars.find(x => x.id === document.getElementById('el-to').value); const n = clamp(num(document.getElementById('el-n').value), 1, 5);
  if (!to || c.res.EL < n) { toast('Él insuficiente.', 'bad'); return; } c.res.EL -= n; to.res.EL = Math.min(elMaxOf(to), num(to.res.EL) + n); closeModal();
  logLine(`${L_nm(c.name)} passou ${n} Él para ${L_nm(to.name)}.`); saveState(); refresh();
};
ACT['el-learn'] = () => {
  const c = activeChar(); const d = pickedDemon('el-dead'); if (!d) return; if (!d.skills.length) { toast(`${d.name} não tem habilidades.`, 'bad'); return; }
  if (!elSpend(c, 2, `Conhecimento dos que se foram, tocando ${d.name}`, { cd: false })) return;
  const g = diceGroup(`Conhecimento dos que se foram · d${d.skills.length}`); const r = die(d.skills.length); const s = d.skills[r - 1]; g.note = s.name;
  if (c.skills.some(x => fold(x.baseName || x.name) === fold(s.name))) { c.res.EL += 2; logLine(`Saiu ${L_c(s.name)}, que ${L_nm(c.name)} já tem: 2 Él devolvidos.`); saveState(); closeModal(); refresh(); return; }
  if (!skillCanLearn(c, s)) { c.res.EL += 2; logLine(`Saiu ${L_c(s.name)} (T${s.tier}): passa do limite do arquétipo neste nível, ${L_ok('2 Él devolvidos')}.`); saveState(); closeModal(); refresh(); return; }
  const full = slotIsFull(c, { ...s, slot: slotOfSkill(s) });
  UI.elLearn = { id: d.id, i: r - 1 };
  openModal(`<h2>CONHECIMENTO · ${esc(d.name)}</h2><p>d${d.skills.length} = <b class="ye">${r}</b>: ${skillIcon(s, 'sm')} <b>${esc(s.name)}</b> <span class="tiny dim">${esc(s.category || '')} ${s.tier ? 'T' + s.tier : ''}</span></p>
    ${full ? '<p class="small or">Slots cheios: aprender manda a nova para o depósito (troque depois) ou recuse e receba 1 Él de volta.</p>' : ''}
    <div class="row"><button class="btn grn" data-act="el-learn-ok">APRENDER</button>${full ? '<button class="btn ghost" data-act="el-learn-no">RECUSAR (+1 Él)</button>' : ''}</div>`);
  saveState();
};
ACT['el-learn-ok'] = () => { const c = activeChar(); const z = UI.elLearn; const d = findDemon(z.id); const s = d.skills[z.i]; const r = giveSkill(c, s.name, 'Conhecimento de ' + d.name); closeModal(); logLine(`${L_nm(c.name)}: ${esc(giveSkillMsg(r, s.name))}`); saveState(); refresh(); };
ACT['el-learn-no'] = () => { const c = activeChar(); c.res.EL += 1; closeModal(); logLine(`${L_nm(c.name)} recusou a habilidade: 1 Él devolvido.`); saveState(); refresh(); };
// Bênção de Elysium nos níveis 5, 10 e 15: mutação de demônio (menos a 6) aplicada ao personagem
const elyBlessPending = c => linIs(c, LIN_ELY) ? ELY_BLESS_LEVELS.filter(l => c.level >= l && !c.lin.blessings.some(b => b.lv === l)) : [];
// bênção que ficou para trás (ficha antiga ou nível subido fora do app): mesma mutação da subida de nível, numa janela própria
ACT['ely-bless'] = () => {
  const c = activeChar(); const lv = elyBlessPending(c)[0]; if (!lv) return;
  UI.bl = { lv, muts: [mutRoll(c, { noSix: true })] }; renderBlessModal();
};
function renderBlessModal() {
  const c = activeChar(), z = UI.bl; const ok = z.muts.every(m => mutReady(m, c));
  openModal(`<h2>BÊNÇÃO DE ELYSIUM · NÍVEL ${z.lv}</h2>${z.muts.map((m, i) => mutHTML(c, m, 'bl', i)).join('')}
    <hr class="sep"><div class="row"><button class="btn big grn" data-act="bless-ok" ${ok ? '' : 'disabled'}>APLICAR</button>${ok ? '' : '<span class="tiny dim">Faça as escolhas acima.</span>'}</div>`);
}
ACT['bless-ok'] = () => {
  const c = activeChar(), z = UI.bl; if (!z.muts.every(m => mutReady(m, c))) return;
  const txt = z.muts.map(m => { const t = mutApply(c, m, { isChar: true }); c.lin.blessings.push({ lv: z.lv, r: m.r, at: c.level, t: Date.now(), hp: m.hp, mp: m.mp, attrs: m.r === 2 ? m.attrs.slice() : undefined, aff: m.aff, skill: m.skillName }); return `${m.r}: ${t}`; });
  closeModal(); logLine(`${L_nm(c.name)} recebeu a ${L_c('Bênção de Elysium')} do nível ${z.lv}: ${esc(txt.join('; '))}.`); saveState(); refresh();
};

// ═══ ATMA AVATAR ═══
function atmaExtra(c) {
  const v = Math.max(0, attrMod(c.attrs.VIT)), m = Math.max(0, attrMod(c.attrs.MAG));
  return { hp: 2 + v + (c.level - 1) * (1 + v), mp: 2 + m + (c.level - 1) * (1 + m) };
}
ACT['atma-toggle'] = () => { if (atmaToggle(activeChar())) { saveState(); refresh(); } };
// transforma ou volta (ficha e combate: cmblin.js); false = MAGn insuficiente
function atmaToggle(c) {
  if (!c.atmaForm) {
    const cost = 35 + 7 * c.level; if (c.magn.cur < cost) { toast(`MAGn insuficiente: transformar custa ${cost}.`, 'bad'); return false; }
    const x = atmaExtra(c); c.magn.cur -= cost; c.res.SAN = Math.max(0, c.res.SAN - 5); c.atmaForm = true;
    c.lin.atmaHp = x.hp; c.lin.atmaMp = x.mp; c.hp.max += x.hp; c.hp.cur += x.hp; c.mp.max += x.mp; c.mp.cur += x.mp; c.lin.atmaRounds = Math.max(1, num(c.lin.atmaRounds));
    logLine(`${L_nm(c.name)} ${L_ok('transformou')} em Atma: −${cost} MAGn, −5 Sanidade; +${x.hp} HP e +${x.mp} MP da forma.`);
  } else {
    c.atmaForm = false; c.hp.max -= num(c.lin.atmaHp); c.mp.max -= num(c.lin.atmaMp); c.hp.cur = Math.min(c.hp.cur, c.hp.max); c.mp.cur = Math.min(c.mp.cur, c.mp.max); c.lin.atmaHp = 0; c.lin.atmaMp = 0;
    logLine(`${L_nm(c.name)} voltou à forma humana (o contador de rodadas só zera entre combates).`);
  }
  atmaSanCheck(c); return true;
}
// custo de uma rodada transformado (ou 5 minutos fora de combate)
function atmaTick(c) {
  if (!c.atmaForm) return; c.lin.atmaRounds = num(c.lin.atmaRounds) + 1;
  if (num(c.lin.atmaImmune) > 0) { c.lin.atmaImmune -= 1; logLine(`${L_nm(c.name)} (Atma): rodada sem custo (derrotou um inimigo).`); return; }
  const cost = 5 + 3 * c.level; c.magn.cur -= cost; c.res.SAN = Math.max(0, c.res.SAN - 2);
  logLine(`${L_nm(c.name)} (Atma): −${cost} MAGn, −2 Sanidade (SAN ${c.res.SAN}).${c.magn.cur < 0 ? ' ' + L_no('MAGn negativa') : ''}`); atmaSanCheck(c);
}
function atmaSanCheck(c) {
  if (!lineageOf(c).atma) return;
  if (c.res.SAN <= 0) toast(`${c.name}: Sanidade 0, descontrole automático.`, 'bad');
  else if (c.res.SAN <= 15) toast(`${c.name}: Sanidade ${c.res.SAN}. Teste de INT 40 (FÚRIA) para não perder o controle.`, 'bad');
}
ACT['atma-round'] = () => { const c = activeChar(); atmaTick(c); saveState(); refresh(); };
ACT['atma-kill'] = () => { const c = activeChar(); c.lin.atmaImmune = 1; logLine(`${L_nm(c.name)} derrotou um inimigo: a próxima rodada transformado sai sem custo.`); saveState(); refresh(); };
ACT['atma-combat-end'] = () => { const c = activeChar(); c.lin.atmaRounds = c.atmaForm ? 1 : 0; c.lin.atmaImmune = 0; saveState(); refresh(); };
ACT['atma-fury'] = () => { const c = activeChar(); rollTest(c, { label: 'Fúria de Atma (INT)', mod: derived(c).mod.INT, diff: 40 }); };
ACT['atma-calm'] = () => {
  const c = activeChar(); const ally = S.chars.find(x => x.id === document.getElementById('calm-by')?.value); if (!ally) return;
  if (c.lin.calmUsed) { toast('Os aliados já tentaram acalmar (1 vez).', 'bad'); return; }
  c.lin.calmUsed = true; rollTest(ally, { label: `Acalmar ${c.name} (CAR)`, mod: derived(ally).mod.CAR, diff: 30 }); saveState(); refresh();
};
ACT['atma-magn-san'] = () => {
  const c = activeChar(); if (num(c.lin.sanDay) >= 5) { toast('Já foram 5 conversões hoje.', 'bad'); return; } if (c.magn.cur < 100) { toast('MAGn insuficiente (precisa de 100).', 'bad'); return; }
  c.magn.cur -= 100; c.res.SAN = Math.min(100, c.res.SAN + 8); c.lin.sanDay = num(c.lin.sanDay) + 1; logLine(`${L_nm(c.name)}: 100 MAGn → +8 Sanidade (${c.lin.sanDay}/5 hoje).`); saveState(); refresh();
};
// AP com MAGn: 100 MAGn = 1 AP, no máximo 1 por nível de Atma por dia (rules/rest.js: atmaApDayMax)
ACT['atma-magn-ap'] = () => {
  const c = activeChar(); const max = atmaApDayMax(c.level);
  if (num(c.lin.apDay) >= max) { toast(`Já foram ${max} AP comprados hoje (1 por nível de Atma).`, 'bad'); return; }
  if (c.magn.cur < 100) { toast('MAGn insuficiente (precisa de 100).', 'bad'); return; }
  c.magn.cur -= 100; c.lin.apDay = num(c.lin.apDay) + 1; atmaGainAP(c, 1, `100 MAGn, ${c.lin.apDay}/${max} hoje`); saveState(); refresh();
};
ACT['atma-new-day'] = () => { const c = activeChar(); c.lin.sanDay = 0; c.lin.apDay = 0; c.lin.calmUsed = false;
  logLine(`${L_nm(c.name)}: novo dia (conversões de Sanidade, compra de AP e tentativa de acalmar liberadas).`); saveState(); refresh(); };
// passagem de tempo fora de combate: ativo / parado / dormindo (rules/rest.js: atmaPassive)
const ATMA_TIME_N = { ativo: 'ativo', parado: 'parado (acordado)', sono: 'dormindo' };
ACT['atma-time'] = () => {
  const c = activeChar(); const h = num(document.getElementById('atma-h')?.value); const mode = document.getElementById('atma-mode')?.value || 'ativo';
  if (h <= 0) { toast('Informe as horas.', 'bad'); return; }
  const r = atmaPassive(c.lin.sanClock, h, mode); const s0 = num(c.res.SAN); c.lin.sanClock = r.clock; c.res.SAN = Math.max(0, s0 - r.loss);
  logLine(`${L_nm(c.name)} (Atma): ${fmt(h)} h ${ATMA_TIME_N[mode]} → ${fmt(r.clock)} h sem devorar${r.loss ? `, ${L_no('−' + r.loss + ' Sanidade')} (SAN ${c.res.SAN})`
    : mode === 'sono' && r.clock > ATMA_SAN_TRIGGER ? ' (dormindo: sem perda)' : ''}.`);
  if (r.loss) atmaSanCheck(c); saveState(); refresh();
};
// AP vai sozinho para a próxima habilidade do mantra ativo; mantra completo desperdiça; sem mantra, fica no estoque
function atmaGainAP(c, n, why) {
  const m = c.mantras.find(x => x.id === c.lin.mantraOn) || c.mantras.find(x => x.skills.some(s => s.paid < s.ap));
  if (!m) { c.res.AP = num(c.res.AP) + n; logLine(`${L_nm(c.name)} ${L_ok('+' + n + ' AP')} (${esc(why)}) no estoque: sem mantra.`); return; }
  let left = n; const learned = [];
  for (const s of m.skills) { if (!left) break; const need = s.ap - s.paid; if (need <= 0) continue; const t = Math.min(need, left); s.paid += t; left -= t; if (s.paid >= s.ap) learned.push(s.name); }
  const msgs = learned.map(nm => giveSkillMsg(giveSkill(c, nm, 'Mantra ' + m.name, { dormant: true }), nm));
  logLine(`${L_nm(c.name)} ${L_ok('+' + n + ' AP')} (${esc(why)}) no mantra ${L_c(m.name)}${msgs.length ? ': ' + esc(msgs.join(' ')) : ''}${left ? ` · ${L_no(left + ' AP desperdiçado(s), mantra completo')}` : ''}.`);
}
ACT['mantra-add'] = () => {
  const c = activeChar(); const list = dbMantras().filter(m => !charHasMantra(c, m));
  openModal(`<h2>NOVO MANTRA</h2><label class="f"><span>DA LISTA DE MANTRAS (GRIMÓRIO)</span><select id="mt-src" aria-label="Mantra da lista">
      <option value="">— digitar à mão —</option>
      ${list.map(m => `<option value="${esc(m.id)}">T${num(m.tier, 1)} · ${esc(m.name)}</option>`).join('')}</select></label>
    <p class="tiny dim">Escolha um mantra da lista ou preencha à mão abaixo.</p>
    <label class="f"><span>NOME</span><input type="text" id="mt-n" class="full"></label>
    <label class="f"><span>HABILIDADES NA ORDEM (uma por linha: Nome (AP))</span><textarea id="mt-s" rows="6" placeholder="Agi (1)&#10;Rakukaja (2)&#10;Agilao (3)"></textarea></label>
    <div class="row"><button class="btn grn" data-act="mantra-add-ok">ADICIONAR</button><button class="btn ghost" data-act="modal-close">CANCELAR</button></div>`);
};
ACT['mantra-add-ok'] = () => {
  const c = activeChar(); const src = mantraById(document.getElementById('mt-src')?.value || '');
  if (src) { closeModal(); ACT['mantra-take']({ dataset: { arg: src.id } }); return; }
  const name = document.getElementById('mt-n').value.trim() || 'Mantra';
  const skills = document.getElementById('mt-s').value.split('\n').map(l => l.trim()).filter(Boolean).map(l => { const m = l.match(/^(.+?)\s*\((\d+)\s*(AP)?\)/i); return { name: (m ? m[1] : l).trim(), ap: m ? +m[2] : 1, paid: 0 }; });
  const m = { id: uid(), name, skills }; c.mantras.push(m); if (!c.lin.mantraOn) c.lin.mantraOn = m.id; atmaFlushStock(c); closeModal(); logLine(`${L_nm(c.name)} obteve o mantra ${L_c(name)} (${skills.length} habilidades).`); saveState(); refresh();
};
ACT['mantra-on'] = el => { const c = activeChar(); c.lin.mantraOn = el.dataset.arg; saveState(); refresh(); };
ACT['mantra-del'] = el => { const c = activeChar(); const m = c.mantras.find(x => x.id === el.dataset.arg); askConfirm(`Remover o mantra ${m.name}? As habilidades já aprendidas ficam.`, 'REMOVER', () => { c.mantras = c.mantras.filter(x => x !== m); if (c.lin.mantraOn === m.id) c.lin.mantraOn = ''; saveState(); refresh(); }); };
ACT['atma-devour'] = () => {
  const c = activeChar();
  openModal(`<h2>DEVORAR</h2><div class="grid g2">
    <label class="f"><span>ALVO (Alvos Preferidos)</span><select id="dv-t" data-act-change="dv-prev">${ATMA_PREY.map(([n, s]) => opt(n, 'Demônio', `${n} · ${s} SAN`)).join('')}</select></label>
    <label class="f"><span>NÍVEL DO ALVO</span><input type="number" id="dv-lv" min="1" value="${c.level}" data-act-change="dv-prev"></label>
    <label class="f"><span>DEMÔNIO (custo de MAGn)</span><select id="dv-d" data-act-change="dv-prev"><option value="">—</option>${demonOptions(null)}</select></label>
    <label class="f"><span>MAGn QUE ELE CARREGAVA / DO HUMANO</span><input type="number" id="dv-m" min="0" value="0" data-act-change="dv-prev"></label></div>
    <label class="row tiny"><input type="checkbox" id="dv-hab" data-act-change="dv-prev"> Tem a habilidade Devorar (+1 AP)</label>
    <div id="dv-out" class="small" style="margin:8px 0"></div>
    <div class="row"><button class="btn red" data-act="dv-ok">DEVORAR</button><button class="btn ghost" data-act="modal-close">CANCELAR</button></div>`);
  ACT['dv-prev']();
};
function devourCalc(c) {
  const t = document.getElementById('dv-t').value; const lv = Math.max(1, num(document.getElementById('dv-lv').value)); const dm = pickedDemon('dv-d'); const carry = Math.max(0, num(document.getElementById('dv-m').value));
  const san = (ATMA_PREY.find(x => x[0] === t) || [, 8])[1]; const demon = t === 'Demônio';
  const magn = demon ? num(dm?.magnCost) + carry : Math.round(carry / 3);
  let ap = demon ? 1 : Math.max(1, Math.ceil(lv / 2)); if (document.getElementById('dv-hab').checked) ap += 1;
  const lowLv = lv <= c.level - 5; if (lowLv) ap = 0;
  return { t, lv, san, magn, ap, lowLv, dm };
}
ACT['dv-prev'] = () => {
  const c = activeChar(); const o = document.getElementById('dv-out'); if (!o) return; const r = devourCalc(c);
  if (r.dm && r.t === 'Demônio') { const lvIn = document.getElementById('dv-lv'); if (lvIn && document.activeElement !== lvIn) lvIn.value = r.dm.level; }
  o.innerHTML = `Sanidade <b class="gr">+${r.san}</b> · MAGn <b class="ye">+${fmt(r.magn)}</b> · AP <b class="pk">+${r.ap}</b>${r.lowLv ? ' <span class="or">(5+ níveis abaixo: sem AP)</span>' : ''}${r.t === 'Atma Avatar' ? '<br><span class="tiny or">Devorar um Atma: você recebe os mantras e o AP estocado dele (adicione os mantras abaixo) e fica debilitado 12 h por mantra + 6 h por tier.</span>' : ''}`;
};
ACT['dv-ok'] = () => {
  const c = activeChar(); const r = devourCalc(c); closeModal();
  const s0 = c.res.SAN; c.res.SAN = Math.min(100, c.res.SAN + r.san); c.magn.cur += r.magn; c.lin.sanClock = 0;
  logLine(`${L_nm(c.name)} ${L_no('devorou')} ${esc(r.dm && r.t === 'Demônio' ? r.dm.name : r.t)}: +${c.res.SAN - s0} Sanidade, +${fmt(r.magn)} MAGn${c.magn.cur > c.magn.max ? ' (acima do máximo: atrai demônios)' : ''}.`);
  if (r.ap) atmaGainAP(c, r.ap, 'devorar'); saveState(); refresh();
};
// acorda habilidades adormecidas quando o nível passa a permitir
function wakeDormant(c) { const w = c.skills.filter(s => s.dormant && skillCanLearn(c, s)); w.forEach(s => { s.dormant = false; }); if (w.length) logLine(`${L_nm(c.name)}: ${L_ok('despertaram')} ${esc(w.map(s => s.name).join(', '))}.`); }
const atmaApBtn = c => { const max = atmaApDayMax(c.level), n = num(c.lin.apDay);
  return `<button class="btn ghost" data-act="atma-magn-ap" ${n >= max ? 'disabled' : ''}>100 MAGn → +1 AP (${n}/${max} hoje)</button>`; };
// relógio da Sanidade passiva: horas sem devorar (24 = começa a perder)
const atmaTimeHTML = c => `<div class="row"><span class="small">Sem devorar: <b class="${num(c.lin.sanClock) >= ATMA_SAN_TRIGGER ? 'rd' : 'ye'}">${fmt(num(c.lin.sanClock))} h</b>
  / ${ATMA_SAN_TRIGGER}</span><input type="number" id="atma-h" class="w40" min="0" step="0.5" value="1" aria-label="Horas">
  <select id="atma-mode" aria-label="Como passou o tempo">${Object.entries(ATMA_TIME_N).map(([k, n]) => opt(k, 'ativo', n)).join('')}</select>
  <button class="btn ghost" data-act="atma-time" title="Ativo: −5/h depois de 24 h. Parado: relógio à metade e −2/h. Dormindo: as horas contam, mas sem perda">PASSAR TEMPO</button></div>`;
function atmaPanelHTML(c) {
  const tr = 35 + 7 * c.level, pr = 5 + 3 * c.level, x = atmaExtra(c); const others = S.chars.filter(o => o !== c);
  const mantras = c.mantras.map(m => { const done = m.skills.every(s => s.paid >= s.ap); return `<div class="lkey ${c.lin.mantraOn === m.id ? 'on' : ''}"><div class="row sb"><b class="px">${esc(m.name)}</b><span class="row">${done ? '<span class="tag gr">MASTERIZADO</span>' : c.lin.mantraOn === m.id ? '<span class="tag ye">RECEBE O AP</span>' : `<button class="btn ghost" data-act="mantra-on" data-arg="${m.id}">ATIVAR</button>`}<button class="btn ghost ico" data-act="mantra-del" data-arg="${m.id}" aria-label="Remover mantra">×</button></span></div>
    ${m.skills.map(s => { const sk = c.skills.find(k => fold(k.baseName || k.name) === fold(s.name)); return `<div class="row mrow"><span class="grow1">${esc(s.name)}</span><span class="tiny dim">${s.paid}/${s.ap} AP</span><div class="bar mini"><b style="width:${barPct(s.paid, s.ap)}%"></b></div>${s.paid >= s.ap ? (sk?.dormant ? '<span class="tag or">ADORMECIDA</span>' : '<span class="tag gr">APRENDIDA</span>') : ''}</div>`; }).join('')}</div>`; }).join('');
  return `<p class="small dim">Sanidade e AP ficam no RESUMO. O AP entra sozinho na próxima habilidade do mantra que recebe, na ordem; mantra completo desperdiça.</p>
    ${c.res.SAN <= 15 ? `<div class="row"><span class="rd small">Sanidade ${c.res.SAN}: ${c.res.SAN <= 0 ? 'descontrole automático.' : 'teste de INT 40 para não perder o controle.'}</span><button class="btn red" data-act="atma-fury">INT 40</button>${others.length ? `<select id="calm-by">${others.map(o => opt(o.id, '', o.name)).join('')}</select><button class="btn ghost" data-act="atma-calm" ${c.lin.calmUsed ? 'disabled title="Já tentaram"' : ''}>ALIADO ACALMA (CAR 30)</button>` : ''}</div>` : ''}
    <div class="row"><button class="btn ${c.atmaForm ? 'red' : 'ylw'}" data-act="atma-toggle">${c.atmaForm ? 'DESTRANSFORMAR' : `TRANSFORMAR (−${tr} MAGn, −5 SAN)`}</button>
      ${c.atmaForm ? `<button class="btn ghost" data-act="atma-round">RODADA / 5 MIN (−${pr} MAGn, −2 SAN)</button><button class="btn ghost" data-act="atma-kill">DERROTOU UM INIMIGO</button>` : ''}<button class="btn ghost" data-act="atma-combat-end" title="Zera o contador de rodadas">FIM DO COMBATE</button></div>
    <p class="tiny dim">Forma: +${x.hp} HP e +${x.mp} MP (2 + VIT e 2 + MAG no nível 1, depois 1 + VIT e 1 + MAG por nível, só modificadores positivos). Rodada ${num(c.lin.atmaRounds)} transformado neste combate${num(c.lin.atmaImmune) ? ' · próxima rodada sem custo' : ''}. Cair inconsciente: −30 Sanidade (automático).</p>
    <div class="row"><button class="btn ghost" data-act="atma-devour">DEVORAR…</button><button class="btn ghost" data-act="atma-magn-san" ${num(c.lin.sanDay) >= 5 ? 'disabled' : ''}>100 MAGn → +8 SAN (${num(c.lin.sanDay)}/5 hoje)</button>${atmaApBtn(c)}<button class="btn ghost" data-act="atma-new-day">NOVO DIA</button></div>
    ${atmaTimeHTML(c)}
    <h3 style="margin-top:8px">ATRIBUTOS DA FORMA ATMA</h3><div class="row">${ATTRS.map(a => `<label class="tiny">${a.k} <input type="number" class="w40" data-bind="atmaDelta.${a.k}" value="${c.atmaDelta[a.k]}"></label>`).join('')}</div>
    <p class="tiny dim">Escolha 1 atributo +2; aleatoriamente 2 ganham +1 e 4 perdem 1. Em níveis ímpares +1 ponto extra só da forma${atmaOddPending(c) ? ` (<b class="ye">${atmaOddPending(c)} para distribuir</b>)` : ''}. No nível 10 as reduções somem.</p>
    <button class="btn ghost" data-act="atma-roll" ${atmaRolled(c) && !isMaster() ? 'disabled title="Já sorteado: só o mestre refaz"' : ''}>SORTEAR ATRIBUTOS DA FORMA</button>
    <h3 style="margin-top:8px">MANTRAS</h3>${mantras || '<p class="mut small">Nenhum mantra.</p>'}<button class="btn grn" data-act="mantra-add">+ MANTRA</button>
    ${c.mantrasText ? `<details><summary class="tiny dim">anotações antigas</summary><textarea data-bind="mantrasText" data-norender rows="3">${esc(c.mantrasText)}</textarea></details>` : ''}`;
}
// ═══ DEMI-FIEND: Contrato Demoníaco ═══
ACT['demi-contract'] = () => {
  const c = activeChar(); const others = S.chars.filter(x => x !== c); if (!others.length) { toast('Precisa de outro personagem na mesa.', 'bad'); return; }
  const R = ['HP', 'MP', 'MAGn']; const sel = id => `<select id="${id}">${R.map(r => opt(r, '', r)).join('')}</select>`;
  openModal(`<h2>CONTRATO DEMONÍACO</h2><p class="small dim">Com outro humano ou Demi-Fiend (não com demônios). Troca equivalente: os dois lados precisam dar alguma coisa.</p>
    <label class="f"><span>COM QUEM</span><select id="ct-who">${others.map(x => opt(x.id, '', `${x.name} (${x.lineage})`)).join('')}</select></label>
    <div class="grid g2"><div><h3>VOCÊ DÁ</h3><div class="row">${sel('ct-gr')}<input type="number" id="ct-gv" class="w60" min="0" value="0"></div></div>
      <div><h3>VOCÊ RECEBE</h3><div class="row">${sel('ct-rr')}<input type="number" id="ct-rv" class="w60" min="0" value="0"></div></div></div>
    <div class="row" style="margin-top:8px"><button class="btn red" data-act="demi-contract-ok">FIRMAR</button><button class="btn ghost" data-act="modal-close">CANCELAR</button></div>`);
};
const resRef = (o, r) => r === 'HP' ? o.hp : r === 'MP' ? o.mp : o.magn;
ACT['demi-contract-ok'] = () => {
  const c = activeChar(); const o = S.chars.find(x => x.id === document.getElementById('ct-who').value);
  const gr = document.getElementById('ct-gr').value, gv = num(document.getElementById('ct-gv').value), rr = document.getElementById('ct-rr').value, rv = num(document.getElementById('ct-rv').value);
  if (gv <= 0 || rv <= 0) { toast('Os dois lados precisam dar algo: nada sai de graça.', 'bad'); return; }
  if (resRef(c, gr).cur < gv) { toast(`Você não tem ${gv} de ${gr}.`, 'bad'); return; } if (resRef(o, rr).cur < rv) { toast(`${o.name} não tem ${rv} de ${rr}.`, 'bad'); return; }
  resRef(c, gr).cur -= gv; resRef(o, gr).cur += gv; resRef(o, rr).cur -= rv; resRef(c, rr).cur += rv; applyHpState(c); applyHpState(o); closeModal();
  logLine(`${L_c('Contrato Demoníaco')}: ${L_nm(c.name)} deu ${gv} ${gr} a ${L_nm(o.name)} e recebeu ${rv} ${rr}.`); saveState(); refresh();
};

// ═══ THENIAN ═══
const dtraitCost = lv => 10 * num(lv) + 60;
ACT['dtrait-add'] = () => {
  const c = activeChar(); if (c.dtraits.length >= lineageOf(c).traits) { toast('Os 4 slots estão ocupados: remova uma característica (pagando o custo) antes.', 'bad'); return; }
  openModal(`<h2>CARACTERÍSTICA DE DEMÔNIO</h2><p class="small dim">Com a empatia do demônio. Custo: 10 × nível do demônio + 60 de MAGn. O Ataque de Corpo dele vem junto.</p>
    <label class="f"><span>DEMÔNIO</span><select id="dt-d" class="full" data-act-change="dt-prev">${demonOptions(c)}</select></label><div id="dt-list"></div>
    <div class="row" style="margin-top:8px"><button class="btn grn" data-act="dtrait-add-ok">ABSORVER</button><button class="btn ghost" data-act="modal-close">CANCELAR</button></div>`);
  ACT['dt-prev']();
};
ACT['dt-prev'] = () => {
  const d = pickedDemon('dt-d'); const box = document.getElementById('dt-list'); if (!box || !d) return;
  box.innerHTML = `<label class="f"><span>CARACTERÍSTICA</span><select id="dt-t">${d.traits.map((t, i) => opt(i, '', t.n)).join('')}<option value="-1">Outra (escrever)</option></select></label>
    <input type="text" id="dt-free" class="full" placeholder="Nome e efeito, se for outra"><p class="ye small">Custo: ${fmt(dtraitCost(d.level))} MAGn (Nv ${d.level}).</p>`;
};
ACT['dtrait-add-ok'] = () => {
  const c = activeChar(); const d = pickedDemon('dt-d'); if (!d) return; const i = +document.getElementById('dt-t').value; const free = document.getElementById('dt-free').value.trim();
  const t = i >= 0 ? d.traits[i] : { n: free.split(':')[0] || 'Característica', d: free.split(':').slice(1).join(':').trim() };
  const cost = dtraitCost(d.level); if (num(c.magn.cur) < cost) { toast(`MAGn insuficiente (${fmt(cost)}).`, 'bad'); return; }
  c.magn.cur -= cost; c.dtraits.push({ id: uid(), name: t.n, desc: t.d || '', demon: d.name, lv: num(d.level, 1), lvInit: num(d.lvInit, d.level), lvMax: num(d.lvMax, d.level), magnCost: num(d.magnCost), uses: '' });
  closeModal(); logLine(`${L_nm(c.name)} absorveu ${L_c(t.n)} de ${L_nm(d.name)}: −${fmt(cost)} MAGn.`); saveState(); refresh();
};
ACT['dtrait-del'] = el => {
  const c = activeChar(); const t = c.dtraits.find(x => x.id === el.dataset.arg); const cost = dtraitCost(t.lv);
  askConfirm(`Remover ${t.name} custa ${fmt(cost)} MAGn e ela não pode ser recuperada. Remover?`, 'REMOVER', () => {
    if (num(c.magn.cur) < cost) { toast(`MAGn insuficiente (${fmt(cost)}).`, 'bad'); return; }
    c.magn.cur -= cost; c.dtraits = c.dtraits.filter(x => x !== t); logLine(`${L_nm(c.name)} removeu ${L_c(t.name)}: −${fmt(cost)} MAGn.`); saveState(); refresh();
  });
};
const thenTempLv = (c, t) => Math.min(num(t.lvMax, t.lv), Math.max(num(t.lvInit, t.lv), c.level));
const thenTempCost = (c, t) => num(t.magnCost) + 45 * (thenTempLv(c, t) - num(t.lvInit, t.lv));
ACT['then-temp-menu'] = () => {
  const c = activeChar(); const ds = [...new Map(c.dtraits.map(t => [t.demon, t])).values()];
  openModal(`<h2>INVOCAÇÃO TEMPORÁRIA · 3 RODADAS</h2><p class="small dim">Custo original do demônio + 45 por nível aumentado. Ele vem no nível mínimo, subindo até o nível máximo de habilidades se você já passou dele. Você o controla.</p>
    ${ds.map(t => `<div class="row sumrow"><b>${esc(t.demon)}</b><span class="tiny dim">Nv ${thenTempLv(c, t)}</span><span class="grow"></span><button class="btn" data-act="then-temp" data-arg="${t.id}">INVOCAR · ${fmt(thenTempCost(c, t))} MAGn</button></div>`).join('')}`);
};
ACT['then-temp'] = el => {
  const c = activeChar(); const t = c.dtraits.find(x => x.id === el.dataset.arg); const cost = thenTempCost(c, t);
  if (num(c.magn.cur) < cost) { toast(`MAGn insuficiente (${fmt(cost)}).`, 'bad'); return; }
  c.magn.cur -= cost; c.lin.temp = { name: t.demon, lv: thenTempLv(c, t), rounds: 3 }; closeModal();
  logLine(`${L_nm(c.name)} invocou ${L_nm(t.demon)} (Nv ${c.lin.temp.lv}) por 3 rodadas: −${fmt(cost)} MAGn.`); saveState(); refresh();
};
ACT['then-temp-end'] = () => { const c = activeChar(); c.lin.temp = null; saveState(); refresh(); };
ACT['then-learn'] = () => {
  const c = activeChar();
  openModal(`<h2>APRENDER COM UM DEMÔNIO</h2><p class="small dim">Com a empatia de um demônio no nível máximo de habilidades. Custo: nível do demônio + 25 × tier, em MAGn.</p>
    <label class="f"><span>DEMÔNIO</span><select id="tl-d" class="full" data-act-change="tl-prev">${demonOptions(c)}</select></label><div id="tl-list"></div>
    <div class="row" style="margin-top:8px"><button class="btn grn" data-act="then-learn-ok">APRENDER</button><button class="btn ghost" data-act="modal-close">CANCELAR</button></div>`);
  ACT['tl-prev']();
};
const thenSkillCost = (d, s) => num(d.lvMax, d.level) + 25 * num(s.tier || 1);
ACT['tl-prev'] = () => {
  const c = activeChar(); const d = pickedDemon('tl-d'); const box = document.getElementById('tl-list'); if (!box || !d) return;
  box.innerHTML = `<label class="f"><span>HABILIDADE</span><select id="tl-s">${d.skills.map((s, i) => opt(i, '', `${s.name} · T${s.tier || '?'} · ${fmt(thenSkillCost(d, s))} MAGn${skillCanLearn(c, s) ? '' : ' (tier acima do permitido)'}`)).join('')}</select></label>`;
};
ACT['then-learn-ok'] = () => {
  const c = activeChar(); const d = pickedDemon('tl-d'); const s = d?.skills[+document.getElementById('tl-s')?.value]; if (!s) return; const cost = thenSkillCost(d, s);
  if (num(c.magn.cur) < cost) { toast(`MAGn insuficiente (${fmt(cost)}).`, 'bad'); return; }
  const r = giveSkill(c, s.name, 'Empatia de ' + d.name); if (r.dup || r.blocked) { toast(giveSkillMsg(r, s.name), 'bad'); return; }
  c.magn.cur -= cost; closeModal(); logLine(`${L_nm(c.name)} aprendeu com ${L_nm(d.name)}: ${esc(giveSkillMsg(r, s.name))} −${fmt(cost)} MAGn.`); saveState(); refresh();
};
function thenianPanelHTML(c) {
  const L = lineageOf(c); const t = c.lin.temp;
  return `<p>Raça: <select data-bind="thenRace">${L.races.map(r => opt(r, c.thenRace)).join('')}</select></p>
    <label class="f"><span>CARACTERÍSTICAS DA RAÇA (até 2 Tier 1 ou uma Tier 2; o mestre define o tier)</span><textarea data-bind="lin.raceTraits" data-norender rows="2">${esc(c.lin.raceTraits || '')}</textarea></label>
    <h3>CARACTERÍSTICAS DE DEMÔNIOS <span class="tiny ${c.dtraits.length > L.traits ? 'rd' : 'dim'}">${c.dtraits.length}/${L.traits} slots</span></h3>
    ${c.dtraits.map((x, i) => `<div class="lkey"><div class="row sb"><span><b class="lg">${esc(x.name)}</b> <span class="tiny dim">de ${esc(x.demon)} (Nv ${x.lv})</span></span><span class="row"><label class="tiny dim">usos <input type="text" class="w60" data-bind="dtraits.${i}.uses" value="${esc(x.uses || '')}" placeholder="2/2"></label><button class="btn ghost ico" data-act="dtrait-del" data-arg="${x.id}" title="Remover custa ${fmt(dtraitCost(x.lv))} MAGn" aria-label="Remover">×</button></span></div>${x.desc ? `<p class="tiny">${hl(x.desc)}</p>` : ''}</div>`).join('') || '<p class="mut small">Nenhuma.</p>'}
    <div class="row"><button class="btn grn" data-act="dtrait-add">+ CARACTERÍSTICA</button>${c.dtraits.length ? `<button class="btn ghost" data-act="then-temp-menu" ${t ? 'disabled' : ''}>INVOCAÇÃO TEMPORÁRIA</button>` : ''}${t ? `<span class="tag gr">${esc(t.name)} Nv ${t.lv} · ${t.rounds} rodada(s)</span><button class="btn ghost" data-act="then-temp-end">DISPENSAR</button>` : ''}<button class="btn ghost" data-act="then-learn">APRENDER HABILIDADE</button></div>
    ${c.traitsText ? `<details><summary class="tiny dim">anotações antigas</summary><textarea data-bind="traitsText" data-norender rows="3">${esc(c.traitsText)}</textarea></details>` : ''}`;
}

// ═══ ABA LINHAGEM ═══
function sheetLineage(c) {
  const L = lineageOf(c), d = derived(c); let box = '';
  if (L.n === LIN_STAR) {
    const ups = c.skills.map((s, i) => ({ s, i })).filter(x => x.s.tier);
    box += `<p>Star Power: <input type="number" class="w40" min="0" data-bind="res.SP" value="${c.res.SP}"> / <b>${d.spMax}</b> <span class="tiny dim">(média dos 3 maiores atributos + 2 por nível)</span></p>
      <div class="row"><button class="btn ghost" data-act="sp-gain" data-arg="kill">+${2 + Math.floor(c.level / 4)} ABATE</button><button class="btn ghost" data-act="sp-gain" data-arg="assist">+${1 + Math.floor(c.level / 4)} APOIO</button></div>
      <p class="tiny dim">Demônio no nível máximo de habilidades: +nível + ${2 + Math.floor(c.level / 4)} SP e o Demon Whisper abrem sozinhos ao subir o demônio.</p>
      <h3>MELHORAR HABILIDADES</h3><table class="t"><tbody>${ups.map(({ s, i }) => `<tr><td>${esc(s.name)}${s.reserve ? ' <span class="tag mut">DEPÓSITO</span>' : ''}</td><td class="tiny dim">T${s.tier} · ${num(s.up)}/${skUpMax(s)}</td><td>${num(s.up) < skUpMax(s) ? `<button class="btn ylw" data-act="sk-up" data-arg="${i}">+1 · ${skUpCost(s)} SP</button>` : '<span class="tag gr">MÁXIMO</span>'}</td><td>${lineageSkillBtns(c, s, i).split('</button>')[0]}</button></td></tr>${num(s.up) ? `<tr><td colspan="4" class="small">${upNoteHTML(s, i)}</td></tr>` : ''}`).join('') || '<tr><td class="mut">Sem habilidades com tier.</td></tr>'}</tbody></table>
      <p class="tiny dim">Custo 5 × tier atual. Máximo 3 melhorias (Tier 5: duas; Tier 6: uma). Só o Star Summoner chega ao Tier 7. Retomar do depósito: 2 × tier de SP. O que cada melhoria muda na habilidade o mestre decide e anota.</p>`;
  }
  if (L.n === LIN_ELY) {
    const p = elyBlessPending(c);
    box += `<p>Él: <input type="number" class="w40" min="0" data-bind="res.EL" value="${c.res.EL}"> / <b>${d.elMax}</b>${num(c.lin.elCd) ? ` <span class="tag or">recarga ${c.lin.elCd}</span>` : ''}</p>
      <div class="row"><button class="btn" data-act="el-menu">PODERES E RECUPERAÇÃO</button><button class="btn ghost" data-act="el-rest">DESCANSO LONGO (+${3 + Math.floor(c.level / 3)})</button></div>
      <h3 style="margin-top:8px">BÊNÇÃOS DE ELYSIUM <span class="tiny dim">níveis 5, 10 e 15</span></h3>
      ${c.lin.blessings.map(b => `<p class="small">Nv ${b.lv}: <b class="ye">${b.r}</b> · ${esc(MUTATIONS[b.r - 1])}${b.attrs ? ` <span class="dim">(${b.attrs.join(', ')})</span>` : ''}${b.aff ? ` <span class="dim">(${b.aff} +1)</span>` : ''}${b.skill ? ` <span class="dim">(${esc(b.skill)})</span>` : ''}${b.r === 2 && !b.attrs ? ` <button class="btn ghost" data-act="bless-reopen" data-arg="${b.lv}">ESCOLHER</button>` : ''}${b.r === 3 && !b.skill ? ` <button class="btn ghost" data-act="bless-reopen" data-arg="${b.lv}">ESCOLHER</button>` : ''}</p>`).join('') || '<p class="mut small">Nenhuma ainda.</p>'}
      ${p.length ? `<button class="btn ylw" data-act="ely-bless">ROLAR BÊNÇÃO DO NÍVEL ${p[0]}</button>` : ''}`;
  }
  if (L.atma) box += atmaPanelHTML(c);
  if (L.keys) box += gazerPanelHTML(c) + `<p class="tiny dim">Gazer Bolt: ${4 + Math.floor(c.level / 4)}d6 · ${30 + 5 * c.level} MAGn + o dano causado · 3 rodadas de recarga${num(c.lin.boltCd) ? ` (faltam ${c.lin.boltCd})` : ''}. <button class="btn ghost" data-act="bolt" ${num(c.lin.boltCd) ? 'disabled' : ''}>DISPARAR</button></p>`;
  if (L.traits) box += thenianPanelHTML(c);
  if (L.n === LIN_DEMI) box += `<div class="row"><button class="btn ghost" data-act="demi-contract">CONTRATO DEMONÍACO</button></div><p class="tiny dim">Sussurro Demoníaco: quando um demônio seu chega ao nível máximo de habilidades, escolha uma delas (uma vez por demônio).</p>`;
  if (L.demons) { const dl = demonLimits(c); box += `<p>Demônios: até <b>${dl.summoned}</b> invocado(s) e <b>${dl.stock}</b> no ${L.n === LIN_STAR ? 'espectro' : 'corpo'}. <button class="btn ghost" data-act="sheet-tab" data-arg="dm">ABRIR DEMÔNIOS</button> <button class="btn ghost" data-act="exp-split">EXP DO COMBATE</button></p>`; }
  const text = MT_BOOK.lineageText[LINEAGE_TEXT_KEY[L.n] || L.n] || '';
  return `<div class="grid g2"><div class="win rivet"><h2>${esc(L.n.toUpperCase())}</h2>
      ${ruleText(L.note)}
      <table class="t"><tbody><tr><td>Slots (nível ${c.level})</td><td>Ativas ${d.slots.A} · Passivas ${d.slots.P} · Automáticas ${d.slots.Au}</td></tr>
        <tr><td>Percepção Passiva base</td><td>${L.pp}</td></tr>
        <tr><td>MAGn</td><td>${L.magn ? `${L.magn[0]} + ${L.magn[1]} por nível = <b>${d.magnMax}</b>` : 'não usa / definir com o mestre'}
          ${!L.magn ? ` · máx. <input type="number" class="w100" data-bind="magn.max" value="${c.magn.max}">` : ''}</td></tr>
        ${L.keys ? `<tr><td>Demon Keys</td><td>${keySlots(c)} slots (6, +1 a cada nível múltiplo de 8)</td></tr>` : ''}</tbody></table>
      <hr class="sep">${box}</div>
    <div class="win"><h2>REGRAS DA LINHAGEM</h2><div class="book scrollbox">${blocksHTML(bookBlocks(text)) || '<p class="mut">Sem texto no livro.</p>'}</div></div></div>`;
}
// bênção 2 ou 3 rolada sem a escolha feita: tira o registro incompleto e reabre a mesma mutação (sem rolar de novo)
ACT['bless-reopen'] = el => {
  const c = activeChar(); const lv = +el.dataset.arg; const b = c.lin.blessings.find(x => x.lv === lv); if (!b) return;
  c.lin.blessings = c.lin.blessings.filter(x => x !== b); UI.bl = { lv, muts: [mutRoll(c, { fixed: b.r })] }; renderBlessModal();
};

// ═══ GANCHOS: rodada, queda, subida de nível ═══
// início de rodada (combate ou botão RODADA dos efeitos): recargas e custos por rodada
function lineageRound(c) {
  const l = c.lin; const msgs = [];
  // recarga inclusiva (rules/rest.js): N = usada na rodada R, volta na R + N; −1 de recarga (Gaze sem pagar) é 1 hora e não cai por rodada
  l.elCd = cdTick(l.elCd); l.boltCd = cdTick(l.boltCd); if (num(l.gazeCd) > 0) l.gazeCd = cdTick(l.gazeCd);
  if (l.gaze) { l.gaze.rounds -= 1; if (l.gaze.rounds <= 0) { msgs.push(`o Gaze em ${l.gaze.name} fechou (4 rodadas de recarga)`); l.gaze = null; l.gazeCd = 4; } }
  if (l.temp) { l.temp.rounds -= 1; if (l.temp.rounds <= 0) { msgs.push(`${l.temp.name} (invocação temporária) partiu`); l.temp = null; } }
  if (c.atmaForm) atmaTick(c);
  if (msgs.length) logLine(`${L_nm(c.name)}: ${esc(msgs.join('; '))}.`);
}
// algo da linhagem conta rodadas agora (mostra o botão RODADA do resumo)
const lineageTicks = c => !!(num(c.lin.elCd) || num(c.lin.boltCd) || num(c.lin.gazeCd) > 0 || c.lin.gaze || c.lin.temp || c.atmaForm);
// caiu inconsciente
function lineageOnFall(c) { if (lineageOf(c).atma) { c.res.SAN = Math.max(0, num(c.res.SAN) - 30); logLine(`${L_nm(c.name)} (Atma) ficou inconsciente: ${L_no('−30 Sanidade')} (SAN ${c.res.SAN}).`); atmaSanCheck(c); } }
// antes / depois da subida de nível
function lineageBeforeLevel(c) {
  const o = { sp: spMaxOf(c) };
  if (c.atmaForm) { c.hp.max -= num(c.lin.atmaHp); c.mp.max -= num(c.lin.atmaMp); c.hp.cur -= num(c.lin.atmaHp); c.mp.cur -= num(c.lin.atmaMp); }
  return o;
}
function lineageOnLevel(c, before) {
  const n = lineageOf(c).n; const notes = [];
  if (n === LIN_STAR) { const g = spMaxOf(c) - before.sp; if (g > 0) { c.res.SP = num(c.res.SP) + g; notes.push(`Star Power +${g}`); } }
  if (n === LIN_ELY) { c.res.EL = Math.min(elMaxOf(c), num(c.res.EL) + 1); notes.push('Él +1'); if (ELY_BLESS_LEVELS.includes(c.level)) notes.push('Bênção de Elysium para rolar'); }
  if (c.atmaForm) { const x = atmaExtra(c); c.lin.atmaHp = x.hp; c.lin.atmaMp = x.mp; c.hp.max += x.hp; c.mp.max += x.mp; c.hp.cur += x.hp; c.mp.cur += x.mp; }
  if (lineageOf(c).atma && c.level === 10) { atmaLv10(c); notes.push('reduções da forma Atma removidas'); }
  if (lineageOf(c).keys && c.level % 8 === 0) notes.push(`slot de Demon Key (${keySlots(c)})`);
  const dl = demonLimits(c); if (dl && (lineageOf(c).demons.stockAt || []).includes(c.level)) notes.push(`+1 demônio no corpo (${dl.stock})`);
  wakeDormant(c);
  return notes;
}
