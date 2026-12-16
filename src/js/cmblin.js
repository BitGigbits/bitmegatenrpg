// ═══ LINHAGEM NO COMBATE (botão PODER da tela de batalha e da tabela) ═══
// Atma (transformar/voltar), Él (Fortalecer, Ação Extra, Revigorar, Dar Él), Demon Gazer (Gazer Bolt, Gaze, chave)
// e invocar/retornar demônios no meio da luta, com a ordem de turnos certa (rules/combat.js: initInsert, listRemove)

// personagem da vez: só ele usa os próprios poderes
function clActor() { const x = btCur(); const c = x?.kind === 'char' ? cmbSrc(x) : null; return c ? { x, c } : null; }
function clHas(c) {
  const L = lineageOf(c);
  return { atma: !!L.atma, el: L.n === LIN_ELY, gazer: !!L.keys, comp: !!demonLimits(c) && c.demons.length > 0 };
}
const clCan = x => { const c = x?.kind === 'char' ? cmbSrc(x) : null; return !!c && Object.values(clHas(c)).some(Boolean); };
// invocações do personagem nesta rodada
function clUse(st, c) {
  st.linUse ||= {}; const u = st.linUse[c.id];
  if (!u || u.r !== st.round) st.linUse[c.id] = { r: st.round, sum: 0 };
  return st.linUse[c.id];
}
const clField = (st, d) => st.list.find(y => y.kind === 'demon' && y.ref === d.id) || null;
// aliado escolhido como alvo (toque no painel); sem aliado escolhido, o próprio personagem
const clAlly = (st, x) => { const t = st.list.find(y => y.id === UI.btT); return t && t.side === x.side ? t : x; };

// botão na linha da tabela (só na vez do personagem) e marcas do Él
function clRowBtn(st, x) {
  return st.list[st.turn] === x && clCan(x) ? `<button class="btn ylw" data-act="bt-lin" title="Poderes da linhagem e COMP">PODER</button>` : '';
}
function clTagsHTML(st, x) {
  const b = x.elBoost; const out = [];
  if (b?.adv) out.push('<span class="tag ye" title="Él: vantagem no próximo ataque">ÉL VANTAGEM</span>');
  if (num(b?.pct)) out.push('<span class="tag ye" title="Él: +25% de dano no próximo ataque">ÉL +25%</span>');
  if (x.elAct === st.round) out.push('<span class="tag ye" title="Él: uma ação padrão a mais neste turno">AÇÃO EXTRA</span>');
  return out.length ? ' ' + out.join(' ') : '';
}
// Fortalecer guardado: o próximo ataque (acertando ou não) gasta
function clBoostTake(x) {
  const b = x?.elBoost; if (!b) return { adv: false, pct: 0 };
  x.elBoost = null; return { adv: !!b.adv, pct: num(b.pct) };
}
// derrubou alguém: Atma transformado tem a próxima rodada sem custo; Gaze aberto nesse alvo vira Demon Key
function clOnKill(x, t) {
  const c = x?.kind === 'char' ? cmbSrc(x) : null; if (!c?.lin) return;
  if (c.atmaForm && lineageOf(c).atma) {
    c.lin.atmaImmune = 1; logLine(`${L_nm(c.name)} (Atma) derrubou ${L_nm(cmbName(t))}: a próxima rodada transformado sai sem custo.`);
  }
  if (c.lin.gaze?.cid === t.id) clAbsorb(c, t);
}
function clAbsorb(c, t) {
  const g = c.lin.gaze; const o = t ? cmbStats(t).o : null;
  const key = o?.traits && o?.skills ? keyFromDemon(o) : { id: uid(), name: g.name, lv: num(o?.level, 1), traits: [], skills: [], dupes: 0 };
  addKey(c, key); c.lin.gaze = null;
}

// ── janela ──
ACT['bt-lin'] = () => clOpen();
function clOpen() {
  const a = clActor(); if (!a) { toast('Só o personagem da vez usa os poderes da linhagem.', 'bad'); return; }
  const { x, c } = a; const st = cmbState(); const h = clHas(c);
  const parts = [h.comp ? clCompHTML(st, c) : '', h.atma ? clAtmaHTML(c) : '', h.el ? clElHTML(st, x, c) : '', h.gazer ? clGazerHTML(st, x, c) : ''];
  openModal(`<h2>PODER · ${esc(c.name)} <span class="tiny dim">${esc(c.lineage)} · rodada ${st.round}</span></h2>
    ${parts.filter(Boolean).join('<hr class="sep">') || '<p class="mut">Esta linhagem não tem poderes de combate no app.</p>'}
    <div class="row" style="margin-top:8px"><button class="btn ghost" data-act="modal-close">FECHAR</button></div>`);
}

// ── COMP: invocar e retornar ──
function clSumWhy(st, c, d) {
  const lim = demonLimits(c); const on = c.demons.filter(y => y.summoned).length;
  return summonBlock({ used: clUse(st, c).sum, downHp: num(d.hp?.cur) <= 0, benchedRound: st.bench?.[d.id]?.r ?? null,
    round: st.round, already: !!d.summoned, full: !!lim && on >= lim.summoned });
}
function clCompHTML(st, c) {
  const lim = demonLimits(c); const on = c.demons.filter(d => d.summoned).length; const u = clUse(st, c);
  const row = d => {
    const inF = clField(st, d); const why = inF ? '' : clSumWhy(st, c, d);
    const lab = d.summoned ? 'ENTRAR NA LUTA' : 'INVOCAR';
    const btn = inF ? `<button class="btn ghost" data-act="cl-unsummon" data-arg="${esc(d.id)}">RETORNAR</button>`
      : `<button class="btn grn" data-act="cl-summon" data-arg="${esc(d.id)}" title="${esc(why)}" ${why ? 'disabled' : ''}>${lab}</button>`;
    const st2 = inF ? ' · em campo' : d.summoned ? ' · invocado, fora da luta' : '';
    return `<div class="row sb"><span>${esc(d.name)} <span class="tiny dim">Nv ${num(d.level)} · HP ${fmt(num(d.hp?.cur))}/${fmt(num(d.hp?.max))}${st2}</span>
      ${why ? `<span class="tiny or">${esc(why)}</span>` : ''}</span>${btn}</div>`;
  };
  const devil = linIs(c, LIN_DEVIL);
  return `<h3>COMP <span class="tiny dim">invocados ${on}/${lim.summoned} · invocações nesta rodada ${u.sum}/${SUMMON_PER_ROUND}</span></h3>
    ${c.demons.map(row).join('')}
    <p class="tiny dim">Invocar gasta a ação bônus (ou a padrão): até ${SUMMON_PER_ROUND} por rodada, a até 2 m. Retornar: até 12 m.
      ${devil ? 'Devil Summoner: o demônio age logo depois de você, já nesta rodada.'
        : 'Ele rola iniciativa: se cair antes da vez atual, só age na próxima rodada.'}
      Quem volta ao COMP guarda HP, buffs e efeitos até ser invocado de novo nesta luta, e só volta na rodada seguinte.</p>`;
}
ACT['cl-summon'] = el => {
  const a = clActor(); if (!a) return; const { x, c } = a; const st = cmbState();
  const d = c.demons.find(y => y.id === el.dataset.arg); if (!d || clField(st, d)) return;
  const why = clSumWhy(st, c, d); if (why) { toast(why, 'bad'); return; }
  const paid = !d.summoned; if (paid && !demonSummonPay(c, d)) return;
  if (paid) clUse(st, c).sum += 1;
  clEnter(st, x, c, d); saveState(); refresh(); clOpen();
};
// coloca o demônio na ordem de turnos (devolve a entrada guardada, se ele já esteve nesta luta)
function clEnter(st, x, c, d) {
  const back = st.bench?.[d.id]; if (back) delete st.bench[d.id];
  let e = back?.e;
  if (!e) { const dc = demonCoef(d); cmbAdd({ kind: 'demon', ref: d.id, side: x.side, esq: dc.esq, def: dc.def }); e = st.list.pop(); }
  const started = st.list.some(y => y.init != null);
  if (linIs(c, LIN_DEVIL) || !started) {
    st.list.push(e); cmbFollow(st);
    logLine(`${L_nm(cmbName(e))} ${L_ok('entrou na luta')}${started && linIs(c, LIN_DEVIL) ? `: age logo depois de ${esc(c.name)}, já nesta rodada` : ''}.`);
    return;
  }
  const s = cmbStats(e); const r = die(20); e.init = roundMT(r + s.init); e.initTie = s.init;
  const o = initInsert(st.list, e, st.turn); st.list = o.list; st.turn = o.turn; cmbFollow(st);
  const now = st.list.indexOf(e) > st.turn;
  const when = now ? ', age ainda nesta rodada' : ', age na próxima rodada';
  logLine(`${L_nm(cmbName(e))} ${L_ok('entrou na luta')}: iniciativa ${r}${sign(s.init)} = ${L_n(fmt(e.init))}${when}.`);
}
ACT['cl-unsummon'] = el => {
  const a = clActor(); if (!a) return; const { c } = a; const st = cmbState();
  const d = c.demons.find(y => y.id === el.dataset.arg); if (!d) return;
  const e = clField(st, d);
  if (e) {
    const o = listRemove(st.list, e.id, st.turn); st.list = o.list; st.turn = o.turn;
    if (st.baton && num(st.baton.back) > o.at) st.baton.back -= 1;
    if (st.oneMore?.id === e.id) st.oneMore = null;
    if (UI.btT === e.id) UI.btT = null;
    (st.bench ||= {})[d.id] = { r: st.round, e };
  }
  d.summoned = false;
  logLine(`${L_nm(c.name)} ${L_c('retornou')} ${L_nm(d.name)} ao COMP (HP, buffs e efeitos guardados; volta só na próxima rodada).`);
  saveState(); refresh(); clOpen();
};

// ── Atma ──
function clAtmaHTML(c) {
  const cost = 35 + 7 * c.level, per = 5 + 3 * c.level; const imm = num(c.lin.atmaImmune);
  return `<h3>ATMA <span class="tiny dim">SAN ${num(c.res.SAN)} · MAGn ${fmt(num(c.magn.cur))}${c.atmaForm ? ` · rodada ${num(c.lin.atmaRounds)}` : ''}
    ${imm ? ' · próxima rodada sem custo' : ''}</span></h3>
    <div class="row"><button class="btn ${c.atmaForm ? 'ghost' : 'grn'}" data-act="cl-atma">
      ${c.atmaForm ? 'VOLTAR À FORMA HUMANA' : `TRANSFORMAR · ${cost} MAGn e 5 SAN`}</button></div>
    <p class="tiny dim">Transformado: +HP/MP da forma e −${per} MAGn e −2 SAN no início de cada rodada a partir da 2ª. Derrubar um inimigo
      deixa a próxima rodada sem custo. Voltar não zera o contador (só entre combates); transformar de novo paga tudo outra vez.</p>`;
}
ACT['cl-atma'] = () => { const a = clActor(); if (a && atmaToggle(a.c)) { closeModal(); saveState(); refresh(); } };

// ── Él ──
const CL_EL = {
  adv: [1, 'VANTAGEM', 'vantagem no próximo ataque'], dmg: [1, '+25% DANO', '+25% de dano no próximo ataque'],
  both: [2, 'OS DOIS', 'vantagem e +25% de dano no próximo ataque'], act: [2, 'AÇÃO EXTRA', 'uma ação padrão a mais neste turno'],
  rev1: [1, 'REVIGORAR', '+15% do HP e do MP máximos'], rev2: [2, 'REVIGORAR', '+30% do HP e do MP máximos']
};
function clElHTML(st, x, c) {
  const cd = num(c.lin.elCd), el = num(c.res.EL); const t = clAlly(st, x);
  const b = k => { const [n, txt, tip] = CL_EL[k];
    return `<button class="btn" data-act="cl-el" data-arg="${k}" title="${esc(tip)}" ${cd || el < n ? 'disabled' : ''}>${txt} · ${n}</button>`; };
  const mates = st.list.filter(y => y !== x && y.kind === 'char' && y.side === x.side && linIs(cmbSrc(y), LIN_ELY));
  const give = mates.length ? `<div class="row" style="margin-top:6px"><span class="tiny dim">DAR ÉL (ação padrão, até 5, ao toque)</span>
      <select id="cl-el-to">${mates.map(y => opt(y.id, '', cmbName(y))).join('')}</select>
      <input type="number" id="cl-el-n" class="w40" min="1" max="5" value="1"><button class="btn ghost" data-act="cl-el-give">DAR</button></div>` : '';
  return `<h3>ÉL <span class="tiny dim">${el}/${elMaxOf(c)}${cd ? ` · recarga ${cd} rodada(s)` : ''} · alvo: ${esc(cmbName(t))}</span></h3>
    <div class="row">${['adv', 'dmg', 'both', 'act', 'rev1', 'rev2'].map(b).join('')}</div>${give}
    <p class="tiny dim">Fortalecer e Revigorar valem no aliado escolhido (toque no painel dele antes); sem aliado escolhido, em você.
      O Fortalecer fica guardado até o próximo ataque dele. Cada poder gasta a ação bônus e deixa 2 rodadas sem Él.</p>`;
}
ACT['cl-el'] = el => {
  const a = clActor(); if (!a) return; const { x, c } = a; const st = cmbState(); const k = el.dataset.arg; const P = CL_EL[k]; if (!P) return;
  const t = k === 'act' ? x : clAlly(st, x); const who = cmbName(t);
  if (k.startsWith('rev')) {
    const o = cmbStats(t).o; const n = P[0]; const hp = Math.round(num(o.hp.max) * 0.15 * n), mp = Math.round(num(o.mp?.max) * 0.15 * n);
    if (!elSpend(c, n, `Revigorar em ${who}, +${hp} HP e +${mp} MP`)) return;
    healTarget(t, hp); if (o.mp) o.mp.cur = Math.min(num(o.mp.max), num(o.mp.cur) + mp);
    if (t.kind === 'char') applyHpState(o);
  } else if (k === 'act') {
    if (!elSpend(c, P[0], `Ação Extra, ${P[2]}`)) return; x.elAct = st.round;
  } else {
    if (!elSpend(c, P[0], `Fortalecer em ${who}, ${P[2]}`)) return;
    const b = t.elBoost || { adv: false, pct: 0 }; t.elBoost = { adv: b.adv || k !== 'dmg', pct: k === 'adv' ? num(b.pct) : 0.25 };
  }
  closeModal(); saveState(); refresh();
};
ACT['cl-el-give'] = () => {
  const a = clActor(); if (!a) return; const { c } = a; const y = cmbById(document.getElementById('cl-el-to').value); const to = y && cmbSrc(y);
  const n = clamp(num(document.getElementById('cl-el-n').value), 1, 5);
  if (!to || num(c.res.EL) < n) { toast('Él insuficiente.', 'bad'); return; }
  const got = Math.min(n, elMaxOf(to) - num(to.res.EL)); if (got <= 0) { toast(`${to.name} já está com o Él cheio.`, 'bad'); return; }
  c.res.EL -= got; to.res.EL = num(to.res.EL) + got;
  logLine(`${L_nm(c.name)} passou ${got} ${L_c('Él')} para ${L_nm(to.name)}.`); closeModal(); saveState(); refresh();
};

// ── Demon Gazer ──
function clGazerHTML(st, x, c) {
  const t = btTarget(st); const foe = t && t.side !== x.side ? t : null; const base = 30 + 5 * c.level, n = 4 + Math.floor(c.level / 4);
  const els = boltEls(c); const bcd = num(c.lin.boltCd), gcd = num(c.lin.gazeCd); const g = c.lin.gaze;
  const foes = st.list.filter(y => y.side !== x.side && btAlive(y));
  const boltWhy = bcd ? `recarga ${bcd} rodada(s)` : !els.length ? 'nenhum elemento resistido' : !foes.length ? 'sem inimigos de pé' : '';
  const v = num(foe ? cmbStats(foe).o.magnCost : 0);
  const gazeWhy = g ? 'já há um Gaze aberto' : gcd === -1 ? 'recarga de 1 hora' : gcd ? `recarga ${gcd} rodada(s)` : !foe ? 'escolha um inimigo como alvo'
    : !v ? 'o alvo não tem custo em MAGn (não é demônio)' : '';
  const key = c.keys.find(k => k.id === c.lin.keyOn);
  return `<h3>DEMON GAZER <span class="tiny dim">MAGn ${fmt(num(c.magn.cur))}</span></h3>
    <div class="row"><select id="cl-bolt-el">${els.map(e => opt(e, '')).join('')}</select>
      ${foes.map(y => `<label class="tiny"><input type="checkbox" class="cl-bolt-t" value="${esc(y.id)}" ${y === foe ? 'checked' : ''}>
        ${esc(cmbName(y))}</label>`).join('')}
      <button class="btn ylw" data-act="cl-bolt" ${boltWhy ? 'disabled' : ''} title="${esc(boltWhy)}">GAZER BOLT · ${n}d6</button></div>
    <p class="tiny dim">Reta de 5 m: marque quem está nela. Custo ${base} MAGn + o dano causado; 3 rodadas de recarga.
      ${boltWhy ? ` <span class="or">${esc(boltWhy)}</span>` : ''}</p>
    <div class="row">${g ? `<span class="tiny ye">Gaze aberto em ${esc(g.name)} · ${g.rounds} rodada(s)</span>
      <button class="btn grn" data-act="cl-gaze-absorb">NEGOCIOU: ABSORVER</button><button class="btn ghost" data-act="cl-gaze-close">FECHAR GAZE</button>`
      : `<button class="btn" data-act="cl-gaze" ${gazeWhy ? 'disabled' : ''} title="${esc(gazeWhy)}">
        GAZE${foe && v ? ` em ${esc(cmbName(foe))} · ${fmt(v)} MAGn` : ''}</button>
      ${gazeWhy ? `<span class="tiny or">${esc(gazeWhy)}</span>` : ''}`}</div>
    <p class="tiny dim">Gaze (ação bônus): slot de chave aberto por 3 rodadas; o golpe final seu nele, ou a negociação, dá a Demon Key.</p>
    ${c.keys.length ? `<label class="f"><span>CHAVE EQUIPADA</span>
      <select data-act-change="cl-key">${c.keys.map(k => opt(k.id, c.lin.keyOn, k.name)).join('')}</select></label>
      ${key?.traits.length ? `<p class="tiny">${key.traits.map(esc).join(' · ')}</p>` : ''}` : ''}`;
}
ACT['cl-key'] = el => { const a = clActor(); if (!a) return; a.c.lin.keyOn = el.value; saveState(); refresh(); clOpen(); };
ACT['cl-bolt'] = () => {
  const a = clActor(); if (!a) return; const { x, c } = a; const el = document.getElementById('cl-bolt-el')?.value;
  const ts = [...document.querySelectorAll('.cl-bolt-t:checked')].map(i => cmbById(i.value)).filter(Boolean);
  if (num(c.lin.boltCd) || !el) return; if (!ts.length) { toast('Marque ao menos um alvo na reta.', 'bad'); return; }
  const base = 30 + 5 * c.level; if (num(c.magn.cur) < base) { toast(`MAGn insuficiente (${base} + dano).`, 'bad'); return; }
  closeModal(); const d = derived(c); const attr = d.mod.TEC >= d.mod.INT ? 'TEC' : 'INT';
  btFxStart(x, ts[0], { name: 'Gazer Bolt', category: 'Mágica', element: el });
  const dmg = rollDamage(c, `${4 + Math.floor(c.level / 4)}d6`, `Gazer Bolt (${el})`).total; let dealt = 0;
  ts.forEach(t => {
    const r = rollTest(c, { label: `Gazer Bolt · acerto (${attr})`, mod: d.mod[attr] + num(d.hit) }); const esq = cmbStats(t).esq;
    if (!r.crit && (r.fumble || r.total < esq)) {
      btFxHit(t.id, 'miss'); logLine(`${L_nm(cmbName(t))} esquivou do Gazer Bolt (${fmt(r.total)} vs ESQ ${fmt(esq)}).`); return;
    }
    const res = applyDamage(x, t, dmg, el); dealt += num(res.final);
    if (res.killed) clOnKill(x, t);
    else if (!res.blocked) logLine(`${L_nm(c.name)} pode descobrir as skills ou as afinidades de ${L_nm(cmbName(t))} (escolha uma).`);
  });
  const cost = base + dealt; const paid = Math.min(num(c.magn.cur), cost); c.magn.cur -= paid; c.lin.boltCd = 3;
  const short = paid < cost ? ' ' + L_no(`faltaram ${fmt(cost - paid)}`) : '';
  logLine(`${L_nm(c.name)} pagou ${fmt(paid)} MAGn pelo Gazer Bolt (${base} + ${fmt(dealt)} de dano)${short}. 3 rodadas de recarga.`);
  saveState(); refresh();
};
ACT['cl-gaze'] = () => {
  const a = clActor(); if (!a) return; const { x, c } = a; const st = cmbState(); const t = btTarget(st);
  const v = num(t && t.side !== x.side ? cmbStats(t).o.magnCost : 0);
  if (c.lin.gaze || num(c.lin.gazeCd) || !v) return; if (num(c.magn.cur) < v) { toast(`MAGn insuficiente (${fmt(v)}).`, 'bad'); return; }
  c.magn.cur -= v; c.lin.gaze = { id: t.kind === 'demon' ? t.ref : '', cid: t.id, name: cmbName(t), rounds: 3 };
  logLine(`${L_nm(c.name)} ${L_ok('Gaze')} em ${L_nm(cmbName(t))}: −${fmt(v)} MAGn, slot de chave aberto por 3 rodadas.`);
  closeModal(); saveState(); refresh();
};
ACT['cl-gaze-absorb'] = () => {
  const a = clActor(); if (!a?.c.lin.gaze) return; clAbsorb(a.c, cmbById(a.c.lin.gaze.cid)); closeModal(); saveState(); refresh();
};
ACT['cl-gaze-close'] = () => {
  const a = clActor(); if (!a?.c.lin.gaze) return; a.c.lin.gaze = null; a.c.lin.gazeCd = 4;
  logLine(`${L_nm(a.c.name)}: o Gaze fechou sem absorver (4 rodadas de recarga).`); closeModal(); saveState(); refresh();
};
